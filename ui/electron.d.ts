export {}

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
type AiModelsResult =
  | { ok: true; models: ModelInfo[] }
  | { ok: false; error: string; models?: ModelInfo[] }

declare global {
  interface Window {
    electronAPI?: {
      platform: string
      window: {
        startDrag: () => void
        moveDrag: () => void
        endDrag: () => void
        setIgnoreMouseEvents: (ignore: boolean) => void
        setIslandSize: (width: number, height: number) => void
      }
      dictation: {
        sendAudio: (wav: ArrayBuffer, paste?: boolean) => void
        onStatus: (callback: (status: {
          state: "transcribing" | "polishing" | "done" | "error"
          text?: string
          message?: string
        }) => void) => () => void
      }
      overlay: {
        onStart: (callback: () => void) => () => void
        onStop: (callback: () => void) => () => void
        onCancel: (callback: () => void) => () => void
        onMessage: (callback: (message: string) => void) => () => void
        error: (message: string) => void
      }
      ai: {
        getConfig: () => Promise<AiConfigResult>
        getCatalog: () => Promise<AiCatalogResult>
        listModels: (provider: string) => Promise<AiModelsResult>
        setProvider: (provider: string) => Promise<AiConfigResult>
        setModel: (model: string) => Promise<AiConfigResult>
        setKey: (provider: string, key: string) => Promise<AiConfigResult>
        clearKey: (provider: string) => Promise<AiConfigResult>
      }
      onGlobalShortcut: (callback: (phase: "down" | "up") => void) => () => void
      onOpenSettings: (callback: () => void) => () => void
      ready: () => void
    }
  }
}
