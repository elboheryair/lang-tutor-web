import {
  defaultDailyGoalsPreferences,
  normalizeDailyGoalsPreferences,
  type DailyGoalsPreferences,
} from "@/lib/daily-goals/preferences";
import { createClient } from "@/lib/supabase/server";

type DailyGoalsRow = {
  words_enabled: boolean;
  words_target: number;
  lines_enabled: boolean;
  lines_target: number;
  time_enabled: boolean;
  time_target_minutes: number;
  eye_break_enabled: boolean;
  eye_break_minutes: number;
};

function rowToPreferences(row: DailyGoalsRow): DailyGoalsPreferences {
  return normalizeDailyGoalsPreferences({
    wordsEnabled: row.words_enabled,
    wordsTarget: row.words_target,
    linesEnabled: row.lines_enabled,
    linesTarget: row.lines_target,
    timeEnabled: row.time_enabled,
    timeTargetMinutes: row.time_target_minutes,
    eyeBreakEnabled: row.eye_break_enabled,
    eyeBreakMinutes: row.eye_break_minutes,
  });
}

export async function getDailyGoalsPreferences(
  userId: string,
): Promise<DailyGoalsPreferences> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("daily_goals_preferences")
    .select(
      "words_enabled, words_target, lines_enabled, lines_target, time_enabled, time_target_minutes, eye_break_enabled, eye_break_minutes",
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Failed to load daily goals preferences:", error.message);
    return defaultDailyGoalsPreferences();
  }

  if (!data) {
    return defaultDailyGoalsPreferences();
  }

  return rowToPreferences(data as DailyGoalsRow);
}

export async function upsertDailyGoalsPreferences(
  userId: string,
  preferences: DailyGoalsPreferences,
): Promise<{ ok: boolean; error?: string }> {
  const normalized = normalizeDailyGoalsPreferences(preferences);
  const supabase = await createClient();

  const { error } = await supabase.from("daily_goals_preferences").upsert(
    {
      user_id: userId,
      words_enabled: normalized.wordsEnabled,
      words_target: normalized.wordsTarget,
      lines_enabled: normalized.linesEnabled,
      lines_target: normalized.linesTarget,
      time_enabled: normalized.timeEnabled,
      time_target_minutes: normalized.timeTargetMinutes,
      eye_break_enabled: normalized.eyeBreakEnabled,
      eye_break_minutes: normalized.eyeBreakMinutes,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    console.error("Failed to save daily goals preferences:", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}