import { AuthenticatedPageFallback } from "@/components/authenticated-page-fallback";
import { PreferencesForm } from "@/components/preferences-form";
import { requireUser } from "@/lib/auth/require-user";
import { getDailyGoalsPreferences } from "@/lib/daily-goals/goals-preferences";
import type { Metadata } from "next";
import {
  getInterfaceLanguageFromProfile,
  getProfileForUser,
  getShowHomeDailyGoalProgressFromProfile,
  getShowHomeGoalCalendarFromProfile,
} from "@/lib/profiles";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Preferences",
};

async function ProfileEditor() {
  const user = await requireUser();
  const [profile, dailyGoalsPreferences] = await Promise.all([
    getProfileForUser(user.id),
    getDailyGoalsPreferences(user.id),
  ]);
  const nickname = profile?.nickname ?? user.email?.split("@")[0] ?? "";

  return (
    <PreferencesForm
      initialNickname={nickname}
      initialInterfaceLanguage={getInterfaceLanguageFromProfile(profile)}
      initialShowHomeGoalCalendar={getShowHomeGoalCalendarFromProfile(profile)}
      initialShowHomeDailyGoalProgress={getShowHomeDailyGoalProgressFromProfile(
        profile,
      )}
      initialDailyGoalsPreferences={dailyGoalsPreferences}
    />
  );
}

export default function ProfilePage() {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        Preferences
      </h1>
      <p className="mt-2 max-w-xl text-zinc-400">
        Manage your account, home dashboard widgets, and reading wellness
        reminders in one place.
      </p>
      <Suspense fallback={<AuthenticatedPageFallback />}>
        <ProfileEditor />
      </Suspense>
    </div>
  );
}