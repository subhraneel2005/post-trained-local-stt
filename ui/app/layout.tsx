import type { Metadata } from "next"
import { Geist_Mono, Inter, Nunito } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Post-Trained Local STT",
  description: "Hold Alt + D to dictate locally with a fine-tuned STT model and cleanup pass.",
}

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "800"],
  variable: "--font-nunito",
})

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", inter.variable)}
    >
      <body className={cn(nunito.variable, nunito.className)}>
        <ThemeProvider defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
