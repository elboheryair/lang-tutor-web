import { eachDateInRange, fillDailySeries } from "@/lib/analytics/daily-stats";
import { createClient } from "@/lib/supabase/server";

export type CommunityWordsDay = {
  date: string;
  wordsRead: number;
  cumulativeWords: number;
};

type CommunityWordsRow = {
  activity_date: string;
  words_read: number | string;
};

function utcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function weekRange(anchorDate: string): { start: string; end: string } {
  const end = parseIsoDateOnly(anchorDate);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 6);
  return { start: start.toISOString().slice(0, 10), end: anchorDate };
}

function parseIsoDateOnly(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export async function getCommunityWordsReadWeek(): Promise<{
  days: CommunityWordsDay[];
  totalWords: number;
}> {
  const supabase = await createClient();
  const anchor = utcTodayIso();

  const { data, error } = await supabase.rpc("get_community_completed_words_by_day", {
    p_as_of: anchor,
  });

  if (error) {
    console.error("Failed to load community reading stats:", error.message);
    const empty = eachDateInRange(weekRange(anchor)).map((date) => ({
      date,
      wordsRead: 0,
      cumulativeWords: 0,
    }));
    return { days: empty, totalWords: 0 };
  }

  const rows = (data ?? []) as CommunityWordsRow[];
  const range = weekRange(anchor);
  const daily = fillDailySeries(
    range,
    rows.map((row) => ({
      date: row.activity_date,
      linesRead: 0,
      linesRecorded: 0,
      wordsRead: Number(row.words_read) || 0,
      wordsRecorded: 0,
      practiceSeconds: 0,
      completedSessions: 0,
    })),
  );

  let running = 0;
  const days: CommunityWordsDay[] = daily.map((row) => {
    running += row.wordsRead;
    return {
      date: row.date,
      wordsRead: row.wordsRead,
      cumulativeWords: running,
    };
  });

  return { days, totalWords: running };
}