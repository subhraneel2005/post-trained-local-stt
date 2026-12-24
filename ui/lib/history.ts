export interface HistoryEntry {
  text: string
  at: number
}

const HISTORY_KEY = "post-trained-local-stt.history"

export const SAMPLE_HISTORY: HistoryEntry[] = [
  { text: "Yes! See you at eight.", at: 0 },
  { text: "The first draft is ready. Can you review it by Friday?", at: 0 },
  { text: "Count me in, give me ten minutes.", at: 0 },
]

export function getHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is HistoryEntry =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as HistoryEntry).text === "string"
    )
  } catch {
    return []
  }
}

export function addHistory(text: string): HistoryEntry[] {
  if (typeof window === "undefined") return []
  const trimmed = text.trim()
  if (!trimmed) return getHistory()
  const current = getHistory()
  const next = [{ text: trimmed, at: Date.now() }, ...current].slice(0, 100)
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  } catch {
    // Ignore quota / privacy-mode failures.
  }
  return next
}
