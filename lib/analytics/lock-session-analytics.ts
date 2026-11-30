import type { UserDocument } from "@/lib/user-documents";
import {
  statsFromStoredReport,
  type StoredCompletionReport,
} from "@/lib/reader/completion-report";
import { incrementDailyReadingStats } from "@/lib/analytics/daily-stats";
import { splitContentIntoLines, totalWordsInLines } from "@/lib/reader/text";
import { SESSION_FINISHED_MIN_PERCENT } from "@/lib/session-progress-style";

export function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function resolveReportForLock(
  document: Pick<UserDocument, "content" | "completion_report">,
): StoredCompletionReport {
  if (document.completion_report) {
    return document.completion_report;
  }

  const lines = splitContentIntoLines(document.content);
  return {
    uniqueLineIndices: [],
    sessionSeconds: 0,
    totalLines: lines.length,
    totalWords: totalWordsInLines(lines),
    uniqueWordsRecorded: 0,
  };
}

export function readingMetricsFromDocumentForLock(
  document: Pick<UserDocument, "last_position" | "content" | "completion_report">,
) {
  const report = resolveReportForLock(document);
  const stats = statsFromStoredReport(report);
  const progress = Math.min(100, Math.max(0, document.last_position)) / 100;

  return {
    linesRead: Math.round(stats.totalLines * progress),
    linesRecorded: stats.uniqueLinesRecorded,
    wordsRead: Math.round(stats.totalWords * progress),
    wordsRecorded: stats.uniqueWordsRecorded,
    practiceSeconds: stats.sessionSeconds,
    completedSessions:
      document.last_position >= SESSION_FINISHED_MIN_PERCENT ? 1 : 0,
  };
}

export async function applyLockedSessionToAnalytics(
  document: UserDocument,
): Promise<
  | { ok: true; report: StoredCompletionReport }
  | { ok: false; error: string }
> {
  const report = resolveReportForLock(document);

  if (report.analyticsCompletionDate) {
    return { ok: true, report };
  }

  const metrics = readingMetricsFromDocumentForLock(document);

  const activityDate = utcTodayIso();
  const result = await incrementDailyReadingStats(document.language, {
    activityDate,
    ...metrics,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: result.error ?? "Could not update analytics.",
    };
  }

  return {
    ok: true,
    report: { ...report, analyticsCompletionDate: activityDate },
  };
}