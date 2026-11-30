import { localActivityDate } from "@/lib/analytics/activity-date";
import type { AnalyticsDateRange } from "@/lib/analytics/types";

function parseLocalDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfWeekSunday(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

function endOfWeekSaturday(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() + (6 - copy.getDay()));
  return copy;
}

export type HomeGoalCalendarLayout = {
  range: AnalyticsDateRange;
  gridDates: string[];
  monthStart: string;
  monthEnd: string;
  monthLabel: string;
};

export function homeGoalCalendarLayout(
  anchor = new Date(),
): HomeGoalCalendarLayout {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const monthStartDate = new Date(year, month, 1);
  const monthEndDate = new Date(year, month + 1, 0);
  const gridStart = startOfWeekSunday(monthStartDate);
  const gridEnd = endOfWeekSaturday(monthEndDate);

  const gridDates: string[] = [];
  for (
    let cursor = new Date(gridStart);
    cursor <= gridEnd;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    gridDates.push(localActivityDate(cursor));
  }

  const monthStart = localActivityDate(monthStartDate);
  const monthEnd = localActivityDate(monthEndDate);
  const monthLabel = monthStartDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return {
    range: {
      start: localActivityDate(gridStart),
      end: localActivityDate(gridEnd),
    },
    gridDates,
    monthStart,
    monthEnd,
    monthLabel,
  };
}

export function isDateInMonth(
  isoDate: string,
  monthStart: string,
  monthEnd: string,
): boolean {
  const date = parseLocalDate(isoDate);
  const start = parseLocalDate(monthStart);
  const end = parseLocalDate(monthEnd);
  return date >= start && date <= end;
}

/** First local calendar day (YYYY-MM-DD) of the month containing `iso`. */
export function monthStartForLocalDate(iso: string): string {
  const date = parseLocalDate(iso);
  return localActivityDate(new Date(date.getFullYear(), date.getMonth(), 1));
}

export function currentMonthStart(): string {
  const now = new Date();
  return localActivityDate(new Date(now.getFullYear(), now.getMonth(), 1));
}

/** First local calendar month the user may view (signup month). */
export function earliestViewableMonthStart(signupCreatedAtIso: string): string {
  return monthStartForLocalDate(localActivityDate(new Date(signupCreatedAtIso)));
}

export function homeGoalCalendarLayoutForMonthStart(
  monthStartIso: string,
): HomeGoalCalendarLayout {
  const anchor = parseLocalDate(monthStartIso);
  return homeGoalCalendarLayout(anchor);
}

export function addMonthsToMonthStart(
  monthStartIso: string,
  deltaMonths: number,
): string {
  const anchor = parseLocalDate(monthStartIso);
  return localActivityDate(
    new Date(anchor.getFullYear(), anchor.getMonth() + deltaMonths, 1),
  );
}

function yearMonthKey(monthStartIso: string): string {
  return monthStartIso.slice(0, 7);
}

export function isMonthStartWithinBounds(
  monthStartIso: string,
  earliestMonthStart: string,
  latestMonthStart: string,
): boolean {
  const ym = yearMonthKey(monthStartIso);
  return ym >= yearMonthKey(earliestMonthStart) && ym <= yearMonthKey(latestMonthStart);
}

export function homeGoalCalendarMonthNavigation(
  monthStartIso: string,
  earliestMonthStart: string,
  latestMonthStart: string,
): { canGoPrevious: boolean; canGoNext: boolean } {
  const ym = yearMonthKey(monthStartIso);
  return {
    canGoPrevious: ym > yearMonthKey(earliestMonthStart),
    canGoNext: ym < yearMonthKey(latestMonthStart),
  };
}