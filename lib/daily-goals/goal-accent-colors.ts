import type { ReaderDailyGoalId } from "@/lib/daily-goals/reader-progress";

export type DailyGoalAccentColors = {
  /** Reader frame glow / progress bar highlight */
  primary: string;
  /** Deeper accent (gradients, emphasis) */
  secondary: string;
};

/** Matches Reader goal-achievement accent hues. */
export const DAILY_GOAL_ACCENT_COLORS: Record<
  ReaderDailyGoalId,
  DailyGoalAccentColors
> = {
  time: { primary: "#38bdf8", secondary: "#0ea5e9" },
  words: { primary: "#fbbf24", secondary: "#f59e0b" },
  lines: { primary: "#c084fc", secondary: "#a855f7" },
};

export const DAILY_GOAL_HOME_LABELS: Record<ReaderDailyGoalId, string> = {
  time: "Practice time",
  words: "Words",
  lines: "Lines",
};