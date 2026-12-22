# Local Dictation — Learning Resources

Resources for building a robust local dictation pipeline, grouped by layer.

## 1. Speech recognition engines / models

- **whisper.cpp** — https://github.com/ggml-org/whisper.cpp
  - The engine this repo uses. Start with `whisper-cli`, then read the `examples/stream` and `examples/server` examples.
  - Docs in-repo cover Core ML, OpenVINO, CUDA, Vulkan, OpenBLAS, VAD, quantization, and benchmarks.
  - Important flags: `-t` threads, `-nt` no timestamps, `-otxt`, `--vad`, `-ml` max segment length, `--prompt`.
- **OpenAI Whisper** (original model + paper) — https://github.com/openai/whisper
  - Paper: *Robust Speech Recognition via Large-Scale Weak Supervision* — https://arxiv.org/abs/2212.04356
- **faster-whisper** (CTranslate2) — https://github.com/SYSTRAN/faster-whisper
  - Faster CPU/GPU inference, built-in VAD, good reference for chunking and batching.
- **WhisperX** — https://github.com/m-bain/whisperX
  - Word-level timestamps, diarization, batched inference; useful for latency/alignment ideas.
- **distil-whisper** — https://github.com/huggingface/distil-whisper
  - Smaller/faster distilled Whisper variants.
- **Moonshine** — https://github.com/moonshine-ai/moonshine
  - Models designed for short, on-device voice commands/dictation with lower latency than Whisper.
- **NVIDIA Parakeet / NeMo** — https://github.com/NVIDIA/NeMo
  - Strong English ASR baseline; check `parakeet-*` models.
- **whisper.rn** / **whisper.cpp bindings** — https://github.com/ggml-org/whisper.cpp/discussions/categories/bindings
  - If you want in-process inference instead of spawning a CLI, look at Node/N-API bindings (`smart-whisper`, `whisper-node`, `nodejs-whisper`).

## 2. Audio capture & prep

- **Web Audio API / MediaRecorder** — https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
  - Current implementation records Opus/WebM then decodes and resamples to 16 kHz mono PCM16 WAV.
- **AudioWorklet** — https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet
  - Better path for low-latency capture directly as PCM; avoids decode + resample pass.
- **SoX / ffmpeg** — for inspecting audio formats, resampling, trimming silence:
  - https://ffmpeg.org/ffmpeg-filters.html#silenceremove
- **PCM / WAV format** — https://wavefilegem.com/ or https://www-mmsp.ece.mcgill.ca/Documents/AudioFormats/WAVE/WAVE.html
  - Whisper expects 16 kHz mono 16-bit PCM. Everything else is conversion.

## 3. VAD, endpointing, streaming

- **Silero VAD** — https://github.com/snakers4/silero-vad
  - Lightweight VAD; whisper.cpp ships `--vad` support with a converted Silero model.
- **whisper.cpp VAD flags** — see the VAD section in whisper.cpp's README (`--vad-threshold`, `--vad-min-silence-duration-ms`, etc.).
- **WebRTC VAD** — https://github.com/wiseman/py-webrtcvad
- **whisper-stream** — `whisper.cpp/examples/stream`
  - Rolling-window streaming transcription; good naive baseline.
- **whisper-streaming / LocalAgreement** — https://github.com/ufal/whisper_streaming
  - Policy for committing partial hypotheses without flicker.
- **SimulStreaming** — https://github.com/ufal/SimulStreaming
  - AlignAtt-based low-latency streaming with Whisper.
- Terms to read up on: *endpointing*, *partial hypotheses*, *LocalAgreement*, *hallucination on silence*.

## 4. Hardware acceleration

- **whisper.cpp backends**: Core ML (Apple Neural Engine), Metal, CUDA, Vulkan, OpenBLAS, OpenVINO, ROCm/HIP.
- **Core ML model generation** — `whisper.cpp/models/generate-coreml-model.sh`
- **ANEForge** — https://github.com/sbryngelson/ANEForge
- **ONNX Runtime** — https://onnxruntime.ai/
- **MLX (Apple Silicon)** — https://github.com/ml-explore/mlx
  - `mlx-whisper` / `mlx-audio` for Apple-silicon-native Whisper inference.

## 5. LLM post-processing / cleanup

- **Vercel AI SDK** — https://sdk.vercel.ai/docs
  - Used here for provider-agnostic `generateText`.
- **Ollama** — https://github.com/ollama/ollama
  - Fully local LLM cleanup (e.g. `llama3.2:3b`, `qwen2.5:3b`).
- **llama.cpp** — https://github.com/ggml-org/llama.cpp
  - Run GGUF models directly; same ggml family as whisper.cpp.
- **Prompting ideas**: constrained edit prompt (only fix spelling/technical terms), diff-based correction, context injection (project glossary, recent clipboard), and strict timeouts with raw-transcript fallback.
- **Evaluation**: build a small set of your own recordings + expected transcripts; measure WER and post-processing edit accuracy before/after changes.

## 6. Existing local dictation apps to study

- **Handy** — https://github.com/cjpais/Handy
  - Cross-platform local push-to-talk with whisper/parakeet backends.
- **VoiceInk** — https://github.com/Beingpax/VoiceInk
  - macOS local dictation with LLM post-processing.
- **WhisperWriter** — https://github.com/savbell/whisper-writer
- **Superwhisper** — https://superwhisper.com/ (commercial; inspect UX ideas)
- **whisper-typing** — https://github.com/shirayu/whisper-typing
- **Buzz** — https://github.com/chidiwilliams/buzz
- **Talonic / MacWhisper** — commercial macOS options worth looking at for UX.

## 7. OS integration pitfalls (what makes it feel “robust”)

- **Global shortcut key-up**: Electron's `globalShortcut` has no key-up event. Current approach focuses a hidden window and uses `before-input-event` to catch release. Alternatives: native hooks (uIOhook-napi, node-global-key-listener, CGEventTap on macOS), or double-press toggle mode.
- **Microphone permissions** on macOS (Info.plist / `systemPreferences.askForMediaAccess`).
- **Accessibility / synthetic paste** if you want to insert text directly into the focused app instead of the clipboard: macOS Accessibility API (CGEventPost / AppleScript), Windows SendInput, Linux ydotool/xdotool.
- **Clipboard handling**: paste-on-release, restore previous clipboard, or keep transcript.
- **Model lifecycle**: keep whisper warm (server mode or persistent process) vs spawn per utterance; cold-start is often the biggest latency source after the model itself.
- **Concurrency**: cancel in-flight transcription when a new hold starts; queue or drop; handle app sleep/quit cleanly.

## 8. Benchmarks & datasets

- **LibriSpeech** — https://www.openslr.org/12
- **Common Voice** — https://commonvoice.mozilla.org/
- **Earnings-21** / **GigaSpeech** for domain-shift testing.
- **whisper.cpp bench** — `whisper-bench` binary and `scripts/bench.py`
- **Artificial Analysis speech leaderboard** — https://artificialanalysis.ai/speech-to-text (commercial model comparisons)
