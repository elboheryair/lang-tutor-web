"use server";

import { saveProfileFields } from "@/lib/profiles";
import { isUiLanguageCode } from "@/lib/ui-language";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { redirect } from "next/navigation";

export type ProfileFormState = {
  error?: string;
  success?: boolean;
};

export async function updateProfile(
  _prev: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  await connection();

  const nickname = (formData.get("nickname") as string | null)?.trim() ?? "";
  const interfaceLanguageRaw =
    (formData.get("interface_language") as string | null)?.trim() ?? "en";

  if (!nickname) {
    return { error: "Nickname is required." };
  }

  if (nickname.length > 64) {
    return { error: "Nickname must be 64 characters or fewer." };
  }

  if (!isUiLanguageCode(interfaceLanguageRaw)) {
    return { error: "Choose a valid interface language." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const showHomeGoalCalendar =
    formData.get("show_home_goal_calendar") === "true";
  const showHomeDailyGoalProgress =
    formData.get("show_home_daily_goal_progress") === "true";

  const result = await saveProfileFields(user.id, {
    nickname,
    interfaceLanguage: interfaceLanguageRaw,
    showHomeGoalCalendar,
    showHomeDailyGoalProgress,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath("/profile");
  return { success: true };
}