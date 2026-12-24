# Post-Trained Local STT

A lightweight local speech-to-text model post-trained on a base STT model, with a low-latency post-processing and cleanup pass — wrapped in a private push-to-talk desktop app that gets **technical jargon** right.

Hold **Alt / Option + D** in any app, speak, and release. Post-Trained Local STT:

1. records audio in the overlay renderer (`MediaRecorder` → 16 kHz mono WAV),
2. shows a live audio-bars pill while recording,
3. transcribes **locally** with [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (or our post-trained STT model — see [`GOAL.md`](./GOAL.md)),
4. cleans up technical spelling (package names, flags, APIs, identifiers) with a low-latency LLM pass,
5. copies the result and pastes it at the cursor in the app you were using.

Everything stays on-device; the LLM pass degrades gracefully to the raw transcript if no provider/key is configured, the network fails, or it times out.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| **Alt / Option + D** (hold) | Show the audio-bars overlay and record. Release either key to transcribe, paste at cursor, and hide. |
| **Esc** (while holding) | Cancel the recording without pasting. |
| **Alt + M** | Open the AI settings screen (provider, API key, model). |

Max recording length is 60 seconds. Pressing **Alt / Option + D** does not type into the focused app, and the overlay never steals focus — the transcript lands in the app that had focus.

## Getting started

Prerequisites: macOS/Linux/Windows, Node.js 24+, `cmake`, `git`, and a C++ toolchain.

```bash
# 1. Dependencies
(cd electron && npm install)
(cd ui && npm install)

# 2. Local whisper (one-time; builds whisper.cpp + downloads ggml-base.en.bin)
(cd electron && npm run setup:whisper)

# 3. Run everything (ui dev server + Electron)
npm run dev
```

On macOS, grant **Accessibility** permission when prompted so the global key hook and cursor paste work. If microphone or Accessibility access is denied, the overlay shows a clear message.

## How it works

```
overlay (ui/app/overlay)
  hold Alt/Option + D ── uiohook-napi (keydown/keyup, repeat-safe, Esc cancels)
        │ getUserMedia + MediaRecorder + AnalyserNode (bars)
        ▼
  ipc: dictation:audio  (WAV + paste flag)
        ▼
electron/main.ts
  transcribe.ts ── whisper-cli -m ggml-base.en.bin -f audio.wav -otxt
        ▼ raw text
  ai/polish.ts ── AI SDK generateText(resolveModel())
        ▼ corrected text
  clipboard.writeText(polished) ── paste at cursor (Cmd/Ctrl+V)
        ▼
  ipc: dictation:status { state: transcribing | polishing | done | error }
```

Key files:

- `ui/` — desktop UI (Speak, History, Stats, Settings), the overlay pill (`ui/app/overlay`), theme tokens (`ui/app/globals.css`).
- `electron/main.ts` — windows (desktop app + non-focusable overlay), global hotkey hook, IPC wiring, paste flow.
- `electron/transcribe.ts` — whisper.cpp subprocess and readiness check.
- `electron/ai/polish.ts` — LLM post-processing prompt and timeout/fallback.
- `electron/ai/provider.ts` — builds an AI SDK model from stored provider/key/model.
- `electron/paste.ts` — OS-level paste at cursor + Accessibility permission checks.
- `electron/ai/config.ts`, `electron/db/*` — encrypted key storage + settings via libsql/Drizzle.
- `electron/preload.ts` — the `window.electronAPI` bridge.
- `renderer/` — legacy island renderer kept for reference.

## Project goal & resources

- [`GOAL.md`](./GOAL.md) — main project goal: lightweight local STT post-trained on a base model, low-latency cleanup, benchmarks, weights, and a technical case study.
- [`RESOURCES.md`](./RESOURCES.md) — the 5 references needed to build it.
