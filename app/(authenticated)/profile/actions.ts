"use server";

import {
  getDailyGoalsPreferences,
  upsertDailyGoalsPreferences,
} from "@/lib/daily-goals/goals-preferences";
import { normalizeDailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import { saveProfileFields } from "@/lib/profiles";
import { isUiLanguageCode, type UiLanguageCode } from "@/lib/ui-language";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export type SavePreferencesInput = {
  nickname: string;
  interfaceLanguage: UiLanguageCode;
  showHomeGoalCalendar: boolean;
  showHomeDailyGoalProgress: boolean;
  eyeBreakEnabled: boolean;
  eyeBreakMinutes: number;
};

export type SavePreferencesResult = {
  ok: boolean;
  error?: string;
};

export async function savePreferences(
  input: SavePreferencesInput,
): Promise<SavePreferencesResult> {
  await connection();

  const nickname = input.nickname.trim();

  if (!nickname) {
    return { ok: false, error: "Nickname is required." };
  }

  if (nickname.length > 64) {
    return { ok: false, error: "Nickname must be 64 characters or fewer." };
  }

  if (!isUiLanguageCode(input.interfaceLanguage)) {
    return { ok: false, error: "Choose a valid interface language." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const profileResult = await saveProfileFields(user.id, {
    nickname,
    interfaceLanguage: input.interfaceLanguage,
    showHomeGoalCalendar: input.showHomeGoalCalendar,
    showHomeDailyGoalProgress: input.showHomeDailyGoalProgress,
  });

  if (!profileResult.ok) {
    return { ok: false, error: profileResult.error };
  }

  const currentGoals = await getDailyGoalsPreferences(user.id);
  const goalsResult = await upsertDailyGoalsPreferences(
    user.id,
    normalizeDailyGoalsPreferences({
      ...currentGoals,
      eyeBreakEnabled: input.eyeBreakEnabled,
      eyeBreakMinutes: input.eyeBreakMinutes,
    }),
  );

  if (!goalsResult.ok) {
    return { ok: false, error: goalsResult.error };
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  revalidatePath("/learn/reader");
  return { ok: true };
}