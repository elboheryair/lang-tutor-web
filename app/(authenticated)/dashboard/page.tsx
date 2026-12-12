import { AuthenticatedPageFallback } from "@/components/authenticated-page-fallback";
import { DashboardStatsRotatingCard } from "@/components/dashboard-stats-rotating-card";
import { DailyGoalsWellness } from "@/components/daily-goals-wellness";
import { DashboardHomeColumns } from "@/components/dashboard-home-columns";
import { LanguageSelector } from "@/components/language-selector";
import { getCommunityWordsReadWeek } from "@/lib/community-stats";
import { localActivityDate } from "@/lib/analytics/activity-date";
import {
  getDailyReadingMetricsForDate,
  listDailyReadingMetrics,
} from "@/lib/analytics/daily-stats";
import { buildHomeDailyGoalProgressRows } from "@/lib/daily-goals/home-daily-goal-progress";
import { activeReaderDailyGoalIds } from "@/lib/daily-goals/reader-progress";
import { HomeDailyGoalProgress } from "@/components/home-daily-goal-progress";
import {
  buildHomeGoalCalendarDayStatuses,
  emptyDailyMetricsForDate,
} from "@/lib/daily-goals/day-status";
import {
  currentMonthStart,
  earliestViewableMonthStart,
  homeGoalCalendarLayout,
} from "@/lib/daily-goals/home-calendar-range";
import { normalizeDailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import { getDailyGoalsPreferences } from "@/lib/daily-goals/goals-preferences";
import { HomeGoalCalendar } from "@/components/home-goal-calendar";
import { requireUser } from "@/lib/auth/require-user";
import {
  getLearningLanguage,
  isLearningLanguageCode,
  type LearningLanguageCode,
} from "@/lib/languages";
import {
  getProfileForUser,
  getShowHomeDailyGoalProgressFromProfile,
  getShowHomeGoalCalendarFromProfile,
} from "@/lib/profiles";
import { Suspense } from "react";

function resolveInitialLanguage(
  stored: string | null | undefined,
): LearningLanguageCode | null {
  if (!stored || !isLearningLanguageCode(stored)) return null;
  return stored;
}

async function DashboardContent() {
  const user = await requireUser();
  const profile = await getProfileForUser(user.id);
  const nickname = profile?.nickname ?? user.email?.split("@")[0] ?? "there";
  const initialLanguageCode = resolveInitialLanguage(
    profile?.selected_language,
  );
  const activeLanguage = getLearningLanguage(initialLanguageCode);
  const communityStats = await getCommunityWordsReadWeek();
  const dailyGoalsPreferences = await getDailyGoalsPreferences(user.id);
  const normalizedGoals = normalizeDailyGoalsPreferences(dailyGoalsPreferences);
  const showHomeGoalCalendar = getShowHomeGoalCalendarFromProfile(profile);
  const showHomeDailyGoalProgress =
    getShowHomeDailyGoalProgressFromProfile(profile);
  const hasActiveDailyGoals =
    activeReaderDailyGoalIds(normalizedGoals).length > 0;

  const signupMonthStart = earliestViewableMonthStart(user.created_at);
  const latestMonthStart = currentMonthStart();
  let calendarLayout = homeGoalCalendarLayout();
  let calendarDayStatuses: ReturnType<typeof buildHomeGoalCalendarDayStatuses> =
    [];

  if (showHomeGoalCalendar && initialLanguageCode != null) {
    calendarDayStatuses = buildHomeGoalCalendarDayStatuses(
      calendarLayout.gridDates,
      await listDailyReadingMetrics(
        user.id,
        initialLanguageCode,
        calendarLayout.range,
      ),
      normalizedGoals,
    );
  }

  const todayActivityDate = localActivityDate();
  const dailyGoalProgressRows =
    showHomeDailyGoalProgress && hasActiveDailyGoals
      ? buildHomeDailyGoalProgressRows(
          initialLanguageCode != null
            ? await getDailyReadingMetricsForDate(
                user.id,
                initialLanguageCode,
                todayActivityDate,
              )
            : emptyDailyMetricsForDate(todayActivityDate),
          normalizedGoals,
        )
      : [];

  return (
    <>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        Hi, {nickname}
      </h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-zinc-400">
        {activeLanguage
          ? `You're set up to learn ${activeLanguage.name}. Switch languages anytime below.`
          : "Welcome back. Choose a learning language to get started."}
      </p>
      <DashboardHomeColumns
        language={
          <LanguageSelector initialLanguageCode={initialLanguageCode} />
        }
        stats={
          <DashboardStatsRotatingCard
            days={communityStats.days}
            totalWords={communityStats.totalWords}
          />
        }
      />
      {showHomeGoalCalendar ? (
        <HomeGoalCalendar
          key={initialLanguageCode ?? "no-language"}
          monthLabel={calendarLayout.monthLabel}
          monthStart={calendarLayout.monthStart}
          monthEnd={calendarLayout.monthEnd}
          dayStatuses={calendarDayStatuses}
          dailyGoals={normalizedGoals}
          languageSelected={initialLanguageCode != null}
          languageCode={initialLanguageCode}
          earliestMonthStart={signupMonthStart}
          latestMonthStart={latestMonthStart}
        />
      ) : null}
      {showHomeDailyGoalProgress && hasActiveDailyGoals ? (
        <HomeDailyGoalProgress
          rows={dailyGoalProgressRows}
          languageSelected={initialLanguageCode != null}
          className={showHomeGoalCalendar ? "mt-6" : "mt-10"}
        />
      ) : null}
      <DailyGoalsWellness initialPreferences={dailyGoalsPreferences} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">
        Dashboard
      </p>
      <Suspense fallback={<AuthenticatedPageFallback />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
