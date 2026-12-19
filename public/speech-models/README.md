# On-device speech models (Reader repeat check)

The Reader compares your recording to the highlighted line using a **Vosk** speech model that runs in the browser.

## English

| App file      | Language |
| ------------- | -------- |
| `en.tar.gz`   | English  |

Install once (not committed to git — ~40 MB):

```bash
npm run speech-models:download
```

Or save [vosk-model-small-en-us-0.15](https://alphacephei.com/vosk/models) as `public/speech-models/en.tar.gz` (use the `.tar.gz` archive, or zip repackaged the way [vosk-browser](https://github.com/ccoreilly/vosk-browser) expects).

## Hebrew

There is **no official small Hebrew model** on the [Vosk model list](https://alphacephei.com/vosk/models). The repeat-check dialog still works in Hebrew — you answer Yes/No yourself; only the automatic suggestion is skipped until we plug in a different on-device engine (e.g. ivrit-ai / Whisper).

If a model is missing, the repeat-check dialog still works; you only lose the automatic Yes/No suggestion.