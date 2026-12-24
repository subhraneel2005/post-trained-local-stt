"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"

import { cn } from "@/lib/utils"

const NAV_ITEMS = [
  { href: "/speak", label: "Speak" },
  { href: "/history", label: "History" },
  { href: "/stats", label: "Stats" },
  { href: "/", label: "Settings" },
]

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  // Tell the Electron main process the renderer is ready, and let Alt+M jump
  // to the onboarding/settings screen.
  useEffect(() => {
    window.electronAPI?.ready()
    const off = window.electronAPI?.onOpenSettings(() => router.push("/"))
    return () => off?.()
  }, [router])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-[16px] font-medium text-foreground max-sm:text-[17px]">
      <aside className="flex w-[280px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-5 pt-[22px] pb-6 max-sm:w-[200px]">
        <Link
          href="/speak"
          className="mb-6 block text-[18px] leading-tight font-extrabold tracking-tight text-foreground"
        >
          Post-Trained Local STT
        </Link>
        <nav className="flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-[42px] items-center rounded-xl px-3 text-[16px] whitespace-nowrap transition-colors",
                  active
                    ? "bg-sidebar-accent font-extrabold text-sidebar-accent-foreground"
                    : "font-medium text-sidebar-foreground hover:bg-sidebar-accent/50"
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto px-12 pt-10 pb-12 max-sm:px-6 max-sm:pt-6">
        {children}
      </main>
    </div>
  )
}
