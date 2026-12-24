"use client"

import { useEffect, useState } from "react"

import { getHistory, SAMPLE_HISTORY, type HistoryEntry } from "@/lib/history"

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([])

  useEffect(() => {
    const stored = getHistory()
    setEntries(stored.length > 0 ? stored : SAMPLE_HISTORY)
  }, [])

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-[34px] leading-[1.2] font-extrabold max-sm:text-[28px]">
        History
      </h1>

      <div className="flex flex-col gap-5">
        {entries.map((entry, index) => (
          <div
            key={`${entry.at}-${index}`}
            className="card-chunky flex min-h-[62px] items-center bg-card px-6 py-4 text-[17px] leading-snug font-medium text-card-foreground"
          >
            {entry.text}
          </div>
        ))}
      </div>
    </section>
  )
}
