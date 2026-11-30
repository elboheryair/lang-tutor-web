export type DailyGoalsPreferences = {
  wordsEnabled: boolean;
  wordsTarget: number;
  linesEnabled: boolean;
  linesTarget: number;
  timeEnabled: boolean;
  timeTargetMinutes: number;
  eyeBreakEnabled: boolean;
  eyeBreakMinutes: number;
};

export type ReaderWellnessPreferences = Pick<
  DailyGoalsPreferences,
  "eyeBreakEnabled" | "eyeBreakMinutes"
>;

export function defaultDailyGoalsPreferences(): DailyGoalsPreferences {
  return {
    wordsEnabled: false,
    wordsTarget: 500,
    linesEnabled: false,
    linesTarget: 50,
    timeEnabled: false,
    timeTargetMinutes: 20,
    eyeBreakEnabled: false,
    eyeBreakMinutes: 20,
  };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function normalizeDailyGoalsPreferences(
  input: Partial<DailyGoalsPreferences> | null | undefined,
): DailyGoalsPreferences {
  const base = defaultDailyGoalsPreferences();
  if (!input) return base;

  return {
    wordsEnabled: asBool(input.wordsEnabled, base.wordsEnabled),
    wordsTarget: clampInt(input.wordsTarget, 50, 3000, base.wordsTarget),
    linesEnabled: asBool(input.linesEnabled, base.linesEnabled),
    linesTarget: clampInt(input.linesTarget, 5, 300, base.linesTarget),
    timeEnabled: asBool(input.timeEnabled, base.timeEnabled),
    timeTargetMinutes: clampInt(input.timeTargetMinutes, 1, 480, base.timeTargetMinutes),
    eyeBreakEnabled: asBool(input.eyeBreakEnabled, base.eyeBreakEnabled),
    eyeBreakMinutes: clampInt(input.eyeBreakMinutes, 5, 120, base.eyeBreakMinutes),
  };
}