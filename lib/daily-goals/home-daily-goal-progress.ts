import { formatHomeDailyGoalPracticeTime } from "@/lib/analytics/activity-date";
import type { DailyReadingMetrics } from "@/lib/analytics/types";
import { DAILY_GOAL_HOME_LABELS } from "@/lib/daily-goals/goal-accent-colors";
import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import { computeDailyGoalDayStatus } from "@/lib/daily-goals/day-status";
import type { ReaderDailyGoalId } from "@/lib/daily-goals/reader-progress";

export type HomeDailyGoalProgressRow = {
  id: ReaderDailyGoalId;
  label: string;
  met: boolean;
  percent: number;
  currentLabel: string;
  targetLabel: string;
};

export function buildHomeDailyGoalProgressRows(
  metrics: DailyReadingMetrics,
  goals: DailyGoalsPreferences,
): HomeDailyGoalProgressRow[] {
  const day = computeDailyGoalDayStatus(metrics, goals);

  return day.goals.map((goal) => {
    const ratio =
      goal.target > 0 ? (goal.current / goal.target) * 100 : 0;
    const percent = Math.max(0, Math.round(ratio));

    return {
      id: goal.id,
      label: DAILY_GOAL_HOME_LABELS[goal.id],
      met: goal.met,
      percent,
      currentLabel:
        goal.id === "time"
          ? formatHomeDailyGoalPracticeTime(goal.current)
          : goal.currentLabel,
      targetLabel: goal.targetLabel,
    };
  });
}