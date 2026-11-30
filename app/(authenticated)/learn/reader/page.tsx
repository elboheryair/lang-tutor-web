import { AuthenticatedPageFallback } from "@/components/authenticated-page-fallback";
import { ReaderView } from "@/components/learn/reader-view";
import { requireLearningLanguage } from "@/lib/auth/learning-session";
import { localActivityDate } from "@/lib/analytics/activity-date";
import { getDailyReadingMetricsForDate } from "@/lib/analytics/daily-stats";
import { getDailyGoalsPreferences } from "@/lib/daily-goals/goals-preferences";
import { dailyGoalTotalsFromMetrics } from "@/lib/daily-goals/reader-progress";
import { getReaderStylePreferences } from "@/lib/reader-style-preferences";
import { getUserDocument } from "@/lib/user-documents";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

type ReaderPageProps = {
  searchParams: Promise<{ documentId?: string }>;
};

async function ReaderSearchParamsGate({
  searchParams,
}: {
  searchParams: Promise<{ documentId?: string }>;
}) {
  const { documentId } = await searchParams;

  if (!documentId) {
    redirect("/learn/source");
  }

  return <ReaderContent documentId={documentId} />;
}

async function ReaderContent({ documentId }: { documentId: string }) {
  const { user, language, languageCode } = await requireLearningLanguage();
  const document = await getUserDocument(user.id, documentId);

  if (!document) {
    notFound();
  }

  if (document.language !== languageCode) {
    redirect("/learn/source");
  }

  if (document.session_locked) {
    redirect("/learn/source");
  }

  const initialStylePreferences = await getReaderStylePreferences(
    user.id,
    languageCode,
  );
  const [dailyGoals, todayMetrics] = await Promise.all([
    getDailyGoalsPreferences(user.id),
    getDailyReadingMetricsForDate(
      user.id,
      languageCode,
      localActivityDate(),
    ),
  ]);

  return (
    <div className="h-full min-h-0">
      <ReaderView
        key={document.id}
        documentId={document.id}
        title={document.title}
        content={document.content}
        initialPosition={document.last_position}
        initialCompletionReport={document.completion_report}
        languageName={language.name}
        languageCode={languageCode}
        initialStylePreferences={initialStylePreferences}
        initialWellnessPreferences={{
          eyeBreakEnabled: dailyGoals.eyeBreakEnabled,
          eyeBreakMinutes: dailyGoals.eyeBreakMinutes,
        }}
        dailyGoalsPreferences={dailyGoals}
        todayGoalTotals={dailyGoalTotalsFromMetrics(todayMetrics)}
      />
    </div>
  );
}

export default function LearnReaderPage({ searchParams }: ReaderPageProps) {
  return (
    <div className="mx-auto h-[calc(100dvh-10.5rem)] w-full max-w-6xl overflow-hidden">
      <Suspense fallback={<AuthenticatedPageFallback />}>
        <ReaderSearchParamsGate searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
