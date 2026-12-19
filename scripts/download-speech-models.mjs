import { createWriteStream } from "node:fs";
import { access } from "node:fs/promises";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "speech-models");

/** Vosk publishes a small English model; there is no official Hebrew Vosk model. */
const EN_MODEL = {
  outName: "en.tar.gz",
  urls: [
    "https://huggingface.co/Andesprit/vosk-small/resolve/main/vosk-model-small-en-us-0.15.tar.gz",
    "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.tar.gz",
  ],
};

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`);
  }
  await pipeline(response.body, createWriteStream(destination));
}

async function downloadEnglish() {
  const target = path.join(outDir, EN_MODEL.outName);
  if (await fileExists(target)) {
    console.log(`Skipping ${EN_MODEL.outName} (already exists).`);
    return;
  }

  let lastError;
  for (const url of EN_MODEL.urls) {
    console.log(`Downloading English model:\n  ${url}\n  -> ${target}`);
    try {
      await download(url, target);
      console.log(`Saved ${EN_MODEL.outName}`);
      return;
    } catch (error) {
      lastError = error;
      console.warn(`  Failed: ${error instanceof Error ? error.message : error}`);
    }
  }

  throw new Error(
    `Could not download English model. Last error: ${lastError instanceof Error ? lastError.message : lastError}`,
  );
}

await mkdir(outDir, { recursive: true });
await downloadEnglish();

console.log("");
console.log("Hebrew: Vosk does not ship a small Hebrew model (see public/speech-models/README.md).");
console.log("English repeat-check can use the downloaded model after you restart the dev server.");
console.log("Done.");