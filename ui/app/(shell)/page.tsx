"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"

const STEPS = [
  "1. Allow microphone",
  "2. Pick your hotkey",
  "3. Download voice model",
]

export default function WelcomePage() {
  const router = useRouter()
  const [micState, setMicState] = useState<"idle" | "granted" | "denied">("idle")
  const [hotkey, setHotkey] = useState<string | null>(null)
  const [modelReady, setModelReady] = useState(false)

  async function handleStep(step: number) {
    if (step === 0) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((track) => track.stop())
        setMicState("granted")
      } catch {
        setMicState("denied")
      }
    } else if (step === 1) {
      setHotkey("Alt + D")
    } else {
      setModelReady(true)
    }
  }

  return (
    <section className="flex flex-col">
      <h1 className="mb-4 text-[34px] leading-[1.2] font-extrabold max-sm:text-[28px]">
        Hi! Let&apos;s get you talking
      </h1>

      <div className="flex flex-col gap-5">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => void handleStep(index)}
            className="card-chunky flex min-h-[62px] w-full items-center justify-between gap-4 bg-card px-6 py-4 text-left text-[17px] leading-snug font-medium text-card-foreground transition-colors hover:border-ring"
          >
            <span>{label}</span>
            <span className="text-[15px] text-muted-foreground">
              {index === 0 && micState === "granted" ? "Allowed" : null}
              {index === 0 && micState === "denied" ? "Blocked" : null}
              {index === 1 ? hotkey : null}
              {index === 2 && modelReady ? "Ready" : null}
            </span>
          </button>
        ))}

        <div>
          <Button className="btn-chunky mt-0.5" onClick={() => router.push("/speak")}>
            LET&apos;S GO
          </Button>
        </div>
      </div>
    </section>
  )
}
