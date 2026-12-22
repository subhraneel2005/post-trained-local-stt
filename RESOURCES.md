# Local Dictation — Articles, Technical Blogs & Architecture Write-ups

A reading list focused on **articles, papers, engineering blogs, and architecture write-ups** for building a robust local dictation system. GitHub repos are kept in a separate section at the end as implementation references.

---

## 1. Architecture & mental models

- **OpenAI — Introducing Whisper** — https://openai.com/index/whisper/
  - The original model overview: what Whisper is, multilingual/multitask framing, and where it fails.
- **Robust Speech Recognition via Large-Scale Weak Supervision (Whisper paper)** — https://arxiv.org/abs/2212.04356
  - The actual architecture: encoder/decoder transformer, 30-second windows, multitask tokens, data scale, and evaluation.
- **Hugging Face Audio Course — Speech Recognition** — https://huggingface.co/learn/audio-course/en/chapter3/introduction
  - Free course-style walkthrough of ASR pipelines, tokenizers, metrics, and fine-tuning. Start at https://huggingface.co/learn/audio-course/en/chapter0/introduction
- **Speech Processing for Machine Learning (Haytham Fayek)** — https://haythamfayek.com/2016/04/21/speech-processing-for-machine-learning.html
  - Classic blog deep dive into framing, windowing, STFT, Mel filterbanks, and MFCCs — the preprocessing Whisper’s log-Mel frontend builds on.
- **It’s Time for Local Speech Recognition (Picovoice)** — https://medium.com/picovoice/its-time-for-local-speech-recognition-df7c911fe944
  - Why on-device ASR matters, latency/privacy tradeoffs, and the architecture of always-available local speech interfaces.
- **Local-first software (Ink & Switch)** — https://www.inkandswitch.com/local-first/
  - Broad but important architecture essay for offline-first desktop apps: local state, sync boundaries, ownership, and failure modes.

## 2. Whisper internals, accuracy & hallucination

- **Whisper-Streaming: Turning Whisper into Real-Time Transcription System** — https://arxiv.org/abs/2307.14743
  - LocalAgreement policy for committing partial hypotheses without flicker. Essential reading for streaming dictation.
- **WhisperX: Time-Accurate Speech Transcription of Long-Form Audio** — https://arxiv.org/abs/2303.00747
  - Batched inference, VAD-based chunking, forced alignment, word timestamps — useful for longer utterances and latency analysis.
- **Distil-Whisper: Robust Knowledge Distillation via Large-Scale Pseudo Labelling** — https://arxiv.org/abs/2311.00430
  - How smaller, faster Whisper variants are built and what quality/speed tradeoffs to expect.
- **Careless Whisper: Speech-to-Text Hallucination Harms** — https://arxiv.org/abs/2402.08021
  - Failure analysis of Whisper hallucinations and their real-world consequences.
- **Why Whisper Hallucinates Loops on Silence (And 3 Guardrails That Stopped It)** — https://dev.to/pfwudev/why-whisper-hallucinates-loops-on-silence-and-3-guardrails-that-stopped-it-o55
  - Practical engineering write-up on silence handling, repetition loops, VAD, and fallback guards.
- **Whisper’s initial_prompt fixed none of 27 names… hotwords fixed 26** — https://dev.to/fetchloom/whispers-initialprompt-fixed-none-of-27-names-in-a-37-minute-recording-hotwords-fixed-26-1hhi
  - Practical comparison of prompt-based vs hotword-based vocabulary biasing for custom names/technical terms.
- **Hugging Face Blog — Fine-Tune Whisper for Multilingual ASR** — https://huggingface.co/blog/fine-tune-whisper
  - End-to-end training/evaluation walkthrough; useful if you outgrow off-the-shelf `base.en`.

## 3. Streaming, VAD, endpointing & latency

- **Silero VAD** — https://github.com/snakers4/silero-vad
  - Lightweight VAD widely used in local ASR stacks; also integrated into whisper.cpp via `--vad`.
- **Voice Activity Detection in Elixir with Membran** — https://underjord.io/voice-activity-detection-elixir-membrane.html
  - Engineering walkthrough of VAD as a pipeline stage (buffering, thresholds, segment boundaries) — transferable to any language.
- **Voice Activity Detection: Yet Another Engine (Picovoice)** — https://medium.com/picovoice/yet-another-voice-activity-detection-engine-7a2e5dfb3825
  - VAD design tradeoffs and how VAD engines differ from simple energy thresholds.
- **AudioWorklet latency: Firefox vs Chrome (Jeff Kaufman)** — https://www.jefftk.com/p/audioworklet-latency-firefox-vs-chrome
  - Measured latency differences in browser audio capture — useful when deciding between MediaRecorder and direct PCM capture.
- **SimulStreaming** — https://github.com/ufal/SimulStreaming
  - Low-latency streaming ASR architecture; read alongside the Whisper-Streaming paper.

## 4. Audio capture in the browser / Electron renderer

- **Chrome for Developers — Audio Worklet Design Pattern** — https://developer.chrome.com/blog/audio-worklet-design-pattern
  - Recommended architecture for low-latency audio processing on the web: worklet thread, message passing, ring buffers.
- **Chrome for Developers — Audio Worklet** — https://developer.chrome.com/blog/audio-worklet
  - Why AudioWorklet replaced ScriptProcessorNode and how it fits the audio graph.
- **MDN — Using the MediaStream Recording API** — https://developer.mozilla.org/en-US/docs/Web/API/MediaStream_Recording_API/Using_the_MediaStream_Recording_API
  - MediaRecorder lifecycle, chunks, MIME types, and stop/finalize behavior.
- **MDN — Web Audio API** — https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- **MDN — AudioWorklet** — https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet
- **Mozilla Hacks — High Performance Web Audio with AudioWorklet** — https://hacks.mozilla.org/2020/05/high-performance-web-audio-with-audioworklet-in-firefox/
  - Worklet thread model, performance characteristics, and real-world audio processing constraints.
- **Mozilla Hacks — Firefox 76: Audio Worklets and other tricks** — https://hacks.mozilla.org/2020/05/firefox-76-audio-worklets-and-other-tricks/
- **Whisper audio format note (16-bit WAV)** — https://github.com/ggml-org/whisper.cpp/blob/master/models/README.md
  - Practical reference for model formats and audio expectations.

## 5. Local LLM post-processing

- **Ollama Blog** — https://ollama.com/blog
  - Local model serving patterns; browse posts on structured outputs, tool calling, and model capabilities.
- **Ollama — Structured Outputs** — https://ollama.com/blog/structured-outputs
  - Schema-constrained generation. Useful if you want the cleanup pass to return a stable correction/diff object instead of free text.
- **Vercel AI SDK — Generating Text** — https://ai-sdk.dev/docs/ai-sdk-core/generating-text
  - Reference for the current provider-agnostic `generateText` post-processing pass.
- **Model 4: Our best model yet for local dictation and cleanup on Mac (Epilude)** — https://www.epilude.com/news/introducing-model-4
  - Commercial engineering write-up on local dictation + cleanup model design and tradeoffs.

## 6. Performance, hardware & on-device inference

- **Apple Machine Learning Research — Deploying Transformers on the Apple Neural Engine** — https://machinelearning.apple.com/research/neural-engine-transformers
  - How transformer encoders are mapped to ANE constraints; explains why Core ML Whisper can be much faster on Apple Silicon.
- **Hello Transcribe 5 (Ben Nortier)** — https://www.bjnortier.com/articles/hello-transcribe-5-launch/
  - Architecture/performance notes from an on-device macOS transcription app built around Core ML/Core AI.
- **Hello Transcribe 4** — https://www.bjnortier.com/articles/hello-transcribe-40/
- **Core AI tag / index** — https://www.bjnortier.com/articles/tag/core-ai/
- **Apple Core ML documentation** — https://developer.apple.com/documentation/coreml
- **Apple Accelerate documentation** — https://developer.apple.com/documentation/accelerate
  - vDSP/BNNS primitives for audio preprocessing and on-device numerics.
- **Parakeet TDT v3 vs Whisper large-v3-turbo vs Apple Speech: 25-language on-device benchmark on Apple Silicon** — https://dev.to/yapapp/parakeet-tdt-v3-vs-whisper-large-v3-turbo-vs-apple-speech-25-language-on-device-benchmark-on-apple-3d5n
  - Practical on-device model comparison, including speed and multilingual accuracy tradeoffs.
- **Qwen3-ASR vs faster-whisper in real time (the WER is not enough)** — https://nanosamur.ai/blog/posts/qwen-vs-whisper/
  - Real-time benchmark write-up arguing latency/UX metrics matter beyond WER.
- **Local Voice Dictation for an AI Coding App: Why the Answer Depends on Your Hardware** — https://dev.to/vitalyrudenya/local-voice-dictation-for-an-ai-coding-app-why-the-answer-depends-on-your-hardware-3d4b
  - Hardware-driven architecture choices for local dictation in a developer tool.

## 7. Electron & OS integration for push-to-talk

- **Electron — Process Model** — https://www.electronjs.org/docs/latest/tutorial/process-model
  - Main vs renderer vs utility processes; where audio, transcription, and UI should live.
- **Electron — Inter-Process Communication** — https://www.electronjs.org/docs/latest/tutorial/ipc
  - `invoke/handle` vs `send/on`, contextBridge patterns, and payload boundaries.
- **Electron — Security** — https://www.electronjs.org/docs/latest/tutorial/security
  - Context isolation, sandboxing, permission handling, and IPC validation checklist.
- **Electron — Performance** — https://www.electronjs.org/docs/latest/tutorial/performance
- **Electron — globalShortcut API** — https://www.electronjs.org/docs/latest/api/global-shortcut
  - Note the limitation: global shortcuts have no key-up event. This repo works around it by focusing the island and reading `before-input-event`.
- **Electron — safeStorage API** — https://www.electronjs.org/docs/latest/api/safe-storage
  - OS keychain-backed encryption for API keys.
- **Apple — Quartz Event Services (event taps)** — https://developer.apple.com/documentation/coregraphics/quartz-event-services
  - Native macOS path for reliable global key-down/key-up and synthetic input.
- **Apple — AXUIElement / Accessibility** — https://developer.apple.com/documentation/applicationservices/axuielement
  - Reading focused UI elements and inserting text at the cursor instead of relying on clipboard paste.
- **Windows — SendInput** — https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-sendinput
  - Synthetic keyboard input for paste/type-at-cursor on Windows.

## 8. Evaluation & metrics

- **Word Error Rate (Wikipedia)** — https://en.wikipedia.org/wiki/Word_error_rate
  - Definition, edit-distance computation, and normalization caveats.
- **jiwer** — https://github.com/jitsi/jiwer
  - Python WER/CER/MER toolkit; useful for building a repeatable eval harness on your own recordings.
- **Hugging Face Audio Course — Evaluation metrics** — https://huggingface.co/learn/audio-course/en/chapter5/evaluation
  - Metric walkthroughs for speech tasks.

## 9. Engineering write-ups from dictation apps

- **Show HN: Whispering — Open-source, local-first dictation** — https://github.com/epicenter-so/epicenter/tree/main/apps/whispering
  - Real local-first dictation app architecture to read alongside the HN discussion.
- **Dictata — Local Whisper dictation with LLM cleanup** — https://github.com/AntoineChatry/Dictata
- **Very Fast Dictation** — https://github.com/aviaryan/Very-Fast-Dictation
- **Lightning-SimulWhisper — Real-time ASR for Apple Silicon** — https://github.com/altalt-org/Lightning-SimulWhisper
- **Handy** — https://github.com/cjpais/Handy
- **VoiceInk** — https://github.com/Beingpax/VoiceInk
- **VoiceInk blog** — https://tryvoiceink.com/blog
- **Superwhisper blog** — https://superwhisper.com/blog
- **WhisperWriter** — https://github.com/savbell/whisper-writer
- **Buzz** — https://github.com/chidiwilliams/buzz

## 10. Codebases & reference repos

- **whisper.cpp** — https://github.com/ggml-org/whisper.cpp
  - Engine used here. Read `examples/stream` and `examples/server` next.
- **whisper.cpp streaming example** — https://github.com/ggml-org/whisper.cpp/blob/master/examples/stream/README.md
- **OpenAI Whisper** — https://github.com/openai/whisper
- **faster-whisper** — https://github.com/SYSTRAN/faster-whisper
- **WhisperX** — https://github.com/m-bain/whisperX
- **whisper_streaming** — https://github.com/ufal/whisper_streaming
- **SimulStreaming** — https://github.com/ufal/SimulStreaming
- **Silero VAD** — https://github.com/snakers4/silero-vad
- **Moonshine** — https://github.com/moonshine-ai/moonshine
- **distil-whisper** — https://github.com/huggingface/distil-whisper
- **Ollama** — https://github.com/ollama/ollama
- **llama.cpp** — https://github.com/ggml-org/llama.cpp
- **ydotool (Linux synthetic input)** — https://github.com/ReimuNotMoe/ydotool
