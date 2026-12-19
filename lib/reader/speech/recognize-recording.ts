import type { LearningLanguageCode } from "@/lib/languages";
import { decodeRecordingBlob } from "@/lib/reader/speech/decode-recording-blob";
import { grammarWordsFromLine } from "@/lib/reader/speech/normalize-line-text";
import {
  isSpeechModelAvailable,
  loadSpeechModel,
  speechModelPathForLanguage,
} from "@/lib/reader/speech/speech-model";
import type { Model } from "vosk-browser";

const RECOGNITION_TIMEOUT_MS = 20_000;
const CHUNK_SAMPLES = 4096;

export async function recognizeRecordingText(
  audioBlob: Blob,
  expectedLine: string,
  languageCode: LearningLanguageCode,
): Promise<string | null> {
  const modelUrl = speechModelPathForLanguage(languageCode);
  if (!modelUrl || !(await isSpeechModelAvailable(modelUrl))) {
    return null;
  }

  const model = await loadSpeechModel(modelUrl);
  const { samples, sampleRate } = await decodeRecordingBlob(audioBlob);
  const grammarWords = grammarWordsFromLine(expectedLine, languageCode);
  const grammar =
    grammarWords.length > 0 ? JSON.stringify(grammarWords) : undefined;

  return recognizeSamples(model, samples, sampleRate, grammar);
}

function recognizeSamples(
  model: Model,
  samples: Float32Array,
  sampleRate: number,
  grammar: string | undefined,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const Recognizer = model.KaldiRecognizer;
    const recognizer = grammar
      ? new Recognizer(sampleRate, grammar)
      : new Recognizer(sampleRate);

    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Recognition timed out"));
    }, RECOGNITION_TIMEOUT_MS);

    const cleanup = () => {
      window.clearTimeout(timeout);
      recognizer.remove();
    };

    recognizer.on("result", (message) => {
      if (message.event !== "result") {
        cleanup();
        resolve("");
        return;
      }
      const text = message.result.text?.trim() ?? "";
      cleanup();
      resolve(text);
    });

    try {
      for (let offset = 0; offset < samples.length; offset += CHUNK_SAMPLES) {
        const slice = samples.subarray(
          offset,
          Math.min(samples.length, offset + CHUNK_SAMPLES),
        );
        recognizer.acceptWaveformFloat(slice, sampleRate);
      }
      recognizer.retrieveFinalResult();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}