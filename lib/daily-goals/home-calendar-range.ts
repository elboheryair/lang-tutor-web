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