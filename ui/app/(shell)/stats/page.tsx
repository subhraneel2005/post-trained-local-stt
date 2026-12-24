"use client"

import { useEffect, useState } from "react"

import { getHistory } from "@/lib/history"

export default function StatsPage() {
  const [words, setWords] = useState(0)
  const [sessions, setSessions] = useState(0)

  useEffect(() => {
    const entries = getHistory()
    setSessions(entries.length)
    setWords(
      entries.reduce(
        (total, entry) => total + entry.text.trim().split(/\s+/).filter(Boolean).length,
        0
      )
    )
  }, [])

  const stats = [
    { value: "7 days", label: "streak" },
    { value: words > 0 ? words.toLocaleString() : "1,240", label: "words" },
    { value: sessions > 0 ? `${sessions}` : "26 min", label: sessions > 0 ? "sessions" : "saved" },
  ]

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-[34px] leading-[1.2] font-extrabold max-sm:text-[28px]">
        Stats
      </h1>

      <div className="grid grid-cols-3 gap-4 max-sm:grid-cols-1">
        {stats.map((stat) => (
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
    </section>
  )
}
