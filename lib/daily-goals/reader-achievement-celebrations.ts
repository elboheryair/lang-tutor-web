import type { ReaderDailyGoalId } from "@/lib/daily-goals/reader-progress";

const STORAGE_KEY_PREFIX = "reader-daily-goal-celebrations";

export type ReaderGoalCelebrationRecord = Partial<
  Record<ReaderDailyGoalId | "all", true>
>;

function storageKey(activityDate: string): string {
  return `${STORAGE_KEY_PREFIX}:${activityDate}`;
}

export function readGoalCelebrationRecord(
  activityDate: string,
): ReaderGoalCelebrationRecord {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(storageKey(activityDate));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ReaderGoalCelebrationRecord;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function markGoalsCelebrated(
  activityDate: string,
  ids: (ReaderDailyGoalId | "all")[],
): ReaderGoalCelebrationRecord {
  if (typeof window === "undefined") return {};

  const previous = readGoalCelebrationRecord(activityDate);
  const next: ReaderGoalCelebrationRecord = { ...previous };
  for (const id of ids) {
    next[id] = true;
  }

  try {
    window.localStorage.setItem(storageKey(activityDate), JSON.stringify(next));
  } catch {
    // Ignore quota / privacy mode errors; celebrations may repeat in-session.
  }

  return next;
}

export function wasGoalCelebratedToday(
  activityDate: string,
  id: ReaderDailyGoalId | "all",
): boolean {
  return readGoalCelebrationRecord(activityDate)[id] === true;
}