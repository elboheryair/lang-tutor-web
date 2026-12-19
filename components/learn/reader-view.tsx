"use client";

import { recordSessionCompleted } from "@/app/(authenticated)/analytics/actions";
import {
  completeDocumentSession,
  continueDocumentAfterCompletion,
  saveReaderStylePreferences,
  saveReadingPosition,
  saveSessionPracticeSnapshot,
} from "@/app/(authenticated)/learn/reader/actions";
import { localActivityDate } from "@/lib/analytics/activity-date";
import { useReaderDailySync } from "@/lib/analytics/use-reader-daily-sync";
import {
  buildStoredCompletionReport,
  type StoredCompletionReport,
} from "@/lib/reader/completion-report";
import { CompletionDialog } from "@/components/learn/reader/completion-dialog";
import { ExitConfirmDialog } from "@/components/learn/reader/exit-confirm-dialog";
import { ReaderRemote } from "@/components/learn/reader/reader-remote";
import { ReaderTextPanel } from "@/components/learn/reader/reader-text-panel";
import { ReaderToolbar } from "@/components/learn/reader/reader-toolbar";
import { EyeBreakNotice } from "@/components/learn/reader/eye-break-notice";
import { ReadingPausedNotice } from "@/components/learn/reader/reading-paused-notice";
import { RecordLineDialog } from "@/components/learn/reader/record-line-dialog";
import { buildSessionRecordingStats } from "@/lib/reader/recording-stats";
import { formatSessionTime } from "@/lib/reader/time";
import {
  lineIndexFromWordProgress,
  splitContentIntoLines,
  wordProgressPercent,
} from "@/lib/reader/text";
import { useReaderKeyboardShortcuts } from "@/lib/reader/use-reader-keyboard-shortcuts";
import {
  clampReaderFontSize,
  type ReaderStylePreferences,
} from "@/lib/reader/style-preferences";
import {
  normalizeDailyGoalsPreferences,
  type DailyGoalsPreferences,
  type ReaderWellnessPreferences,
} from "@/lib/daily-goals/preferences";
import {
  computeReaderSessionSnapshot,
  type ReaderDailyGoalTotals,
} from "@/lib/daily-goals/reader-progress";
import { useReaderDailyGoalAchievements } from "@/lib/daily-goals/use-reader-daily-goal-achievements";
import { ReaderGoalAchievementBannerSlot } from "@/components/learn/reader/reader-goal-achievement-banner";
import type { DisplayMode, HighlightOptions, ReaderTheme } from "@/lib/reader/types";
import { useRouter } from "next/navigation";
import { reportCountsAsCompletedInAnalytics } from "@/lib/analytics/completion-session";
import type { SessionSyncSnapshot } from "@/lib/analytics/session-deltas";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type ReaderViewProps = {
  documentId: string;
  title: string;
  content: string;
  initialPosition: number;
  initialCompletionReport: StoredCompletionReport | null;
  languageName: string;
  languageCode: string;
  initialStylePreferences: ReaderStylePreferences;
  initialWellnessPreferences: ReaderWellnessPreferences;
  dailyGoalsPreferences: DailyGoalsPreferences;
  todayGoalTotals: ReaderDailyGoalTotals;
};

export function ReaderView({
  documentId,
  title,
  content,
  initialPosition,
  initialCompletionReport,
  languageName,
  languageCode,
  initialStylePreferences,
  initialWellnessPreferences,
  dailyGoalsPreferences: initialDailyGoals,
  todayGoalTotals,
}: ReaderViewProps) {
  const router = useRouter();
  const lines = useMemo(() => splitContentIntoLines(content), [content]);
  const [theme, setTheme] = useState<ReaderTheme>(
    initialStylePreferences.theme,
  );
  const [displayMode, setDisplayMode] = useState<DisplayMode>(
    initialStylePreferences.displayMode,
  );
  const [highlightOptions, setHighlightOptions] = useState<HighlightOptions>(
    initialStylePreferences.highlightOptions,
  );
  const [fontSize, setFontSize] = useState(initialStylePreferences.fontSize);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [eyeBreakOpen, setEyeBreakOpen] = useState(false);
  const [pendingEyeProtectionPause, setPendingEyeProtectionPause] =
    useState(false);
  const eyeBreakIntervalSeconds =
    initialWellnessPreferences.eyeBreakMinutes * 60;
  const nextEyeBreakAtRef = useRef(
    initialWellnessPreferences.eyeBreakEnabled ? eyeBreakIntervalSeconds : 0,
  );
  const [recordOpen, setRecordOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [completionOpen, setCompletionOpen] = useState(false);
  const [uniqueRecordedLines, setUniqueRecordedLines] = useState<Set<number>>(
    () => new Set(),
  );
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const practiceSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const uniqueRecordedLinesRef = useRef(uniqueRecordedLines);
  const sessionSecondsRef = useRef(sessionSeconds);
  const styleSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stylePrefsInitializedRef = useRef(false);
  const currentLineRef = useRef(0);
  const [readyDocumentId, setReadyDocumentId] = useState<string | null>(null);
  const [sessionBaseline, setSessionBaseline] =
    useState<SessionSyncSnapshot | null>(null);
  const dailyGoals = useMemo(
    () => normalizeDailyGoalsPreferences(initialDailyGoals),
    [initialDailyGoals],
  );
  const [completionCountedInAnalytics, setCompletionCountedInAnalytics] =
    useState(() =>
      reportCountsAsCompletedInAnalytics(
        initialCompletionReport,
        initialPosition,
      ),
    );

  useEffect(() => {
    currentLineRef.current = currentLineIndex;
  }, [currentLineIndex]);

  useEffect(() => {
    uniqueRecordedLinesRef.current = uniqueRecordedLines;
  }, [uniqueRecordedLines]);

  useEffect(() => {
    sessionSecondsRef.current = sessionSeconds;
  }, [sessionSeconds]);

  const flushPracticeSnapshot = useCallback(async () => {
    if (lines.length === 0) return;
    const stats = buildSessionRecordingStats(
      lines,
      uniqueRecordedLinesRef.current,
      sessionSecondsRef.current,
    );
    const report = buildStoredCompletionReport(
      uniqueRecordedLinesRef.current,
      stats,
    );
    await saveSessionPracticeSnapshot(documentId, report);
  }, [documentId, lines]);

  const progressPercent = useMemo(() => {
    if (completionOpen) return 100;
    return wordProgressPercent(lines, currentLineIndex);
  }, [lines, currentLineIndex, completionOpen]);
  const modalBlocking = recordOpen || exitOpen || completionOpen;
  const textObscured =
    recordOpen || sessionPaused || exitOpen || completionOpen || eyeBreakOpen;
  const isLastLine =
    lines.length > 0 && currentLineIndex === lines.length - 1;

  const sessionTimerActive =
    !sessionPaused && !exitOpen && !completionOpen;

  const analyticsEnabled =
    readyDocumentId === documentId &&
    lines.length > 0 &&
    !completionOpen &&
    !reportCountsAsCompletedInAnalytics(
      initialCompletionReport,
      initialPosition,
    );

  const goalAchievementsEnabled =
    readyDocumentId === documentId && lines.length > 0;

  const { glow: goalAchievementGlow, banner: goalAchievementBanner } =
    useReaderDailyGoalAchievements({
      enabled: goalAchievementsEnabled,
      sessionKey: documentId,
      dailyGoals,
      todayAtReaderOpen: todayGoalTotals,
      lines,
      currentLineIndex,
      uniqueRecordedLines,
      sessionSeconds,
      sessionBaseline,
    });

  const { flush: flushDailyAnalytics } = useReaderDailySync({
    documentId,
    languageCode,
    lines,
    currentLineIndex,
    uniqueRecordedLines,
    sessionSeconds,
    enabled: analyticsEnabled,
  });

  const completionStats = useMemo(
    () =>
      buildSessionRecordingStats(lines, uniqueRecordedLines, sessionSeconds),
    [lines, uniqueRecordedLines, sessionSeconds],
  );

  const themeClasses = useMemo(
    () =>
      theme === "dark"
        ? {
            panel: "border-white/10 bg-zinc-900/50",
            text: "text-zinc-200",
            current: "bg-indigo-500/25 text-indigo-50",
            dull: "opacity-35",
          }
        : {
            panel: "border-zinc-200 bg-zinc-50",
            text: "text-zinc-800",
            current: "bg-indigo-100 text-indigo-950",
            dull: "opacity-40",
          },
    [theme],
  );

  const persistProgress = useCallback(
    (percent: number) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        void saveReadingPosition(documentId, percent);
        void flushPracticeSnapshot();
      }, 500);
    },
    [documentId, flushPracticeSnapshot],
  );

  const flushProgress = useCallback(async () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await saveReadingPosition(documentId, progressPercent);
    await flushPracticeSnapshot();
  }, [documentId, progressPercent, flushPracticeSnapshot]);

  useEffect(() => {
    if (lines.length === 0) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const reopeningCompleted =
      initialCompletionReport != null && initialPosition >= 100;

    let nextLineIndex: number;
    let nextRecorded: Set<number>;
    let nextSessionSeconds: number;

    if (reopeningCompleted) {
      nextLineIndex = Math.max(0, lines.length - 1);
      nextRecorded = new Set(initialCompletionReport.uniqueLineIndices);
      nextSessionSeconds = initialCompletionReport.sessionSeconds;
      setCurrentLineIndex(nextLineIndex);
      setUniqueRecordedLines(nextRecorded);
      setSessionSeconds(nextSessionSeconds);
      setCompletionOpen(true);
      setCompletionCountedInAnalytics(true);
    } else {
      nextLineIndex = lineIndexFromWordProgress(initialPosition, lines);
      nextRecorded = new Set(initialCompletionReport?.uniqueLineIndices ?? []);
      nextSessionSeconds = initialCompletionReport?.sessionSeconds ?? 0;
      setCurrentLineIndex(nextLineIndex);
      setSessionSeconds(nextSessionSeconds);
      setCompletionOpen(false);
      setUniqueRecordedLines(nextRecorded);
      setCompletionCountedInAnalytics(false);
    }

    setSessionBaseline(
      computeReaderSessionSnapshot(
        nextLineIndex,
        nextRecorded,
        nextSessionSeconds,
      ),
    );

    setSessionPaused(false);
    setEyeBreakOpen(false);
    setPendingEyeProtectionPause(false);
    setRecordOpen(false);
    setExitOpen(false);
    setReadyDocumentId(documentId);
  }, [documentId, initialPosition, initialCompletionReport, lines.length]);

  useEffect(() => {
    if (readyDocumentId !== documentId) return;
    persistProgress(progressPercent);
  }, [progressPercent, persistProgress, documentId, readyDocumentId]);

  useEffect(() => {
    if (readyDocumentId !== documentId || completionOpen) return;

    if (practiceSaveTimerRef.current) {
      clearTimeout(practiceSaveTimerRef.current);
    }
    practiceSaveTimerRef.current = setTimeout(() => {
      void flushPracticeSnapshot();
    }, 2000);

    return () => {
      if (practiceSaveTimerRef.current) {
        clearTimeout(practiceSaveTimerRef.current);
      }
    };
  }, [
    sessionSeconds,
    uniqueRecordedLines,
    documentId,
    readyDocumentId,
    completionOpen,
    flushPracticeSnapshot,
  ]);

  useEffect(() => {
    if (!stylePrefsInitializedRef.current) {
      stylePrefsInitializedRef.current = true;
      return;
    }

    if (styleSaveTimerRef.current) clearTimeout(styleSaveTimerRef.current);
    styleSaveTimerRef.current = setTimeout(() => {
      void saveReaderStylePreferences(languageCode, {
        fontSize,
        displayMode,
        highlightOptions,
        theme,
      });
    }, 500);

    return () => {
      if (styleSaveTimerRef.current) clearTimeout(styleSaveTimerRef.current);
    };
  }, [
    languageCode,
    fontSize,
    displayMode,
    highlightOptions.highlightCurrent,
    highlightOptions.dullRest,
    highlightOptions.boldCurrent,
    theme,
  ]);

  useEffect(() => {
    if (!sessionTimerActive) return;
    const id = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [sessionTimerActive]);

  const triggerEyeProtectionPause = useCallback(() => {
    setEyeBreakOpen(true);
    setSessionPaused(true);
    void flushProgress();
  }, [flushProgress]);

  useEffect(() => {
    if (!initialWellnessPreferences.eyeBreakEnabled) return;
    if (!sessionTimerActive || eyeBreakOpen) return;
    if (sessionSeconds < nextEyeBreakAtRef.current) return;

    while (nextEyeBreakAtRef.current <= sessionSeconds) {
      nextEyeBreakAtRef.current += eyeBreakIntervalSeconds;
    }

    if (recordOpen) {
      setPendingEyeProtectionPause(true);
      return;
    }

    triggerEyeProtectionPause();
  }, [
    sessionSeconds,
    sessionTimerActive,
    eyeBreakOpen,
    recordOpen,
    eyeBreakIntervalSeconds,
    initialWellnessPreferences.eyeBreakEnabled,
    triggerEyeProtectionPause,
  ]);

  useEffect(() => {
    if (!pendingEyeProtectionPause || recordOpen) return;
    if (!initialWellnessPreferences.eyeBreakEnabled) {
      setPendingEyeProtectionPause(false);
      return;
    }
    if (eyeBreakOpen) {
      setPendingEyeProtectionPause(false);
      return;
    }

    setPendingEyeProtectionPause(false);
    triggerEyeProtectionPause();
  }, [
    pendingEyeProtectionPause,
    recordOpen,
    eyeBreakOpen,
    initialWellnessPreferences.eyeBreakEnabled,
    triggerEyeProtectionPause,
  ]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (practiceSaveTimerRef.current) clearTimeout(practiceSaveTimerRef.current);
      if (styleSaveTimerRef.current) clearTimeout(styleSaveTimerRef.current);
    };
  }, []);

  const resumePracticeFromModal = useCallback(async () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setCompletionOpen(false);
    const percent = wordProgressPercent(lines, currentLineRef.current);
    await continueDocumentAfterCompletion(documentId, percent);
    await flushPracticeSnapshot();
    setCompletionCountedInAnalytics(false);
  }, [documentId, lines, flushPracticeSnapshot]);

  const showCompletion = useCallback(() => {
    setCompletionOpen(true);
  }, []);

  const goToLine = useCallback(
    (index: number) => {
      if (lines.length === 0) return;
      const nextIndex = Math.min(lines.length - 1, Math.max(0, index));
      if (completionOpen) {
        void (async () => {
          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          setCompletionOpen(false);
          const percent = wordProgressPercent(lines, nextIndex);
          await continueDocumentAfterCompletion(documentId, percent);
          await flushPracticeSnapshot();
          setCompletionCountedInAnalytics(false);
          setCurrentLineIndex(nextIndex);
        })();
        return;
      }
      setCurrentLineIndex(nextIndex);
    },
    [completionOpen, documentId, flushPracticeSnapshot, lines],
  );

  const tryAdvanceLine = useCallback(() => {
    if (lines.length === 0) return;
    const lineIndex = currentLineRef.current;
    if (lineIndex >= lines.length - 1) {
      showCompletion();
      return;
    }
    setCurrentLineIndex(lineIndex + 1);
  }, [lines.length, showCompletion]);

  const handleRecordYes = useCallback(() => {
    const lineIndex = currentLineRef.current;
    setRecordOpen(false);
    const nextRecorded = new Set(uniqueRecordedLinesRef.current);
    nextRecorded.add(lineIndex);
    uniqueRecordedLinesRef.current = nextRecorded;
    setUniqueRecordedLines(nextRecorded);
    void flushPracticeSnapshot();
    if (lineIndex >= lines.length - 1) {
      showCompletion();
      return;
    }
    setCurrentLineIndex(lineIndex + 1);
  }, [flushPracticeSnapshot, showCompletion]);

  const toggleSessionPause = useCallback(() => {
    setSessionPaused((paused) => {
      if (!paused) {
        void flushProgress();
      }
      return !paused;
    });
  }, [flushProgress]);

  const requestExit = useCallback(() => setExitOpen(true), []);

  const decreaseFont = useCallback(() => {
    setFontSize((size) => clampReaderFontSize(size - 1));
  }, []);

  const increaseFont = useCallback(() => {
    setFontSize((size) => clampReaderFontSize(size + 1));
  }, []);

  const openRecord = useCallback(() => setRecordOpen(true), []);

  const leaveToSources = useCallback(async () => {
    await flushDailyAnalytics();
    await flushProgress();
    router.push("/learn/source");
  }, [flushDailyAnalytics, flushProgress, router]);

  useReaderKeyboardShortcuts({
    enabled: !modalBlocking,
    canGoPrevious: currentLineIndex > 0,
    canGoNext: lines.length > 0,
    onPreviousLine: () => goToLine(currentLineIndex - 1),
    onNextLine: tryAdvanceLine,
    onRecord: openRecord,
    onTogglePause: toggleSessionPause,
    onRequestExit: requestExit,
    onDecreaseFont: decreaseFont,
    onIncreaseFont: increaseFont,
  });

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
      <div className="shrink-0">
        <ReaderToolbar
          title={title}
          languageName={languageName}
          theme={theme}
          displayMode={displayMode}
          highlightOptions={highlightOptions}
          fontSize={fontSize}
          sessionLabel={formatSessionTime(sessionSeconds)}
          sessionPaused={sessionPaused}
          onTogglePause={toggleSessionPause}
          onRequestExit={requestExit}
          wordProgressPercent={progressPercent}
          currentLine={currentLineIndex}
          totalLines={lines.length}
          onThemeToggle={() =>
            setTheme((t) => (t === "dark" ? "light" : "dark"))
          }
          onDisplayModeChange={setDisplayMode}
          onHighlightOptionsChange={setHighlightOptions}
          onFontSizeChange={(size) => setFontSize(clampReaderFontSize(size))}
          goalAchievementGlow={goalAchievementGlow}
        />
      </div>

      <div className="relative mx-auto mt-3 min-h-0 w-full max-w-4xl flex-1 shrink">
        <ReaderGoalAchievementBannerSlot
          banner={goalAchievementBanner}
          isDark={theme === "dark"}
        />
        <ReaderTextPanel
          lines={lines}
          currentLineIndex={currentLineIndex}
          displayMode={displayMode}
          highlightOptions={highlightOptions}
          fontSize={fontSize}
          themeClasses={themeClasses}
          obscured={textObscured}
        />
        {eyeBreakOpen && (
          <EyeBreakNotice
            minutes={initialWellnessPreferences.eyeBreakMinutes}
            isDark={theme === "dark"}
            onDismiss={() => {
              setEyeBreakOpen(false);
              setSessionPaused(false);
            }}
          />
        )}
        {sessionPaused && !eyeBreakOpen && !modalBlocking && (
          <ReadingPausedNotice
            isDark={theme === "dark"}
            onContinue={() => setSessionPaused(false)}
          />
        )}
      </div>

      <div className="shrink-0 pb-1 pt-2">
        <ReaderRemote
          canGoPrevious={currentLineIndex > 0}
          canGoNext={!isLastLine || lines.length > 0}
          onPrevious={() => goToLine(currentLineIndex - 1)}
          onNext={tryAdvanceLine}
          onRecord={openRecord}
        />
      </div>

      <RecordLineDialog
        open={recordOpen}
        expectedLine={lines[currentLineIndex] ?? ""}
        languageCode={languageCode}
        onCancel={() => setRecordOpen(false)}
        onNo={() => setRecordOpen(false)}
        onYes={handleRecordYes}
      />

      <ExitConfirmDialog
        open={exitOpen}
        onCancel={() => setExitOpen(false)}
        onConfirm={async () => {
          setExitOpen(false);
          await leaveToSources();
        }}
      />

      <CompletionDialog
        open={completionOpen}
        stats={completionStats}
        onContinueReading={() => {
          void resumePracticeFromModal();
        }}
        onGoToSources={async () => {
          if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
          await flushDailyAnalytics();
          if (!completionCountedInAnalytics) {
            const activityDate = localActivityDate();
            const report = {
              ...buildStoredCompletionReport(
                uniqueRecordedLines,
                completionStats,
              ),
              analyticsCompletionDate: activityDate,
            };
            await completeDocumentSession(documentId, report);
            await recordSessionCompleted(languageCode, activityDate);
            setCompletionCountedInAnalytics(true);
          }
          setCompletionOpen(false);
          router.push("/learn/source");
        }}
      />
    </div>
  );
}