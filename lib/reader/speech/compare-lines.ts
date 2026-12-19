import type { LearningLanguageCode } from "@/lib/languages";
import {
  normalizeLineText,
  tokenizeLineText,
} from "@/lib/reader/speech/normalize-line-text";

/** Fraction of expected tokens found in the heard phrase (order-independent). */
export function lineMatchScore(
  expectedLine: string,
  heardText: string,
  languageCode: LearningLanguageCode,
): number {
  const expectedTokens = tokenizeLineText(expectedLine, languageCode);
  const heardTokens = tokenizeLineText(heardText, languageCode);

  if (expectedTokens.length === 0) {
    return heardTokens.length === 0 ? 1 : 0;
  }
  if (heardTokens.length === 0) return 0;

  const heardCounts = new Map<string, number>();
  for (const token of heardTokens) {
    heardCounts.set(token, (heardCounts.get(token) ?? 0) + 1);
  }

  let matched = 0;
  for (const token of expectedTokens) {
    const remaining = heardCounts.get(token) ?? 0;
    if (remaining > 0) {
      matched += 1;
      heardCounts.set(token, remaining - 1);
    }
  }

  const tokenScore = matched / expectedTokens.length;
  const expectedNorm = normalizeLineText(expectedLine, languageCode);
  const heardNorm = normalizeLineText(heardText, languageCode);
  if (!expectedNorm || !heardNorm) return tokenScore;

  const charScore =
    1 -
    levenshtein(expectedNorm, heardNorm) /
      Math.max(expectedNorm.length, heardNorm.length);

  return Math.max(tokenScore, charScore * 0.85);
}

export const LINE_MATCH_PASS_THRESHOLD = 0.72;

export function lineSoundsLikeMatch(
  expectedLine: string,
  heardText: string,
  languageCode: LearningLanguageCode,
): boolean {
  return (
    lineMatchScore(expectedLine, heardText, languageCode) >=
    LINE_MATCH_PASS_THRESHOLD
  );
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix: number[] = new Array(rows * cols);

  for (let i = 0; i < rows; i++) matrix[i * cols] = i;
  for (let j = 0; j < cols; j++) matrix[j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const idx = i * cols + j;
      matrix[idx] = Math.min(
        matrix[(i - 1) * cols + j] + 1,
        matrix[i * cols + (j - 1)] + 1,
        matrix[(i - 1) * cols + (j - 1)] + cost,
      );
    }
  }

  return matrix[(rows - 1) * cols + (cols - 1)];
}