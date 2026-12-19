"use server";

import { listDailyReadingMetrics } from "@/lib/analytics/daily-stats";
import {
  buildHomeGoalCalendarDayStatuses,
  type DailyGoalDayStatus,
} from "@/lib/daily-goals/day-status";
import {
  earliestViewableMonthStart,
  currentMonthStart,
  homeGoalCalendarLayoutForMonthStart,
  isMonthStartWithinBounds,
} from "@/lib/daily-goals/home-calendar-range";
import {
  getDailyGoalsPreferences,
  upsertDailyGoalsPreferences,
} from "@/lib/daily-goals/goals-preferences";
import {
  normalizeDailyGoalsPreferences,
  type DailyGoalsPreferences,
} from "@/lib/daily-goals/preferences";
import { isLearningLanguageCode } from "@/lib/languages";
import { saveSelectedLanguage } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export type LanguageActionResult = {
  ok: boolean;
  error?: string;
  selectedLanguage?: string;
};

export async function updateSelectedLanguage(
  languageCode: string,
): Promise<LanguageActionResult> {
  await connection();

  if (!isLearningLanguageCode(languageCode)) {
    return { ok: false, error: "That language is not supported yet." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const fallbackNickname = user.email?.split("@")[0] ?? "user";
  const result = await saveSelectedLanguage(
    user.id,
    languageCode,
    fallbackNickname,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/dashboard");
  return { ok: true, selectedLanguage: result.selectedLanguage };
}

export type DailyGoalsActionResult = {
  ok: boolean;
  error?: string;
};

export async function saveDailyGoalsPreferences(
  preferences: DailyGoalsPreferences,
): Promise<DailyGoalsActionResult> {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const normalized = normalizeDailyGoalsPreferences(preferences);
  const result = await upsertDailyGoalsPreferences(user.id, normalized);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/dashboard");
  revalidatePath("/profile");
  revalidatePath("/learn/reader");
  return { ok: true };
}

export type FetchHomeGoalCalendarMonthResult =
  | {
      ok: true;
      monthLabel: string;
      monthStart: string;
      monthEnd: string;
      dayStatuses: DailyGoalDayStatus[];
    }
  | { ok: false; error: string };

export async function fetchHomeGoalCalendarMonth(
  monthStart: string,
  languageCode: string,
): Promise<FetchHomeGoalCalendarMonthResult> {
  await connection();

  if (!isLearningLanguageCode(languageCode)) {
    return { ok: false, error: "That language is not supported yet." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const earliestMonthStart = earliestViewableMonthStart(user.created_at);
  const latestMonthStart = currentMonthStart();

  if (!isMonthStartWithinBounds(monthStart, earliestMonthStart, latestMonthStart)) {
    return { ok: false, error: "That month is outside your available history." };
  }

  const layout = homeGoalCalendarLayoutForMonthStart(monthStart);
  const normalizedGoals = normalizeDailyGoalsPreferences(
    await getDailyGoalsPreferences(user.id),
  );
  const metrics = await listDailyReadingMetrics(
    user.id,
    languageCode,
    layout.range,
  );
  const dayStatuses = buildHomeGoalCalendarDayStatuses(
    layout.gridDates,
    metrics,
    normalizedGoals,
  );

  return {
    ok: true,
    monthLabel: layout.monthLabel,
    monthStart: layout.monthStart,
    monthEnd: layout.monthEnd,
    dayStatuses,
  };
}
