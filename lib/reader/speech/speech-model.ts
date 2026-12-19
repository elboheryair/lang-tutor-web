import type { LearningLanguageCode } from "@/lib/languages";
import { isLearningLanguageCode } from "@/lib/languages";
import type { Model } from "vosk-browser";

/** Languages with a known Vosk small model (see alphacephei.com/vosk/models). */
export const VOSK_SPEECH_CHECK_LANGUAGES: readonly LearningLanguageCode[] = [
  "en",
];

const SPEECH_MODEL_PATH: Partial<Record<LearningLanguageCode, string>> = {
  en: "/speech-models/en.tar.gz",
};

/** Mirrors used by `npm run speech-models:download`. */
export const SPEECH_MODEL_SOURCES: Record<
  "en",
  { fileName: string; downloadUrls: string[] }
> = {
  en: {
    fileName: "en.tar.gz",
    downloadUrls: [
      "https://huggingface.co/Andesprit/vosk-small/resolve/main/vosk-model-small-en-us-0.15.tar.gz",
      "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.tar.gz",
    ],
  },
};

export function isVoskSpeechCheckOffered(
  languageCode: string,
): languageCode is LearningLanguageCode {
  return (
    isLearningLanguageCode(languageCode) &&
    VOSK_SPEECH_CHECK_LANGUAGES.includes(languageCode)
  );
}

const MODEL_LOAD_TIMEOUT_MS = 45_000;
const MIN_MODEL_BYTES = 1_000_000;

const modelPromises = new Map<string, Promise<Model>>();

export function speechModelPathForLanguage(
  languageCode: string,
): string | null {
  if (!isVoskSpeechCheckOffered(languageCode)) return null;
  return SPEECH_MODEL_PATH[languageCode] ?? null;
}

export async function isSpeechModelAvailable(
  modelUrl: string,
): Promise<boolean> {
  try {
    const response = await fetch(modelUrl, { method: "HEAD" });
    if (!response.ok) return false;

    const type = (response.headers.get("content-type") ?? "").toLowerCase();
    if (type.includes("text/html")) return false;

    const length = Number(response.headers.get("content-length") ?? "0");
    if (length > 0 && length < MIN_MODEL_BYTES) return false;
    if (length >= MIN_MODEL_BYTES) return true;

    // Local dev servers often omit Content-Length on HEAD.
    const probe = await fetch(modelUrl, { headers: { Range: "bytes=0-0" } });
    if (!(probe.ok || probe.status === 206)) return false;
    const total = probe.headers.get("content-range")?.match(/\/(\d+)/)?.[1];
    if (!total) return true;
    return Number(total) >= MIN_MODEL_BYTES;
  } catch {
    return false;
  }
}

async function importCreateModel() {
  const mod = await import("vosk-browser");
  return mod.createModel;
}

export async function loadSpeechModel(modelUrl: string): Promise<Model> {
  const existing = modelPromises.get(modelUrl);
  if (existing) return existing;

  const loadPromise = (async () => {
    const createModel = await importCreateModel();
    const pending = createModel(modelUrl, -1);
    const guarded = new Promise<Model>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Speech model load timed out"));
      }, MODEL_LOAD_TIMEOUT_MS);
      pending.then(
        (model) => {
          clearTimeout(timer);
          resolve(model);
        },
        (error: unknown) => {
          clearTimeout(timer);
          reject(error instanceof Error ? error : new Error("Model load failed"));
        },
      );
    });
    return guarded;
  })();

  modelPromises.set(modelUrl, loadPromise);
  try {
    return await loadPromise;
  } catch (error) {
    modelPromises.delete(modelUrl);
    throw error;
  }
}