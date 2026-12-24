"use client"

import { cn } from "@/lib/utils"

// Bar heights taken from the desktop design.
const BAR_HEIGHTS = [23, 43, 71, 35, 59, 79, 47, 27, 55, 31]

export function AudioBars({ active = false }: { active?: boolean }) {
  return (
    <div
      className="flex h-20 items-center justify-center gap-2.5"
      aria-hidden="true"
    >
      {BAR_HEIGHTS.map((height, index) => (
        <span
          key={index}
          className={cn(
            "w-3.5 shrink-0 rounded-full bg-primary",
            active && "audio-bar-active"
          )}
          style={{
            height,
            animationDelay: active ? `${index * 80}ms` : undefined,
          }}
        />
      ))}
    </div>
  )
}
