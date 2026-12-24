import { execFile } from "node:child_process"
import { systemPreferences } from "electron"

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(command, args, { timeout: 5000 }, (error) => {
      if (error) reject(error)
      else resolve()
    })
  })
}

export function accessibilityTrusted(): boolean {
  if (process.platform !== "darwin") return true
  return systemPreferences.isTrustedAccessibilityClient(false)
}

export function requestAccessibility(): void {
  if (process.platform === "darwin") {
    systemPreferences.isTrustedAccessibilityClient(true)
  }
}

/**
 * Paste the clipboard into the currently focused app. The overlay window is
 * non-focusable, so focus stays in the app the user was typing in.
 */
export async function pasteAtCursor(): Promise<void> {
  if (process.platform === "darwin") {
    if (!systemPreferences.isTrustedAccessibilityClient(false)) {
      systemPreferences.isTrustedAccessibilityClient(true)
      throw new Error(
        "Accessibility permission is required to paste. Enable Post-Trained Local STT in System Settings → Privacy & Security → Accessibility."
      )
    }
    try {
      await run("osascript", [
        "-e",
        'tell application "System Events" to keystroke "v" using command down',
      ])
    } catch {
      throw new Error(
        "Could not paste. Allow Accessibility (and System Events automation) in System Settings → Privacy & Security."
      )
    }
    return
  }

  if (process.platform === "win32") {
    try {
      await run("powershell", [
        "-NoProfile",
        "-Command",
        "(New-Object -ComObject WScript.Shell).SendKeys('^v')",
      ])
    } catch {
      throw new Error("Could not paste automatically. Press Ctrl+V to paste the transcript.")
    }
    return
  }

  try {
    await run("xdotool", ["key", "--clearmodifiers", "ctrl+v"])
  } catch {
    throw new Error("Could not paste automatically. Install xdotool or press Ctrl+V to paste.")
  }
}
