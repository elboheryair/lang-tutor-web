"use client";

import { localActivityDate } from "@/lib/analytics/activity-date";
import type { ReaderGoalAchievementBanner } from "@/lib/daily-goals/reader-achievement-copy";
import {
  markGoalsCelebrated,
  wasGoalCelebratedToday,
} from "@/lib/daily-goals/reader-achievement-celebrations";
import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import {
  activeReaderDailyGoalIds,
  allActiveReaderDailyGoalsMet,
  combineTodayWithSessionTotals,
  computeReaderSessionSnapshot,
  readerDailyGoalMet,
  type ReaderDailyGoalId,
  type ReaderDailyGoalTotals,
} from "@/lib/daily-goals/reader-progress";
import type { SessionSyncSnapshot } from "@/lib/analytics/session-deltas";
import { READER_GOAL_EFFECT_MS } from "@/lib/daily-goals/reader-goal-effect-duration";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type ReaderGoalAchievementGlow = Record<ReaderDailyGoalId, boolean>;

const NO_GLOW: ReaderGoalAchievementGlow = {
  lines: false,
  words: false,
  time: false,
};

type UseReaderDailyGoalAchievementsOptions = {
  enabled: boolean;
  sessionKey: string;
  dailyGoals: DailyGoalsPreferences;
  todayAtReaderOpen: ReaderDailyGoalTotals;
  lines: string[];
  currentLineIndex: number;
  uniqueRecordedLines: ReadonlySet<number>;
  sessionSeconds: number;
  sessionBaseline: SessionSyncSnapshot | null;
};

export function useReaderDailyGoalAchievements({
  enabled,
  sessionKey,
  dailyGoals,
  todayAtReaderOpen,
  lines,
  currentLineIndex,
  uniqueRecordedLines,
  sessionSeconds,
  sessionBaseline,
}: UseReaderDailyGoalAchievementsOptions) {
  const activityDate = useMemo(() => localActivityDate(), []);
  const [glow, setGlow] = useState<ReaderGoalAchievementGlow>(NO_GLOW);
  const [banner, setBanner] = useState<ReaderGoalAchievementBanner | null>(
    null,
  );

  const glowTimersRef = useRef<Partial<Record<ReaderDailyGoalId, number>>>({});
  const bannerTimerRef = useRef<number | null>(null);
  const previousMetRef = useRef<Partial<Record<ReaderDailyGoalId, boolean>> | null>(
    null,
  );
  const initializedRef = useRef(false);

  const totals = useMemo(() => {
    if (!sessionBaseline || lines.length === 0) {
      return todayAtReaderOpen;
    }
    const current = computeReaderSessionSnapshot(
      currentLineIndex,
      uniqueRecordedLines,
      sessionSeconds,
    );
    return combineTodayWithSessionTotals(
      todayAtReaderOpen,
      lines,
      sessionBaseline,
      current,
    );
  }, [
    todayAtReaderOpen,
    lines,
    sessionBaseline,
    currentLineIndex,
    uniqueRecordedLines,
    sessionSeconds,
  ]);

  const pulseGlow = useCallback((ids: ReaderDailyGoalId[]) => {
    if (ids.length === 0) return;

    setGlow((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        next[id] = true;
      }
      return next;
    });

    for (const id of ids) {
      const existing = glowTimersRef.current[id];
      if (existing != null) {
        window.clearTimeout(existing);
      }
      glowTimersRef.current[id] = window.setTimeout(() => {
        setGlow((prev) => ({ ...prev, [id]: false }));
        delete glowTimersRef.current[id];
      }, READER_GOAL_EFFECT_MS);
    }
  }, []);

  const showBanner = useCallback((next: ReaderGoalAchievementBanner) => {
    setBanner(next);
    if (bannerTimerRef.current != null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBanner(null);
      bannerTimerRef.current = null;
    }, READER_GOAL_EFFECT_MS);
  }, []);

  useEffect(() => {
    if (!enabled || !sessionBaseline) return;

    const activeIds = activeReaderDailyGoalIds(dailyGoals);
    if (activeIds.length === 0) return;

    const metNow: Partial<Record<ReaderDailyGoalId, boolean>> = {};
    for (const id of activeIds) {
      metNow[id] = readerDailyGoalMet(id, totals, dailyGoals);
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      previousMetRef.current = metNow;
      return;
    }

    const previously = previousMetRef.current ?? {};
    const newlyMet = activeIds.filter(
      (id) => metNow[id] && !previously[id],
    );

    previousMetRef.current = metNow;

    if (newlyMet.length === 0) return;

    const allMet = allActiveReaderDailyGoalsMet(totals, dailyGoals);
    const allCelebrated = wasGoalCelebratedToday(activityDate, "all");

    if (allMet && !allCelebrated && newlyMet.length > 0) {
      markGoalsCelebrated(activityDate, [...activeIds, "all"]);
      pulseGlow(activeIds);
      showBanner({ kind: "all" });
      return;
    }

    const toCelebrate = newlyMet.filter(
      (id) => !wasGoalCelebratedToday(activityDate, id),
    );
    if (toCelebrate.length === 0) return;

    markGoalsCelebrated(activityDate, toCelebrate);
    pulseGlow(toCelebrate);
    const lastCelebrated = toCelebrate[toCelebrate.length - 1]!;
    showBanner({ kind: "single", goalId: lastCelebrated });
  }, [
    enabled,
    sessionBaseline,
    dailyGoals,
    totals,
    activityDate,
    pulseGlow,
    showBanner,
  ]);

  useEffect(() => {
    return () => {
      for (const id of Object.keys(glowTimersRef.current) as ReaderDailyGoalId[]) {
        const timer = glowTimersRef.current[id];
        if (timer != null) window.clearTimeout(timer);
      }
      if (bannerTimerRef.current != null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    initializedRef.current = false;
    previousMetRef.current = null;
    setGlow(NO_GLOW);
    setBanner(null);
  }, [
    activityDate,
    sessionKey,
    sessionBaseline,
    dailyGoals.linesEnabled,
    dailyGoals.wordsEnabled,
    dailyGoals.timeEnabled,
  ]);

  return { glow, banner, totals };
}