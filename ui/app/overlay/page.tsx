"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { blobToMono16kWav } from "@/lib/wav"

const RESTING_HEIGHTS = [12, 22, 36, 18, 30, 40, 24, 14]
const MIN_HEIGHT = 8
const MAX_HEIGHT = 44

function clampHeight(value: number) {
  return Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, value))
}

type Phase = "idle" | "starting" | "recording" | "stopping"

export default function OverlayPage() {
  const [heights, setHeights] = useState<number[]>(RESTING_HEIGHTS)
  const [message, setMessage] = useState("")

  const phaseRef = useRef<Phase>("idle")
  const sessionRef = useRef(0)
  const cancelledRef = useRef(false)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const timeDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null)
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null)

  // The overlay window is transparent; the root layout paints the page
  // background, so clear it while this route is mounted.
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const prevHtml = html.style.background
    const prevBody = body.style.background
    html.style.background = "transparent"
    body.style.background = "transparent"
    return () => {
      html.style.background = prevHtml
      body.style.background = prevBody
    }
  }, [])

  const release = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    const recorder = recorderRef.current
    recorderRef.current = null
    if (recorder) {
      recorder.onstop = null
      recorder.ondataavailable = null
      if (recorder.state !== "inactive") {
        try {
          recorder.stop()
        } catch {
          // Already stopped.
        }
      }
    }
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    const ctx = ctxRef.current
    ctxRef.current = null
    analyserRef.current = null
    timeDataRef.current = null
    freqDataRef.current = null
    if (ctx && ctx.state !== "closed") void ctx.close()
    chunksRef.current = []
    setHeights(RESTING_HEIGHTS)
  }, [])

  const reportError = useCallback((text: string) => {
    phaseRef.current = "idle"
    cancelledRef.current = true
    setMessage(text)
    window.electronAPI?.overlay.error(text)
  }, [])

  const start = useCallback(async () => {
    release()
    const session = ++sessionRef.current
    cancelledRef.current = false
    setMessage("")
    phaseRef.current = "starting"

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      if (sessionRef.current !== session) return
      reportError("Microphone access denied — allow it in System Settings.")
      return
    }

    if (sessionRef.current !== session || phaseRef.current !== "starting") {
      stream.getTracks().forEach((track) => track.stop())
      return
    }

    phaseRef.current = "recording"
    streamRef.current = stream
    chunksRef.current = []

    const mimeTypes = ["audio/webm;codecs=opus", "audio/webm"]
    let mimeType = ""
    for (const type of mimeTypes) {
      if (window.MediaRecorder.isTypeSupported(type)) {
        mimeType = type
        break
      }
    }

    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    recorderRef.current = recorder

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      if (cancelledRef.current) {
        release()
        return
      }
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || "audio/webm",
      })
      release()
      phaseRef.current = "idle"
      if (blob.size === 0) {
        reportError("Nothing heard — try again.")
        return
      }
      void blobToMono16kWav(blob)
        .then((wav) => {
          window.electronAPI?.dictation.sendAudio(wav, true)
        })
        .catch(() => {
          reportError("Could not process the recording.")
        })
    }
    recorder.start()

    // Live microphone volume -> bar heights.
    try {
      const ctx = new AudioContext()
      ctxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.7
      source.connect(analyser)
      analyserRef.current = analyser
      timeDataRef.current = new Uint8Array(analyser.fftSize)
      freqDataRef.current = new Uint8Array(analyser.frequencyBinCount)
    } catch {
      // Volume animation is best-effort; recording still works without it.
    }

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const tick = () => {
      if (phaseRef.current !== "recording") return
      const analyser = analyserRef.current
      const timeData = timeDataRef.current
      if (analyser && timeData && !reduceMotion) {
        analyser.getByteTimeDomainData(timeData)
        let sum = 0
        for (let i = 0; i < timeData.length; i++) {
          const sample = ((timeData[i] ?? 128) - 128) / 128
          sum += sample * sample
        }
        const rms = Math.sqrt(sum / timeData.length)
        const level = Math.min(1, rms * 7)

        const freqData = freqDataRef.current
        if (freqData) analyser.getByteFrequencyData(freqData)

        const next = RESTING_HEIGHTS.map((_, index) => {
          let band = 0
          if (freqData && freqData.length > 0) {
            const bin = Math.min(
              freqData.length - 1,
              Math.floor(((index + 1) / (RESTING_HEIGHTS.length + 1)) * freqData.length)
            )
            band = (freqData[bin] ?? 0) / 255
          }
          const factor = 0.55 + 0.45 * band
          return clampHeight(MIN_HEIGHT + (MAX_HEIGHT - MIN_HEIGHT) * level * factor)
        })
        setHeights(next)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [release, reportError])

  const stop = useCallback(() => {
    if (phaseRef.current === "starting") {
      sessionRef.current += 1
      phaseRef.current = "idle"
      return
    }
    if (phaseRef.current !== "recording") return
    phaseRef.current = "stopping"
    const recorder = recorderRef.current
    if (!recorder || recorder.state === "inactive") {
      release()
      phaseRef.current = "idle"
      return
    }
    try {
      recorder.stop()
    } catch {
      release()
      phaseRef.current = "idle"
    }
  }, [release])

  const cancel = useCallback(() => {
    cancelledRef.current = true
    sessionRef.current += 1
    phaseRef.current = "idle"
    release()
  }, [release])

  useEffect(() => {
    const api = window.electronAPI?.overlay
    if (!api) return
    const offs = [
      api.onStart(() => {
        void start()
      }),
      api.onStop(stop),
      api.onCancel(cancel),
      api.onMessage((text) => setMessage(text)),
    ]
    return () => offs.forEach((off) => off())
  }, [start, stop, cancel])

  return (
    <main className="flex h-screen w-screen items-center justify-center bg-transparent">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center justify-center overflow-hidden px-4"
        style={{
          width: 220,
          height: 60,
          borderRadius: 30,
          background: "var(--bars-bg)",
          border: "2px solid var(--bars-border)",
        }}
      >
        {message ? (
          <p className="line-clamp-2 text-center text-[11px] leading-tight font-semibold text-primary">
            {message}
          </p>
        ) : (
          <div className="flex items-center justify-center gap-[7px]">
            {heights.map((height, index) => (
              <span
                key={index}
                className="rounded-full bg-primary"
                style={{ width: 8, height }}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
