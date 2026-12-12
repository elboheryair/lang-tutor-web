/** Local calendar date (YYYY-MM-DD) for daily rollups. */
export function localActivityDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function normalizePracticeSeconds(totalSeconds: number): number {
  const value = Number(totalSeconds);
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
}

export function formatPracticeDuration(totalSeconds: number): string {
  const seconds = normalizePracticeSeconds(totalSeconds);
  if (seconds < 60) {
    return `${seconds} sec`;
  }

  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 60) {
    const remainder = seconds % 60;
    if (remainder === 0) {
      return `${totalMinutes} min`;
    }
    return `${totalMinutes} min ${remainder} sec`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) {
    return `${hours} hr`;
  }
  return `${hours} hr ${minutes} min`;
}

/** Home daily goal practice bar (seconds only under 1 minute). */
export function formatHomeDailyGoalPracticeTime(totalSeconds: number): string {
  const seconds = normalizePracticeSeconds(totalSeconds);
  if (seconds < 60) {
    return `${seconds} sec`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (remainder === 0) {
    return `${minutes} min`;
  }
  return `${minutes} min ${remainder} sec`;
}