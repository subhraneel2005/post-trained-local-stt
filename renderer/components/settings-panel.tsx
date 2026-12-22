"use client";

import { useMemo } from "react";
import { CheckIcon, ChevronDownIcon, CircleAlert, CircleCheck, ExternalLink, KeyRound, X } from "lucide-react";

import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
  type ListData,
} from "@ui-sdk/react/select";
import { isFastModel, type AiConfig, type ModelInfo, type ProviderInfo, type SettingsPhase } from "@/hooks/use-ai-settings";

function ModelOption({ model }: { model: ModelInfo }) {
  return (
    <SelectItem
      value={model.id}
      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs data-[highlighted]:bg-accent"
    >
      <span className="min-w-0 flex-1 truncate">{model.label}</span>
      {isFastModel(model.id) ? (
        <span className="shrink-0 rounded-full border border-border px-1 py-0.5 font-mono text-[8px] tracking-wide text-muted-foreground uppercase">
          Fast
        </span>
      ) : null}
      <SelectItemIndicator>
        <CheckIcon aria-hidden="true" className="size-3" />
      </SelectItemIndicator>
    </SelectItem>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-[10px] tracking-wider text-muted-foreground uppercase">
        {label}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function SettingsPanel({
  phase,
  config,
  providers,
  models,
  liveModels,
  modelsLoading,
  modelsNotice,
  message,
  keyDraft,
  onKeyDraftChange,
  onClose,
  onSelectProvider,
  onSelectModel,
  onSaveKey,
  onClearKey,
}: {
  phase: SettingsPhase;
  config: AiConfig;
  providers: Record<string, ProviderInfo>;
  models: Record<string, ModelInfo[]>;
  liveModels: ModelInfo[];
  modelsLoading: boolean;
  modelsNotice: string;
  message: string;
  keyDraft: string;
  onKeyDraftChange: (value: string) => void;
  onClose: () => void;
  onSelectProvider: (provider: string) => void;
  onSelectModel: (model: string) => void;
  onSaveKey: () => void;
  onClearKey: () => void;
}) {
  const busy = phase === "loading" || phase === "saving";

  const providerOptions = useMemo(
    () => Object.values(providers).sort((a, b) => a.label.localeCompare(b.label)),
    [providers]
  );
  const providerItems = useMemo<ListData>(
    () => providerOptions.map((provider) => ({ value: provider.id, label: provider.label })),
    [providerOptions]
  );

  // Live ids from the provider when available, otherwise the offline seed.
  // Grouped so the cheap/fast models (best for dictation polish) are first.
  const { fastModels, otherModels } = useMemo(() => {
    const source = liveModels.length > 0 ? liveModels : (config.provider ? models[config.provider] ?? [] : []);
    const fast: ModelInfo[] = [];
    const other: ModelInfo[] = [];
    for (const model of source) {
      if (isFastModel(model.id)) fast.push(model);
      else other.push(model);
    }
    return { fastModels: fast, otherModels: other };
  }, [liveModels, models, config.provider]);

  const modelItems: ListData = useMemo(
    () => [
      ...(fastModels.length > 0
        ? [
            {
              type: "group" as const,
              label: "Fast & small",
              items: fastModels.map((model) => ({
                value: model.id,
                label: model.label,
              })),
            },
          ]
        : []),
      ...(otherModels.length > 0
        ? [
            {
              type: "group" as const,
              label: "All models",
              items: otherModels.map((model) => ({
                value: model.id,
                label: model.label,
              })),
            },
          ]
        : []),
    ],
    [fastModels, otherModels]
  );

  const activeProvider = config.provider ? providers[config.provider] : undefined;

  return (
    <div className="flex h-full w-full flex-col bg-background backdrop-blur-md">
      <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-2.5 pb-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-primary">
          {busy ? <Spinner className="size-3" /> : null}
          {phase === "error" ? <CircleAlert className="size-3 text-destructive" /> : null}
          <span className="truncate">AI settings</span>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          className="app-region-no-drag shrink-0"
          aria-label="Close settings"
        >
          <X className="size-3.5" />
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 pb-2">
        {phase === "error" && message ? (
          <Alert variant="destructive" className="border-0 bg-transparent px-0 py-0">
            <CircleAlert className="size-4" />
            <AlertTitle className="text-xs font-normal leading-snug text-balance">
              {message}
            </AlertTitle>
          </Alert>
        ) : null}

        {phase === "loading" ? null : (
          <>
            <Row label="Provider">
              <Select
                items={providerItems}
                value={config.provider ?? undefined}
                onValueChange={(value) => {
                  if (value) onSelectProvider(value);
                }}
                disabled={busy}
              >
                <SelectTrigger
                  aria-label="Provider"
                  className="flex h-7 w-full items-center justify-between gap-1.5 rounded-md border border-input bg-background/70 px-2 text-left text-xs"
                >
                  <SelectValue placeholder="Choose a provider" />
                  <ChevronDownIcon
                    aria-hidden="true"
                    className="size-3 shrink-0 text-muted-foreground"
                  />
                </SelectTrigger>
                <SelectContent className="z-50 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-[var(--ui-shadow)]">
                  {providerOptions.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs data-[highlighted]:bg-accent">
                      <span className="min-w-0 flex-1 truncate">{provider.label}</span>
                      <SelectItemIndicator>
                        <CheckIcon aria-hidden="true" className="size-3" />
                      </SelectItemIndicator>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>

            {config.provider && !config.encryptionAvailable ? (
              <Alert variant="destructive" className="border-0 bg-transparent px-0 py-0">
                <KeyRound className="size-4" />
                <AlertTitle className="text-xs font-normal leading-snug text-balance">
                  OS key encryption is unavailable, so the API key cannot be stored.
                </AlertTitle>
              </Alert>
            ) : null}

            <Row label="API key">
              <div className="flex items-center gap-1.5">
                <Input
                  type="password"
                  name="api-key"
                  aria-label="API key"
                  data-agent-secret=""
                  value={keyDraft}
                  onChange={(e) => onKeyDraftChange(e.target.value)}
                  placeholder={
                    config.hasKey ? "•••••••• (saved)" : activeProvider?.keyPlaceholder ?? "API key"
                  }
                  autoComplete="off"
                  spellCheck={false}
                  disabled={!config.provider || busy || !config.encryptionAvailable}
                  className="h-7! text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onSaveKey}
                  disabled={
                    !config.provider ||
                    !keyDraft.trim() ||
                    busy ||
                    !config.encryptionAvailable
                  }
                  className="h-7 shrink-0 text-[10px]"
                >
                  Save
                </Button>
                {config.hasKey ? (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={onClearKey}
                    disabled={busy}
                    aria-label="Remove saved API key"
                    title="Remove saved API key"
                    className="shrink-0"
                  >
                    <X className="size-3.5" />
                  </Button>
                ) : null}
              </div>
            </Row>

            <Row label="Model">
              <Select
                items={modelItems}
                value={config.model ?? undefined}
                onValueChange={(value) => {
                  if (value) onSelectModel(value);
                }}
                disabled={!config.provider || busy}
              >
                <SelectTrigger
                  aria-label="Model"
                  className="flex h-7 w-full items-center justify-between gap-1.5 rounded-md border border-input bg-background/70 px-2 text-left text-xs"
                >
                  <SelectValue placeholder="Choose a model" />
                  <ChevronDownIcon
                    aria-hidden="true"
                    className="size-3 shrink-0 text-muted-foreground"
                  />
                </SelectTrigger>
                <SelectContent className="z-50 max-h-72 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-[var(--ui-shadow)]">
                  {modelsLoading ? (
                    <div className="flex items-center gap-1.5 px-2 py-1.5 text-xs text-muted-foreground">
                      <Spinner className="size-3" />
                      Loading models…
                    </div>
                  ) : null}
                  {fastModels.length > 0 ? (
                    <SelectGroup>
                      <SelectGroupLabel className="px-2 py-1 text-[10px] tracking-wider text-muted-foreground uppercase">
                        Fast &amp; small
                      </SelectGroupLabel>
                      {fastModels.map((model) => (
                        <ModelOption key={model.id} model={model} />
                      ))}
                    </SelectGroup>
                  ) : null}
                  {otherModels.length > 0 ? (
                    <SelectGroup>
                      <SelectGroupLabel className="px-2 py-1 text-[10px] tracking-wider text-muted-foreground uppercase">
                        All models
                      </SelectGroupLabel>
                      {otherModels.map((model) => (
                        <ModelOption key={model.id} model={model} />
                      ))}
                    </SelectGroup>
                  ) : null}
                  {!modelsLoading && fastModels.length === 0 && otherModels.length === 0 ? (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">
                      No models available. Save an API key to load the live list.
                    </div>
                  ) : null}
                </SelectContent>
              </Select>
            </Row>

            {modelsNotice ? (
              <p className="text-[10px] text-muted-foreground">{modelsNotice}</p>
            ) : null}

            {activeProvider ? (
              <a
                href={activeProvider.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
              >
                Get a {activeProvider.label} API key
                <ExternalLink className="size-2.5" />
              </a>
            ) : null}
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-border/60 px-3 py-1.5">
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          {config.provider && config.model && config.hasKey ? (
            <>
              <CircleCheck className="size-3 text-green-600" />
              Ready
            </>
          ) : (
            "Set a provider, key, and model"
          )}
        </span>
        <Separator orientation="vertical" className="h-3! data-vertical:m-0!" />
        <span className="text-[10px] text-muted-foreground">Stored encrypted on this Mac</span>
      </div>
    </div>
  );
}
