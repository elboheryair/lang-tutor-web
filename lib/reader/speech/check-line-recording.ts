import type { LearningLanguageCode } from "@/lib/languages";
import { isLearningLanguageCode } from "@/lib/languages";
import {
  lineMatchScore,
  lineSoundsLikeMatch,
} from "@/lib/reader/speech/compare-lines";
import { recognizeRecordingText } from "@/lib/reader/speech/recognize-recording";
import { isVoskSpeechCheckOffered } from "@/lib/reader/speech/speech-model";

export type LineRecordingCheckResult =
  | {
      status: "unavailable";
      reason:
        | "unsupported_language"
        | "no_vosk_model"
        | "model_missing"
        | "recognition_failed";
    }
  | {
      status: "checked";
      heardText: string;
      score: number;
      soundsLikeMatch: boolean;
    };

export async function checkLineRecording(
  audioBlob: Blob,
  expectedLine: string,
  languageCode: string,
): Promise<LineRecordingCheckResult> {
  if (!isLearningLanguageCode(languageCode)) {
    return { status: "unavailable", reason: "unsupported_language" };
  }

  const code = languageCode as LearningLanguageCode;
  if (!isVoskSpeechCheckOffered(code)) {
    return { status: "unavailable", reason: "no_vosk_model" };
  }

  let heardText: string | null;
  try {
    heardText = await recognizeRecordingText(audioBlob, expectedLine, code);
  } catch {
    return { status: "unavailable", reason: "recognition_failed" };
  }

  if (heardText === null) {
    return { status: "unavailable", reason: "model_missing" };
  }

  const score = lineMatchScore(expectedLine, heardText, code);
  return {
    status: "checked",
    heardText,
    score,
    soundsLikeMatch: lineSoundsLikeMatch(expectedLine, heardText, code),
  };
}