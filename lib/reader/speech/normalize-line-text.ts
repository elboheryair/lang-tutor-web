import type { LearningLanguageCode } from "@/lib/languages";

const PUNCTUATION = /[\p{P}\p{S}]/gu;

export function normalizeLineText(
  text: string,
  languageCode: LearningLanguageCode,
): string {
  const normalized = text.normalize("NFC").replace(PUNCTUATION, " ").trim();
  const collapsed = normalized.replace(/\s+/g, " ");
  if (languageCode === "en") {
    return collapsed.toLowerCase();
  }
  return collapsed;
}

export function tokenizeLineText(
  text: string,
  languageCode: LearningLanguageCode,
): string[] {
  const normalized = normalizeLineText(text, languageCode);
  if (!normalized) return [];
  return normalized.split(" ").filter(Boolean);
}

/** Distinct words for Vosk grammar hints. */
export function grammarWordsFromLine(
  line: string,
  languageCode: LearningLanguageCode,
): string[] {
  const tokens = tokenizeLineText(line, languageCode);
  const seen = new Set<string>();
  const words: string[] = [];
  for (const token of tokens) {
    if (seen.has(token)) continue;
    seen.add(token);
    words.push(token);
  }
  return words;
}