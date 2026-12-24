import { contextBridge, ipcRenderer } from "electron"

interface DictationStatus {
  state: "transcribing" | "polishing" | "done" | "error"
  text?: string
  message?: string
}

interface AiConfig {
  provider: string | null
  model: string | null
  hasKey: boolean
  encryptionAvailable: boolean
}

interface ModelInfo {
  id: string
  label: string
}

interface ProviderInfo {
  id: string
  label: string
  keyPlaceholder: string
  docsUrl: string
}

type AiConfigResult = { ok: true; config: AiConfig } | { ok: false; error: string }
type AiCatalogResult = {
  ok: true
  providers: Record<string, ProviderInfo>
  models: Record<string, ModelInfo[]>
}
type AiModelsResult = { ok: true; models: ModelInfo[] } | { ok: false; error: string; models?: ModelInfo[] }

function subscribe(channel: string, callback: () => void) {
  const handler = () => callback()
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}

const electronAPI = {
  platform: process.platform,
  window: {
    startDrag: () => ipcRenderer.invoke("window:start-drag"),
    moveDrag: () => ipcRenderer.send("window:drag-move"),
    endDrag: () => ipcRenderer.send("window:drag-end"),
    setIgnoreMouseEvents: (ignore: boolean) =>
      ipcRenderer.send("window:set-ignore-mouse-events", ignore),
    setIslandSize: (width: number, height: number) =>
      ipcRenderer.send("window:set-island-size", width, height)
  },
  dictation: {
    sendAudio: (wav: ArrayBuffer, paste = false) => ipcRenderer.send("dictation:audio", wav, paste),
    onStatus: (callback: (status: DictationStatus) => void) => {
      const handler = (_event: unknown, status: DictationStatus) => callback(status)
      ipcRenderer.on("dictation:status", handler)
      return () => ipcRenderer.removeListener("dictation:status", handler)
    }
  },
  overlay: {
    onStart: (callback: () => void) => subscribe("overlay:start", callback),
    onStop: (callback: () => void) => subscribe("overlay:stop", callback),
    onCancel: (callback: () => void) => subscribe("overlay:cancel", callback),
    onMessage: (callback: (message: string) => void) => {
      const handler = (_event: unknown, message: string) => callback(message)
      ipcRenderer.on("overlay:message", handler)
      return () => ipcRenderer.removeListener("overlay:message", handler)
    },
    error: (message: string) => ipcRenderer.send("overlay:error", message),
  },
  onGlobalShortcut: (callback: (phase: "down" | "up") => void) => {
    const onDown = () => callback("down")
    const onUp = () => callback("up")
    ipcRenderer.on("global-shortcut:down", onDown)
    ipcRenderer.on("global-shortcut:up", onUp)
    return () => {
      ipcRenderer.removeListener("global-shortcut:down", onDown)
      ipcRenderer.removeListener("global-shortcut:up", onUp)
    }
  },
  onOpenSettings: (callback: () => void) => {
    const handler = () => callback()
    ipcRenderer.on("settings:open", handler)
    return () => ipcRenderer.removeListener("settings:open", handler)
  },
  ai: {
    getConfig: () => ipcRenderer.invoke("ai:get-config") as Promise<AiConfigResult>,
    getCatalog: () => ipcRenderer.invoke("ai:catalog") as Promise<AiCatalogResult>,
    listModels: (provider: string) =>
      ipcRenderer.invoke("ai:list-models", provider) as Promise<AiModelsResult>,
    setProvider: (provider: string) =>
      ipcRenderer.invoke("ai:set-provider", provider) as Promise<AiConfigResult>,
    setModel: (model: string) =>
      ipcRenderer.invoke("ai:set-model", model) as Promise<AiConfigResult>,
    setKey: (provider: string, key: string) =>
      ipcRenderer.invoke("ai:set-key", provider, key) as Promise<AiConfigResult>,
    clearKey: (provider: string) =>
      ipcRenderer.invoke("ai:clear-key", provider) as Promise<AiConfigResult>,
  },
  ready: () => ipcRenderer.send("renderer:ready"),
}

contextBridge.exposeInMainWorld("electronAPI", electronAPI)

export type ElectronAPI = typeof electronAPI
export type {
  AiCatalogResult,
  AiConfig,
  AiConfigResult,
  DictationStatus,
  ModelInfo,
  ProviderInfo,
}
