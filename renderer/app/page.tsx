"use client";

import { useCallback, useEffect } from "react";

import { AudioBars } from "@/components/audio-bars-demo";
import {
  DynamicIsland,
  DynamicIslandProvider,
  DynamicContainer,
  useDynamicIslandSize,
  type SizePresets,
} from "@/components/ui/dynamic-island";
import { useDictation, type DictationState } from "@/hooks/use-dictation";
import { useAiSettings } from "@/hooks/use-ai-settings";
import { SettingsPanel } from "@/components/settings-panel";

function IslandContent({
  state,
  message,
  mediaStream,
  onMouseDown,
}: {
  state: DictationState;
  message: string;
  mediaStream: MediaStream | null;
  onMouseDown: (e: React.MouseEvent) => void;
}) {
  if (state === "idle" && !message) return null;

  return (
    <DynamicContainer className="flex h-full w-full flex-col bg-background px-2 py-2 backdrop-blur-md">
      <div
        className="flex h-full min-w-0 flex-1 cursor-grab items-center justify-center active:cursor-grabbing"
        onMouseDown={onMouseDown}
      >
        {state === "listening" && <AudioBars active mediaStream={mediaStream} />}
        {state === "transcribing" && <AudioBars active state="thinking" />}
        {state === "polishing" && <AudioBars active state="thinking" />}
        {state === "done" && (
          <span className="shrink-0 px-1 text-[11px] font-medium text-muted-foreground">
            Copied to clipboard
          </span>
        )}
        {message ? (
          <span className="line-clamp-2 px-1 text-center text-[11px] leading-snug text-destructive">
            {message}
          </span>
        ) : null}
      </div>
    </DynamicContainer>
  );
}

function Island() {
  const { setSize } = useDynamicIslandSize();
  const { state, message, mediaStream } = useDictation({ pushToTalk: true });
  const settings = useAiSettings();

  const settingsOpen = settings.phase !== "closed";

  const startDrag = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const move = () => window.electronAPI?.window.moveDrag();
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.electronAPI?.window.endDrag();
    };
    window.electronAPI?.window.startDrag();
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  }, []);

  // Toggle click-through on Windows based on whether the cursor is over the
  // island (macOS passes through transparent areas natively).
  useEffect(() => {
    if (window.electronAPI?.platform === "darwin") return;
    let ignoring = true;
    const onMouseMove = (e: MouseEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const overIsland = !!el?.closest("#audio-bars-island");
      const next = !overIsland;
      if (next !== ignoring) {
        ignoring = next;
        window.electronAPI?.window.setIgnoreMouseEvents(next);
      }
    };
    window.addEventListener("mousemove", onMouseMove);
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  // Keep the native window sized to the island so there's no oversized
  // transparent area to block clicks/scroll on the screen behind.
  useEffect(() => {
    const el = document.getElementById("audio-bars-island");
    if (!el) return;
    let lastW = -1;
    let lastH = -1;
    const report = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      window.electronAPI?.window.setIslandSize(w, h);
    };
    const observer = new ResizeObserver(report);
    observer.observe(el);
    report();
    return () => observer.disconnect();
  }, []);

  // Ready handshake on mount, then keep the window hidden when idle.
  useEffect(() => {
    window.electronAPI?.ready();
  }, []);

  // Alt+M opens the AI settings panel (provider / key / model).
  useEffect(() => {
    const off = window.electronAPI?.onOpenSettings(() => {
      settings.load();
    });
    return () => off?.();
  }, [settings.load]);

  useEffect(() => {
    if (settingsOpen) {
      setSize("settings" as SizePresets);
    } else if (state === "idle") {
      setSize("empty" as SizePresets);
    } else if (state === "error") {
      // The tiny panel can't fit a readable failure message.
      setSize("panelError" as SizePresets);
    } else {
      setSize("panel" as SizePresets);
    }
  }, [setSize, state, settingsOpen]);

  return (
    <DynamicIsland id="audio-bars-island" data-state={state}>
      {settingsOpen ? (
        <SettingsPanel
          phase={settings.phase}
          config={settings.config}
          providers={settings.providers}
          models={settings.models}
          liveModels={settings.liveModels}
          modelsLoading={settings.modelsLoading}
          modelsNotice={settings.modelsNotice}
          message={settings.message}
          keyDraft={settings.keyDraft}
          onKeyDraftChange={settings.setKeyDraft}
          onClose={settings.close}
          onSelectProvider={settings.selectProvider}
          onSelectModel={settings.selectModel}
          onSaveKey={settings.saveKey}
          onClearKey={settings.clearKey}
        />
      ) : (
        <IslandContent
          state={state}
          message={message}
          mediaStream={mediaStream}
          onMouseDown={startDrag}
        />
      )}
    </DynamicIsland>
  );
}

export default function Home() {
  return (
    <DynamicIslandProvider initialSize="empty">
      <main className="flex h-screen w-screen select-none items-center justify-center bg-transparent">
        <div>
          <Island />
        </div>
      </main>
    </DynamicIslandProvider>
  );
}
