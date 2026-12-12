import { createClient } from "@/lib/supabase/server";
import {
  normalizeUiLanguage,
  type UiLanguageCode,
} from "@/lib/ui-language";

export type Profile = {
  id: string;
  nickname: string;
  selected_language: string | null;
  interface_language: string;
  show_home_goal_calendar: boolean;
  show_home_daily_goal_progress: boolean;
  updated_at: string;
};

export async function getProfileForUser(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, nickname, selected_language, interface_language, show_home_goal_calendar, show_home_daily_goal_progress, updated_at",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Failed to load profile:", error.message);
    return null;
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    interface_language: data.interface_language ?? "en",
    show_home_goal_calendar: data.show_home_goal_calendar ?? true,
    show_home_daily_goal_progress: data.show_home_daily_goal_progress ?? true,
  };
}

export function getShowHomeGoalCalendarFromProfile(
  profile: Pick<Profile, "show_home_goal_calendar"> | null | undefined,
): boolean {
  if (!profile) return true;
  return profile.show_home_goal_calendar !== false;
}

export function getShowHomeDailyGoalProgressFromProfile(
  profile: Pick<Profile, "show_home_daily_goal_progress"> | null | undefined,
): boolean {
  if (!profile) return true;
  return profile.show_home_daily_goal_progress !== false;
}

export function getInterfaceLanguageFromProfile(
  profile: Pick<Profile, "interface_language"> | null | undefined,
): UiLanguageCode {
  return normalizeUiLanguage(profile?.interface_language);
}

export async function saveProfileFields(
  userId: string,
  fields: {
    nickname: string;
    interfaceLanguage: UiLanguageCode;
    showHomeGoalCalendar: boolean;
    showHomeDailyGoalProgress: boolean;
  },
): Promise<
  | {
      ok: true;
      nickname: string;
      interfaceLanguage: UiLanguageCode;
      showHomeGoalCalendar: boolean;
      showHomeDailyGoalProgress: boolean;
    }
  | { ok: false; error: string }
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        nickname: fields.nickname,
        interface_language: fields.interfaceLanguage,
        show_home_goal_calendar: fields.showHomeGoalCalendar,
        show_home_daily_goal_progress: fields.showHomeDailyGoalProgress,
      },
      { onConflict: "id" },
    )
    .select(
      "nickname, interface_language, show_home_goal_calendar, show_home_daily_goal_progress",
    )
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data) {
    return { ok: false, error: "No profile row was saved." };
  }

  return {
    ok: true,
    nickname: data.nickname,
    interfaceLanguage: normalizeUiLanguage(data.interface_language),
    showHomeGoalCalendar: data.show_home_goal_calendar ?? true,
    showHomeDailyGoalProgress: data.show_home_daily_goal_progress ?? true,
  };
}

export async function saveProfileNickname(
  userId: string,
  nickname: string,
): Promise<{ ok: true; nickname: string } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, nickname }, { onConflict: "id" })
    .select("nickname")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data) {
    return { ok: false, error: "No profile row was saved." };
  }

  return { ok: true, nickname: data.nickname };
}

export async function saveSelectedLanguage(
  userId: string,
  languageCode: string,
  fallbackNickname: string,
): Promise<
  | { ok: true; selectedLanguage: string }
  | { ok: false; error: string }
> {
  const supabase = await createClient();

  const { data: updated, error: updateError } = await supabase
    .from("profiles")
    .update({ selected_language: languageCode })
    .eq("id", userId)
    .select("selected_language")
    .maybeSingle();

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  if (updated?.selected_language) {
    return { ok: true, selectedLanguage: updated.selected_language };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("profiles")
    .insert({
      id: userId,
      nickname: fallbackNickname,
      selected_language: languageCode,
    })
    .select("selected_language")
    .single();

  if (insertError) {
    return { ok: false, error: insertError.message };
  }

  if (!inserted?.selected_language) {
    return { ok: false, error: "No profile row was saved." };
  }

  return { ok: true, selectedLanguage: inserted.selected_language };
}
