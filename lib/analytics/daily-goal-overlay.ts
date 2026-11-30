import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";

/** Horizontal daily-goal guide on analytics charts (distinct from read / recorded series). */
export const DAILY_GOAL_LINE_STROKE = "#e879f9";

export const DAILY_GOAL_OVERLAY_IDS = [
  "lines",
  "words",
  "practice_time",
] as const;

export type DailyGoalOverlayId = (typeof DAILY_GOAL_OVERLAY_IDS)[number];

export type DailyGoalOverlayVisibility = Record<DailyGoalOverlayId, boolean>;

export const DEFAULT_DAILY_GOAL_OVERLAY: DailyGoalOverlayVisibility = {
  lines: false,
  words: false,
  practice_time: false,
};

export const DAILY_GOAL_OVERLAY_LABELS: Record<DailyGoalOverlayId, string> = {
  lines: "Lines",
  words: "Words",
  practice_time: "Practice time",
};

function isOverlayId(value: string): value is DailyGoalOverlayId {
  return (DAILY_GOAL_OVERLAY_IDS as readonly string[]).includes(value);
}

export function normalizeDailyGoalOverlay(
  input: Partial<DailyGoalOverlayVisibility> | null | undefined,
): DailyGoalOverlayVisibility {
  const base = { ...DEFAULT_DAILY_GOAL_OVERLAY };
  if (!input) return base;

  for (const id of DAILY_GOAL_OVERLAY_IDS) {
    if (typeof input[id] === "boolean") {
      base[id] = input[id]!;
    }
  }

  return base;
}

export function dailyGoalConfigured(
  dailyGoals: DailyGoalsPreferences,
  overlayId: DailyGoalOverlayId,
): boolean {
  switch (overlayId) {
    case "lines":
      return dailyGoals.linesEnabled;
    case "words":
      return dailyGoals.wordsEnabled;
    case "practice_time":
      return dailyGoals.timeEnabled;
    default:
      return false;
  }
}

export function dailyGoalTargetValue(
  dailyGoals: DailyGoalsPreferences,
  overlayId: DailyGoalOverlayId,
): number {
  switch (overlayId) {
    case "lines":
      return dailyGoals.linesTarget;
    case "words":
      return dailyGoals.wordsTarget;
    case "practice_time":
      return dailyGoals.timeTargetMinutes;
    default:
      return 0;
  }
}