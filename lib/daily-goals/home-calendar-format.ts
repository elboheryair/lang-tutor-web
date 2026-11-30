import { localActivityDate } from "@/lib/analytics/activity-date";

function parseLocalDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatHomeGoalCalendarDayHeading(
  isoDate: string,
  now = new Date(),
): string {
  const today = localActivityDate(now);
  if (isoDate === today) {
    return "Today";
  }

  const date = parseLocalDate(isoDate);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isoDate === localActivityDate(yesterday)) {
    return "Yesterday";
  }

  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatHomeGoalCalendarDetailDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}