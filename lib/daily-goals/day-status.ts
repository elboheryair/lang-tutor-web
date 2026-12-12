import {
  formatPracticeDuration,
  normalizePracticeSeconds,
} from "@/lib/analytics/activity-date";
import type { DailyReadingMetrics } from "@/lib/analytics/types";
import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import {
  activeReaderDailyGoalIds,
  readerDailyGoalMet,
  type ReaderDailyGoalId,
} from "@/lib/daily-goals/reader-progress";

export type DailyGoalOverallStatus =
  | "all"
  | "partial"
  | "none"
  | "no_active_goals";

export type DailyGoalMetricStatus = {
  id: ReaderDailyGoalId;
  label: string;
  met: boolean;
  current: number;
  target: number;
  currentLabel: string;
  targetLabel: string;
};

export type DailyGoalDayStatus = {
  date: string;
  activeGoalIds: ReaderDailyGoalId[];
  goals: DailyGoalMetricStatus[];
  metCount: number;
  activeCount: number;
  overall: DailyGoalOverallStatus;
};

const GOAL_LABELS: Record<ReaderDailyGoalId, string> = {
  lines: "Lines",
  words: "Words",
  time: "Time",
};

function metricStatusForDay(
  id: ReaderDailyGoalId,
  metrics: DailyReadingMetrics,
  goals: DailyGoalsPreferences,
): DailyGoalMetricStatus {
  const totals = {
    linesRead: metrics.linesRead,
    wordsRead: metrics.wordsRead,
    practiceSeconds: metrics.practiceSeconds,
  };
  const met = readerDailyGoalMet(id, totals, goals);

  switch (id) {
    case "lines":
      return {
        id,
        label: GOAL_LABELS.lines,
        met,
        current: metrics.linesRead,
        target: goals.linesTarget,
        currentLabel: metrics.linesRead.toLocaleString(),
        targetLabel: goals.linesTarget.toLocaleString(),
      };
    case "words":
      return {
        id,
        label: GOAL_LABELS.words,
        met,
        current: metrics.wordsRead,
        target: goals.wordsTarget,
        currentLabel: metrics.wordsRead.toLocaleString(),
        targetLabel: goals.wordsTarget.toLocaleString(),
      };
    case "time": {
      const practiceSeconds = normalizePracticeSeconds(metrics.practiceSeconds);
      return {
        id,
        label: GOAL_LABELS.time,
        met,
        current: practiceSeconds,
        target: goals.timeTargetMinutes * 60,
        currentLabel: formatPracticeDuration(practiceSeconds),
        targetLabel: `${goals.timeTargetMinutes} min`,
      };
    }
  }
}

export function computeDailyGoalDayStatus(
  metrics: DailyReadingMetrics,
  goals: DailyGoalsPreferences,
): DailyGoalDayStatus {
  const activeGoalIds = activeReaderDailyGoalIds(goals);
  const goalRows = activeGoalIds.map((id) =>
    metricStatusForDay(id, metrics, goals),
  );
  const metCount = goalRows.filter((row) => row.met).length;
  const activeCount = goalRows.length;

  let overall: DailyGoalOverallStatus;
  if (activeCount === 0) {
    overall = "no_active_goals";
  } else if (metCount === activeCount) {
    overall = "all";
  } else if (metCount === 0) {
    overall = "none";
  } else {
    overall = "partial";
  }

  return {
    date: metrics.date,
    activeGoalIds,
    goals: goalRows,
    metCount,
    activeCount,
    overall,
  };
}

export function emptyDailyMetricsForDate(date: string): DailyReadingMetrics {
  return {
    date,
    linesRead: 0,
    linesRecorded: 0,
    wordsRead: 0,
    wordsRecorded: 0,
    practiceSeconds: 0,
    completedSessions: 0,
  };
}

export function buildHomeGoalCalendarDayStatuses(
  gridDates: string[],
  metrics: DailyReadingMetrics[],
  goals: DailyGoalsPreferences,
): DailyGoalDayStatus[] {
  const byDate = new Map(metrics.map((row) => [row.date, row]));
  return gridDates.map((date) =>
    computeDailyGoalDayStatus(
      byDate.get(date) ?? emptyDailyMetricsForDate(date),
      goals,
    ),
  );
}

export function overallStatusLabel(overall: DailyGoalOverallStatus): string {
  switch (overall) {
    case "all":
      return "All goals met";
    case "partial":
      return "Partial";
    case "none":
      return "No goals met";
    case "no_active_goals":
      return "No active goals";
  }
}