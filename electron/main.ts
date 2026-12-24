import { app, BrowserWindow, clipboard, globalShortcut, ipcMain, nativeTheme, screen } from "electron"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { UiohookKey, uIOhook, type UiohookKeyboardEvent } from "uiohook-napi"

import { applyAppIcon, appIconPath } from "./app-icon.js"
import { listProviderModels } from "./ai/catalog.js"
import { clearApiKey, getConfig, setApiKey, setModel, setProvider } from "./ai/config.js"
import { isProviderId, MODEL_CATALOG, PROVIDER_INFO } from "./ai/models.js"
import { polishTranscript } from "./ai/polish.js"
import { closeDb, initDb, migrateDb } from "./db/index.js"
import { accessibilityTrusted, pasteAtCursor, requestAccessibility } from "./paste.js"
import { transcribeWav, whisperReady } from "./transcribe.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const UI_URL = process.env.UI_URL ?? "http://localhost:3000"

let mainWindow: BrowserWindow | null = null
let overlayWindow: BrowserWindow | null = null
let pendingSettingsOpen = false
let dragOffset: { dx: number; dy: number } | null = null

const SETTINGS_KEY = "Alt+M"

const WINDOW_WIDTH = 1280
const WINDOW_HEIGHT = 800
const OVERLAY_WIDTH = 220
const OVERLAY_HEIGHT = 60

type OverlayPhase = "idle" | "recording" | "processing" | "cancelled"
let phase: OverlayPhase = "idle"
let altHeld = false
let dHeld = false
let suppressUntilRelease = false
let overlayErrorTimer: NodeJS.Timeout | null = null
let hookStarted = false

function windowFor(event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent) {
  return BrowserWindow.fromWebContents(event.sender)
}

function createWindow() {
  const icon = appIconPath()
  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    minWidth: 960,
    minHeight: 640,
    ...(icon ? { icon } : {}),

    title: "Post-Trained Local STT",
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#111317" : "#ffffff",
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true
    }
  })

  mainWindow.once("ready-to-show", () => mainWindow?.show())
  mainWindow.loadURL(UI_URL)

  mainWindow.on("closed", () => {
    mainWindow = null
  })
}

function createOverlayWindow() {
  if (overlayWindow && !overlayWindow.isDestroyed()) return overlayWindow

  overlayWindow = new BrowserWindow({
    width: OVERLAY_WIDTH,
    height: OVERLAY_HEIGHT,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true
    }
  })

  overlayWindow.setAlwaysOnTop(true, "floating")
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

  overlayWindow.on("closed", () => {
    overlayWindow = null
  })

  overlayWindow.loadURL(`${UI_URL}/overlay`)
  return overlayWindow
}

function positionOverlay(win: BrowserWindow) {
  const { workArea } = screen.getPrimaryDisplay()
  win.setBounds({
    x: Math.round(workArea.x + (workArea.width - OVERLAY_WIDTH) / 2),
    y: workArea.y + 48,
    width: OVERLAY_WIDTH,
    height: OVERLAY_HEIGHT
  })
}

function sendToOverlay(channel: string, ...args: unknown[]) {
  const win = createOverlayWindow()
  const send = () => {
    if (!win.isDestroyed()) win.webContents.send(channel, ...args)
  }
  if (win.webContents.isLoading()) {
    win.webContents.once("did-finish-load", send)
  } else {
    send()
  }
}

function showOverlayError(message: string) {
  const win = createOverlayWindow()
  positionOverlay(win)
  sendToOverlay("overlay:message", message)
  win.showInactive()
  if (overlayErrorTimer) clearTimeout(overlayErrorTimer)
  overlayErrorTimer = setTimeout(() => {
    overlayErrorTimer = null
    if (phase === "idle") overlayWindow?.hide()
  }, 4500)
}

function notifyError(fullMessage: string, overlayMessage = fullMessage) {
  mainWindow?.webContents.send("dictation:status", {
    state: "error",
    message: fullMessage
  })
  showOverlayError(overlayMessage)
}

function startOverlaySession() {
  if (phase !== "idle" || suppressUntilRelease) return

  if (!accessibilityTrusted()) {
    requestAccessibility()
    suppressUntilRelease = true
    notifyError(
      "Accessibility permission is required. Enable Post-Trained Local STT in System Settings → Privacy & Security → Accessibility.",
      "Allow Accessibility permission"
    )
    return
  }

  phase = "recording"
  if (overlayErrorTimer) {
    clearTimeout(overlayErrorTimer)
    overlayErrorTimer = null
  }
  if (!hookStarted) registerKeyboardHook()
  if (!hookStarted) {
    suppressUntilRelease = true
    notifyError(
      "The global keyboard hook could not start. Grant input monitoring / accessibility permission and relaunch Post-Trained Local STT.",
      "Keyboard hook unavailable"
    )
    return
  }

  const win = createOverlayWindow()
  positionOverlay(win)
  win.showInactive()
  sendToOverlay("overlay:start")
}

function finishOverlaySession() {
  if (phase !== "recording") return
  phase = "processing"
  overlayWindow?.hide()
  sendToOverlay("overlay:stop")
}

function cancelOverlaySession() {
  if (phase !== "recording") return
  phase = "cancelled"
  overlayWindow?.hide()
  sendToOverlay("overlay:cancel")
}

function maybeStartFromKeys() {
  if (altHeld && dHeld) startOverlaySession()
}

function handleKeyRelease() {
  if (phase === "recording") {
    finishOverlaySession()
  }
  if (phase === "cancelled") {
    phase = "idle"
  }
  if (!altHeld && !dHeld) {
    suppressUntilRelease = false
  }
}

function onKeyDown(event: UiohookKeyboardEvent) {
  const key = event.keycode
  if (key === UiohookKey.Alt || key === UiohookKey.AltRight) {
    altHeld = true
    maybeStartFromKeys()
    return
  }
  if (key === UiohookKey.D) {
    // Ignore auto-repeat: D must have been released before a new press counts.
    if (dHeld) return
    dHeld = true
    maybeStartFromKeys()
    return
  }
  if (key === UiohookKey.Escape && phase === "recording") {
    cancelOverlaySession()
  }
}

function onKeyUp(event: UiohookKeyboardEvent) {
  const key = event.keycode
  if (key === UiohookKey.Alt || key === UiohookKey.AltRight) {
    altHeld = false
    handleKeyRelease()
    return
  }
  if (key === UiohookKey.D) {
    dHeld = false
    handleKeyRelease()
  }
}

function registerKeyboardHook() {
  try {
    uIOhook.on("keydown", onKeyDown)
    uIOhook.on("keyup", onKeyUp)
    uIOhook.start()
    hookStarted = true
  } catch (err) {
    console.error("Failed to start global keyboard hook:", err)
  }
}

function registerIpcHandlers() {
  ipcMain.handle("window:start-drag", (event) => {
    if (windowFor(event) !== mainWindow || !mainWindow) return
    const [x = 0, y = 0] = mainWindow.getPosition()
    const cursor = screen.getCursorScreenPoint()
    dragOffset = { dx: cursor.x - x, dy: cursor.y - y }
  })
  ipcMain.on("window:drag-move", () => {
    if (!mainWindow || !dragOffset) return
    const cursor = screen.getCursorScreenPoint()
    mainWindow.setPosition(cursor.x - dragOffset.dx, cursor.y - dragOffset.dy)
  })
  ipcMain.on("window:drag-end", () => {
    dragOffset = null
  })
  ipcMain.on("window:set-ignore-mouse-events", (event, ignore: boolean) => {
    if (windowFor(event) !== mainWindow || !mainWindow) return
    mainWindow.setIgnoreMouseEvents(ignore, { forward: true })
  })
  ipcMain.on("renderer:ready", () => {
    if (pendingSettingsOpen) {
      pendingSettingsOpen = false
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("settings:open")
      }
    }
  })

  ipcMain.on("overlay:error", (_event, message: string) => {
    if (phase === "recording") {
      phase = "idle"
      suppressUntilRelease = true
    }
    overlayWindow?.hide()
    notifyError(message, message)
  })

  ipcMain.handle("ai:get-config", () => getConfig().then((config) => ({ ok: true as const, config })))
  ipcMain.handle("ai:catalog", () => ({
    ok: true as const,
    providers: PROVIDER_INFO,
    models: MODEL_CATALOG,
  }))

  // The setters in `ai/config.ts` return void, so the post-mutation config has
  // to be re-read here.
  const mutateConfig = async (run: () => Promise<void>) => {
    try {
      await run()
      return { ok: true as const, config: await getConfig() }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) }
    }
  }

  ipcMain.handle("ai:set-provider", (_event, provider: string) => {
    if (!isProviderId(provider)) {
      return Promise.resolve({ ok: false as const, error: `Unknown provider: ${provider}` })
    }
    return mutateConfig(() => setProvider(provider))
  })
  ipcMain.handle("ai:set-model", (_event, model: string) => {
    return mutateConfig(() => setModel(model))
  })
  ipcMain.handle("ai:set-key", (_event, provider: string, key: string) => {
    if (!isProviderId(provider)) {
      return Promise.resolve({ ok: false as const, error: `Unknown provider: ${provider}` })
    }
    return mutateConfig(() => setApiKey(provider, key))
  })
  ipcMain.handle("ai:clear-key", (_event, provider: string) => {
    if (!isProviderId(provider)) {
      return Promise.resolve({ ok: false as const, error: `Unknown provider: ${provider}` })
    }
    return mutateConfig(() => clearApiKey(provider))
  })
  ipcMain.handle("ai:list-models", (_event, provider: string) => {
    if (!isProviderId(provider)) {
      return Promise.resolve({ ok: false as const, error: `Unknown provider: ${provider}` })
    }
    return listProviderModels(provider)
  })

  ipcMain.on("dictation:audio", async (event, wav: ArrayBuffer, paste = false) => {
    const reply = event.sender
    if (phase === "processing") phase = "idle"

    const ready = whisperReady()
    if (!ready.ready) {
      const reason = ready.reason ?? "Voice model is not ready. Run 'npm run setup:whisper'."
      reply.send("dictation:status", { state: "error", message: reason })
      notifyError(reason, "Voice model not ready")
      return
    }

    const buffer = Buffer.from(wav)
    reply.send("dictation:status", { state: "transcribing" })

    try {
      const text = await transcribeWav(buffer)
      if (!text) {
        const message = "Nothing heard — try speaking closer or louder."
        reply.send("dictation:status", { state: "error", message })
        notifyError(message, "Nothing heard — try again.")
        return
      }
      reply.send("dictation:status", { state: "polishing" })
      const polished = await polishTranscript(text)
      clipboard.writeText(polished)

      if (paste) {
        // Let the clipboard settle before synthesizing the paste keystroke.
        await new Promise((resolve) => setTimeout(resolve, 60))
        try {
          await pasteAtCursor()
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err)
          reply.send("dictation:status", { state: "error", message })
          notifyError(
            message,
            message.includes("Accessibility")
              ? "Allow Accessibility to paste"
              : "Paste failed — copied to clipboard"
          )
          return
        }
      }

      reply.send("dictation:status", { state: "done", text: polished })
      mainWindow?.webContents.send("dictation:status", { state: "done", text: polished })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      reply.send("dictation:status", { state: "error", message })
      notifyError(message, "Transcription failed")
    }
  })
}

function registerGlobalShortcut() {
  // Registered so the OS consumes the combo: Option+D must not type "∂" into
  // the focused app. The keyboard hook below owns key-up and Escape.
  const okPtt = globalShortcut.register("Alt+D", () => {
    if (phase !== "idle" || suppressUntilRelease) return
    altHeld = true
    dHeld = true
    startOverlaySession()
  })
  if (!okPtt) {
    console.warn("Failed to register global shortcut: Alt+D")
  }

  const okSettings = globalShortcut.register(SETTINGS_KEY, () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      pendingSettingsOpen = true
      createWindow()
      return
    }
    mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.send("settings:open")
  })
  if (!okSettings) {
    console.warn(`Failed to register global shortcut: ${SETTINGS_KEY}`)
  }
}

app.whenReady().then(async () => {
  applyAppIcon()
  initDb()
  await migrateDb()
  registerIpcHandlers()
  createWindow()
  createOverlayWindow()
  registerGlobalShortcut()
  registerKeyboardHook()

  if (!accessibilityTrusted()) {
    requestAccessibility()
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on("will-quit", () => {
  globalShortcut.unregisterAll()
  if (hookStarted) {
    try {
      uIOhook.stop()
    } catch {
      // Ignore shutdown errors.
    }
  }
  closeDb()
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit()
})
