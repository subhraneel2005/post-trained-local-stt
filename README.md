# Alt+D Dictation

A minimal Electron app extracted from the `dummy` repo. Hold **Alt+D**, speak, and the audio is:

1. recorded in the renderer (MediaRecorder → 16 kHz mono WAV),
2. transcribed **locally** with [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`base.en`),
3. post-processed by an LLM of your choice to fix technical spelling (package names, flags, APIs, identifiers),
4. copied to your clipboard.

The LLM pass degrades gracefully: if no provider/key is configured, the network fails, or it times out, the raw whisper transcript is copied.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| **Alt+D** (hold) | Push-to-talk dictation. Release to transcribe and copy. |
| **Alt+M** | Open the AI settings panel (provider, API key, model). |

Max recording length is 60 seconds. `Alt+D` is a global shortcut; key-up is read from the focused island window.

## Getting started

Prerequisites: macOS/Linux/Windows, Node.js 24+, `cmake`, `git`, and a C++ toolchain.

```bash
# 1. Dependencies
(cd electron && npm install)
(cd renderer && npm install)

# 2. Local whisper (one-time; builds whisper.cpp + downloads ggml-base.en.bin)
(cd electron && npm run setup:whisper)

# 3. Run (next dev + tsc build + Electron)
(cd electron && npm run dev)
```

Then press **Alt+M** and set a provider, API key, and model. Keys are encrypted with `safeStorage` and stored in a local SQLite database.

## How it works

```
renderer (island)
  use-dictation.ts ── getUserMedia + MediaRecorder
        │ blobToMono16kWav (lib/wav.ts)
        ▼
  ipc: dictation:audio  (ArrayBuffer)
        ▼
electron/main.ts
  transcribe.ts ── spawn whisper-cli -m ggml-base.en.bin -f audio.wav -otxt
        ▼ raw text
  ai/polish.ts ── AI SDK generateText(resolveModel())
        ▼ corrected text
  clipboard.writeText(polished)
        ▼
  ipc: dictation:status { state: transcribing | polishing | done | error }
```

Key files:

- `electron/main.ts` — island window, global shortcuts, IPC wiring.
- `electron/transcribe.ts` — whisper.cpp subprocess and readiness check.
- `electron/ai/polish.ts` — LLM post-processing prompt and timeout/fallback.
- `electron/ai/provider.ts` — builds an AI SDK model from stored provider/key/model.
- `electron/ai/config.ts`, `electron/db/*` — encrypted key storage + settings via libsql/Drizzle.
- `electron/preload.ts` — the `window.electronAPI` bridge.
- `renderer/hooks/use-dictation.ts` — recording state machine, push-to-talk wiring.
- `renderer/lib/wav.ts` — PCM16 mono 16 kHz WAV encoding.
- `renderer/app/page.tsx` — the dynamic island UI.
- `renderer/components/settings-panel.tsx` — provider/key/model settings.

## Deliberately not included

This repo only contains the dictation feature. Chat, screenshots/circle-capture, browser automation, terminal, skills, sessions, and attachments from `dummy` were removed.

Small extraction adaptations:

- The settings panel is opened with **Alt+M** (there was no chat window to reach settings from; provider errors already referenced Alt+M).
- The post-transcription state shows “Copied to clipboard” instead of the chat-only “Send to chat” button.

## Resources

See [RESOURCES.md](./RESOURCES.md) for a curated path into local dictation (ASR models, VAD, streaming, native acceleration, and local LLM post-processing).
