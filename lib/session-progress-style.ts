/** Locked sessions at or above this progress count as Finished (green V, filters). */
export const SESSION_FINISHED_MIN_PERCENT = 90;

export function clampSessionProgress(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

/** At least 90% read — used for green V and locked “Finished” filter. */
export function sessionMeetsFinishedThreshold(progress: number): boolean {
  return clampSessionProgress(progress) >= SESSION_FINISHED_MIN_PERCENT;
}

/** @deprecated Use sessionMeetsFinishedThreshold */
export function sessionCountsAsFinished(progress: number): boolean {
  return sessionMeetsFinishedThreshold(progress);
}

export function sessionProgressStyle(progress: number): {
  accent: string;
  accentSoft: string;
} {
  const p = clampSessionProgress(progress);
  const hue = (p / 100) * 120;
  const accent = `hsl(${hue} 72% 48%)`;
  const accentSoft = `hsl(${hue} 72% 48% / 0.22)`;

  return { accent, accentSoft };
}