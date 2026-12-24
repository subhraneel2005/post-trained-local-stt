# Main Goal — Post-Trained Local STT

> This is the single source of truth for the project. Reference this file in every planning/design decision.

## What I'm building
A **local, small-sized dictation backend** with:
- Local STT using **whisper.cpp (Whisper) or Qwen ASR** (e.g. Qwen3-ASR 0.6B/1.7B).
- **Fine-tuning on my use case**: getting technical jargon (library names, flags, identifiers, APIs, commands) right in the STT output.
- A **post-processing + cleaning pass** that fixes casing, punctuation, and residual jargon errors.
- **Low latency and high accuracy** as the primary non-functional requirements.

## Deliverables
- Working local dictation backend wired into the Electron app (overlay push-to-talk → local STT → cleanup → paste at cursor).
- Fine-tuned model/adaptor weights committed or documented (plus conversion path for whisper.cpp / GGUF where applicable).
- A repeatable **benchmark suite** (WER/CER + jargon-term accuracy + latency) comparing baseline vs fine-tuned vs post-processed.
- A **technical case study** write-up covering architecture, dataset, fine-tuning, latency/accuracy results, and tradeoffs.

## Constraints
- **Timeline: finish in a weekend** — prefer boring, proven tools; no sprawling infra.
- Runs locally on-device; models must stay small enough for fast local inference.
- Keep the existing Post-Trained Local STT desktop UI/theme and Electron overlay flow.

## Non-goals
- Not a general-purpose multi-provider cloud transcription product.
- No streaming/VAD research rabbit hole unless it directly improves latency for short dictation.
