"use client"

import { useEffect } from "react"

import { AudioBars } from "@/components/audio-bars"
import { Button } from "@/components/ui/button"
import { useDictation } from "@/hooks/use-dictation"
import { addHistory } from "@/lib/history"

const STATS = [
  { value: "7 days", label: "streak" },
  { value: "1,240", label: "words" },
  { value: "26 min", label: "saved" },
]

export default function SpeakPage() {
  const { state, text, message, start, stop } = useDictation()

  useEffect(() => {
    if (state === "done" && text) addHistory(text)
  }, [state, text])

  const listening =
    state === "listening" || state === "transcribing" || state === "polishing"

  let hint = "Hold Alt/Option + D. Speech stays on this computer."
  if (state === "listening") hint = "Listening — release to transcribe."
  else if (state === "transcribing") hint = "Transcribing…"
  else if (state === "polishing") hint = "Polishing…"
  else if (state === "done") hint = text ? `Copied: “${text}”` : "Copied to clipboard."
  else if (state === "error") hint = message || "Something went wrong."

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-[34px] leading-[1.2] font-extrabold max-sm:text-[28px]">
        Ready when you are
      </h1>

      <div className="grid grid-cols-3 gap-4 max-sm:grid-cols-1">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="card-chunky flex min-h-[100px] flex-col justify-center bg-card px-6 py-5"
          >
            <span className="text-[28px] leading-9 font-extrabold text-card-foreground">
              {stat.value}
            </span>
            <span className="text-[16px] leading-6 text-muted-foreground">
              {stat.label}
            </span>
          </div>
        ))}
      </div>

      <div className="card-chunky flex h-[160px] items-center justify-center bg-card">
        <AudioBars active={listening} />
      </div>

      <div>
        <Button
          className="btn-chunky"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture?.(event.pointerId)
            start()
          }}
          onPointerUp={() => stop()}
          onPointerCancel={() => stop()}
        >
          SPEAK
        </Button>
      </div>

      <p
        className={
          state === "error"
            ? "text-[16px] text-destructive"
            : "text-[16px] text-muted-foreground"
        }
        aria-live="polite"
      >
        {hint}
      </p>
    </section>
  )
}
