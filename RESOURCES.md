# Resources — the 5 references needed for the main goal

Goal: fine-tune a small local STT model (whisper.cpp/Whisper or Qwen3-ASR) for technical jargon, add a low-latency cleanup pass, benchmark it, ship weights + case study in a weekend. See `GOAL.md`.

1. **Hugging Face — Fine-Tune Whisper** — https://huggingface.co/blog/fine-tune-whisper
   The practical fine-tuning pipeline for Whisper (dataset → `WhisperProcessor` → `Seq2SeqTrainer` → WER eval). Adapt it to your jargon dataset of technical phrases. Output is an HF checkpoint, which can then be converted for whisper.cpp/ggml.

2. **Qwen3-ASR** — https://github.com/QwenLM/Qwen3-ASR
   The Qwen path: 0.6B/1.7B ASR weights, offline + streaming inference, and a dedicated fine-tuning guide in [`finetuning/`](https://github.com/QwenLM/Qwen3-ASR/tree/main/finetuning). Read this if you pick Qwen over whisper.cpp, or want the stronger small-model accuracy baseline.

3. **whisper.cpp** — https://github.com/ggml-org/whisper.cpp
   The local runtime this app already shells out to (`electron/transcribe.ts`). Covers `whisper-cli` flags, 16 kHz mono WAV requirements, model formats, and converting your fine-tuned HF Whisper checkpoint to ggml (`models/convert-h5-to-ggml.py`).

4. **jiwer** — https://github.com/jitsi/jiwer
   WER/CER/MER computation with text normalization — the basis for your benchmark harness. Pair it with a small custom metric for technical jargon term hit-rate, plus latency timings (record → transcript → cleanup → paste).

5. **Ollama — Structured Outputs** — https://docs.ollama.com/capabilities/structured-outputs
   How to run the low-latency local cleanup pass with schema-constrained output (JSON schema, small Qwen/Llama model) so it returns only the corrected transcript, keeps latency low, and falls back to the raw STT text on failure.
