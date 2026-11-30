import type { DailyReadingMetrics } from "@/lib/analytics/types";
import {
  computeSessionActivityDelta,
  type SessionSyncSnapshot,
} from "@/lib/analytics/session-deltas";
import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";

export type ReaderDailyGoalId = "lines" | "words" | "time";

export type ReaderDailyGoalTotals = Pick<
  DailyReadingMetrics,
  "linesRead" | "wordsRead" | "practiceSeconds"
>;

export function computeReaderSessionSnapshot(
  currentLineIndex: number,
  uniqueRecordedLines: ReadonlySet<number>,
  sessionSeconds: number,
): SessionSyncSnapshot {
  return {
    maxLineIndex: currentLineIndex,
    recordedLineIndices: new Set(uniqueRecordedLines),
    sessionSeconds,
  };
}

export function combineTodayWithSessionTotals(
  todayAtReaderOpen: ReaderDailyGoalTotals,
  lines: string[],
  sessionBaseline: SessionSyncSnapshot,
  sessionCurrent: SessionSyncSnapshot,
): ReaderDailyGoalTotals {
  const sessionDelta = computeSessionActivityDelta(
    lines,
    sessionBaseline,
    sessionCurrent,
  );

  return {
    linesRead: todayAtReaderOpen.linesRead + sessionDelta.linesRead,
    wordsRead: todayAtReaderOpen.wordsRead + sessionDelta.wordsRead,
    practiceSeconds:
      todayAtReaderOpen.practiceSeconds + sessionDelta.practiceSeconds,
  };
}

export function activeReaderDailyGoalIds(
  goals: DailyGoalsPreferences,
): ReaderDailyGoalId[] {
  const ids: ReaderDailyGoalId[] = [];
  if (goals.linesEnabled) ids.push("lines");
  if (goals.wordsEnabled) ids.push("words");
  if (goals.timeEnabled) ids.push("time");
  return ids;
}

export function readerDailyGoalMet(
  goalId: ReaderDailyGoalId,
  totals: ReaderDailyGoalTotals,
  goals: DailyGoalsPreferences,
): boolean {
  switch (goalId) {
    case "lines":
      return totals.linesRead >= goals.linesTarget;
    case "words":
      return totals.wordsRead >= goals.wordsTarget;
    case "time":
      return totals.practiceSeconds >= goals.timeTargetMinutes * 60;
  }
}

export function allActiveReaderDailyGoalsMet(
  totals: ReaderDailyGoalTotals,
  goals: DailyGoalsPreferences,
): boolean {
  const active = activeReaderDailyGoalIds(goals);
  if (active.length === 0) return false;
  return active.every((id) => readerDailyGoalMet(id, totals, goals));
}

export function emptyReaderDailyGoalTotals(): ReaderDailyGoalTotals {
  return { linesRead: 0, wordsRead: 0, practiceSeconds: 0 };
}

export function dailyGoalTotalsFromMetrics(
  metrics: DailyReadingMetrics,
): ReaderDailyGoalTotals {
  return {
    linesRead: metrics.linesRead,
    wordsRead: metrics.wordsRead,
    practiceSeconds: metrics.practiceSeconds,
  };
}
