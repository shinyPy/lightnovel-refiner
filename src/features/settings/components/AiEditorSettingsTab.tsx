import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type {
  ConfiguredKeyInfo,
  ModelPresetInfo,
  ParaphraseSettings,
  ProviderPreset,
} from '@/types';

interface AiEditorSettingsTabProps {
  settings: ParaphraseSettings | null;
  error: string | null;
  provider: string;
  model: string;
  baseUrl: string;
  apiKey: string;
  clearKey: boolean;
  systemPrompt: string;
  temperature: number;
  maxChunkChars: number;
  currentPreset?: ProviderPreset;
  keyInfo?: ConfiguredKeyInfo;
  onProviderChange: (provider: string) => void;
  onModelChange: (model: string) => void;
  onBaseUrlChange: (baseUrl: string) => void;
  onApiKeyChange: (apiKey: string) => void;
  onClearKeyChange: (clear: boolean) => void;
  onSystemPromptChange: (prompt: string) => void;
  onTemperatureChange: (temp: number) => void;
  onMaxChunkCharsChange: (chars: number) => void;
}

const TEMPERATURE_PRESETS = [
  { label: 'Faithful', value: 0.3 },
  { label: 'Balanced', value: 0.7 },
  { label: 'Creative', value: 1.0 },
];

const CHUNK_SIZE_PRESETS = [
  { label: '4k', value: 4000 },
  { label: '6k', value: 6000 },
  { label: '10k', value: 10000 },
  { label: '16k', value: 16000 },
  { label: '24k', value: 24000 },
  { label: '32k', value: 32000 },
];

const AG_BRIDGE_FAMILIES = [
  {
    id: 'hydrogen',
    label: 'Gemini 4 Hydrogen',
    variants: [
      { label: 'Low', modelId: 'antigravity-gemini-4-hydrogen-low' },
      { label: 'Medium', modelId: 'antigravity-gemini-4-hydrogen-medium' },
      { label: 'High', modelId: 'antigravity-gemini-4-hydrogen-high' },
    ],
  },
  {
    id: 'carbon',
    label: 'Gemini 4 Carbon',
    variants: [
      { label: 'Low', modelId: 'antigravity-gemini-4-carbon-low' },
      { label: 'Medium', modelId: 'antigravity-gemini-4-carbon-medium' },
      { label: 'High', modelId: 'antigravity-gemini-4-carbon-high' },
    ],
  },
  {
    id: 'neon',
    label: 'Gemini 4 Neon',
    variants: [
      { label: 'Low', modelId: 'antigravity-gemini-4-neon-low' },
      { label: 'Medium', modelId: 'antigravity-gemini-4-neon-medium' },
      { label: 'High', modelId: 'antigravity-gemini-4-neon-high' },
    ],
  },
  {
    id: 'sonnet-5-5',
    label: 'Claude Sonnet 5.5',
    variants: [
      { label: 'Low', modelId: 'antigravity-claude-sonnet-5-5-low' },
      { label: 'Medium', modelId: 'antigravity-claude-sonnet-5-5-medium' },
      { label: 'High', modelId: 'antigravity-claude-sonnet-5-5-high' },
    ],
  },
  {
    id: 'opus-5-5',
    label: 'Claude Opus 5.5',
    variants: [
      { label: 'Low', modelId: 'antigravity-claude-opus-5-5-low' },
      { label: 'Medium', modelId: 'antigravity-claude-opus-5-5-medium' },
      { label: 'High', modelId: 'antigravity-claude-opus-5-5-high' },
    ],
  },
  {
    id: 'orchestrator',
    label: 'Orchestrator',
    variants: [
      { label: 'Default', modelId: 'antigravity-gemini-pro-orchestrator' },
      { label: 'Neon', modelId: 'antigravity-gemini-pro-orchestrator-neon' },
      { label: 'Argon', modelId: 'antigravity-gemini-pro-orchestrator-argon' },
      { label: 'G1 Pro', modelId: 'antigravity-gemini-pro-orchestrator-g1-pro' },
    ],
  },
] as const;

const HIDE_PAID_MODELS_KEY = 'lncrawl.ai.hidePaidModels';

function readHidePaidModels(): boolean {
  try {
    const raw = window.localStorage.getItem(HIDE_PAID_MODELS_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function AiEditorSettingsTab({
  settings,
  error,
  provider,
  model,
  baseUrl,
  apiKey,
  clearKey,
  systemPrompt,
  temperature,
  maxChunkChars,
  currentPreset,
  keyInfo,
  onProviderChange,
  onModelChange,
  onBaseUrlChange,
  onApiKeyChange,
  onClearKeyChange,
  onSystemPromptChange,
  onTemperatureChange,
  onMaxChunkCharsChange,
}: AiEditorSettingsTabProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [baseUrlOpen, setBaseUrlOpen] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [hidePaidModels, setHidePaidModels] = useState<boolean>(readHidePaidModels);

  useEffect(() => {
    setShowApiKey(false);
  }, [provider]);

  function handleToggleHidePaid(next: boolean) {
    setHidePaidModels(next);
    try {
      window.localStorage.setItem(HIDE_PAID_MODELS_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  }

  const modelInfoMap = new Map<string, ModelPresetInfo>(
    (currentPreset?.model_info ?? []).map((item) => [item.id, item]),
  );
  const hasFreeModels = (currentPreset?.model_info ?? []).some((m) => m.tier === 'free');
  const hasPaidModels = (currentPreset?.model_info ?? []).some((m) => m.tier === 'paid');
  const hasMixedTiers = hasFreeModels && hasPaidModels;

  const visibleModels = (currentPreset?.models ?? []).filter((m) => {
    if (!hasMixedTiers || !hidePaidModels) return true;
    const info = modelInfoMap.get(m);
    if (!info || info.tier !== 'paid') return true;
    return model.trim() === m;
  });

  const selectedModelInfo = modelInfoMap.get(model.trim());
  const isAgBridge = provider === 'ag-local-bridge';
  const isOpenClaw = provider === 'openclaw';
  const activeAgFamily = isAgBridge
    ? AG_BRIDGE_FAMILIES.find((fam) =>
        fam.variants.some((v) => v.modelId === model.trim()),
      ) ?? AG_BRIDGE_FAMILIES[0]
    : null;
  const activeAgVariant = activeAgFamily?.variants.find(
    (v) => v.modelId === model.trim(),
  );
  const isGemini4Model =
    provider === 'gemini' && model.trim().toLowerCase().startsWith('gemini-4-');

  const defaultBaseUrl = currentPreset?.default_base_url || '';
  const isCustomBaseUrl = Boolean(baseUrl.trim() && baseUrl.trim() !== defaultBaseUrl);
  const showBaseUrlField = baseUrlOpen || isCustomBaseUrl || !defaultBaseUrl;

  const isCustomPrompt = Boolean(
    settings && systemPrompt.trim() !== settings.default_system_prompt.trim(),
  );
  const missingPlaceholderRule =
    systemPrompt.trim().length > 0 && !systemPrompt.includes('[[TERM_N]]');

  const keyStatusBadge = (() => {
    if (clearKey) {
      return (
        <span className="ai-status-badge ai-status-danger">Will remove on save</span>
      );
    }
    if (keyInfo?.has_key) {
      const label =
        keyInfo.source === 'saved'
          ? `Saved (${keyInfo.masked})`
          : keyInfo.source === 'local'
            ? 'Local OpenClaw config'
            : 'Server env var';
      return (
        <span className="ai-status-badge ai-status-success">
          <CheckCircle2 size={12} />
          {label}
        </span>
      );
    }
    if (currentPreset && !currentPreset.requires_api_key) {
      return <span className="ai-status-badge ai-status-neutral">Optional</span>;
    }
    return <span className="ai-status-badge ai-status-warning">Key needed</span>;
  })();

  return (
    <div className="ai-settings-sections">
      {error && <ErrorBanner message={error} />}

      {/* Section 1: Provider & Model */}
      <section className="ai-section" aria-labelledby="ai-sec-provider">
        <div className="ai-section-header">
          <div className="ai-section-title" id="ai-sec-provider">
            <Cpu size={15} />
            <span>Provider &amp; Model</span>
          </div>
          {currentPreset && (
            <span className="muted ai-section-meta">{currentPreset.protocol}</span>
          )}
        </div>

        <div className="ai-field">
          <span className="ai-label">LLM Provider</span>
          <div className="ai-provider-grid" role="group" aria-label="LLM Provider">
            {settings?.presets.map((p) => {
              const hasKey = settings.configured_keys[p.id]?.has_key;
              const active = provider === p.id;
              const statusText = hasKey
                ? 'Configured'
                : !p.requires_api_key
                  ? 'No key'
                  : 'Needs key';
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  className={`ai-provider-card${active ? ' active' : ''}`}
                  onClick={() => onProviderChange(p.id)}
                >
                  <span className="ai-provider-name">{p.name}</span>
                  <span
                    className={`ai-provider-status${
                      hasKey ? ' ready' : !p.requires_api_key ? ' optional' : ''
                    }`}
                  >
                    {hasKey ? (
                      <CheckCircle2 size={11} />
                    ) : (
                      <span className="ai-status-dot" />
                    )}
                    {statusText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ai-field">
          <div className="ai-label-row">
            <label className="ai-label" htmlFor="ai-model-input">
              Model
            </label>
            <div className="ai-label-actions">
              {hasMixedTiers && (
                <label className="ai-toggle-inline">
                  <input
                    type="checkbox"
                    checked={hidePaidModels}
                    onChange={(e) => handleToggleHidePaid(e.target.checked)}
                  />
                  <span>Hide paid models</span>
                </label>
              )}
              {currentPreset?.default_model && model !== currentPreset.default_model && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm ai-inline-btn"
                  onClick={() => onModelChange(currentPreset.default_model)}
                >
                  Use default
                </button>
              )}
            </div>
          </div>
          <input
            id="ai-model-input"
            className="input"
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            placeholder={currentPreset?.default_model || 'Enter model name'}
          />
          {isAgBridge ? (
            <div className="ai-subpicker">
              <div className="ai-subpicker-group">
                <span className="ai-subpicker-label">Model Family</span>
                <div className="ai-chip-row" role="group" aria-label="Model family">
                  {AG_BRIDGE_FAMILIES.map((fam) => {
                    const isFamilyActive = activeAgFamily?.id === fam.id;
                    return (
                      <button
                        key={fam.id}
                        type="button"
                        aria-pressed={isFamilyActive}
                        className={`ai-chip${isFamilyActive ? ' active' : ''}`}
                        onClick={() => {
                          const preferredLabel = activeAgVariant?.label ?? 'Medium';
                          const match =
                            fam.variants.find((v) => v.label === preferredLabel) ??
                            fam.variants.find((v) => v.label === 'Medium') ??
                            fam.variants[0];
                          onModelChange(match.modelId);
                        }}
                      >
                        {fam.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              {activeAgFamily && (
                <div className="ai-subpicker-group">
                  <span className="ai-subpicker-label">
                    {activeAgFamily.id === 'orchestrator' ? 'Variant' : 'Thinking Effort'}
                  </span>
                  <div className="ai-chip-row" role="group" aria-label="Model variant">
                    {activeAgFamily.variants.map((v) => {
                      const isSelected = model.trim() === v.modelId;
                      const isDefault = v.modelId === currentPreset?.default_model;
                      return (
                        <button
                          key={v.modelId}
                          type="button"
                          aria-pressed={isSelected}
                          className={`ai-chip${isSelected ? ' active' : ''}`}
                          onClick={() => onModelChange(v.modelId)}
                        >
                          <span>{v.label}</span>
                          {isDefault && <span className="ai-chip-tag">default</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <span className="ai-helper">
                Uses your running local Antigravity bridge (<code>127.0.0.1:11435</code>). Every
                request includes a built-in ~9,100–9,900 input-token agent prompt.
              </span>
            </div>
          ) : (
            visibleModels.length > 0 && (
              <div className="ai-chip-row" role="group" aria-label="Model presets">
                {visibleModels.map((m) => {
                  const isSelected = model === m;
                  const isDefault = m === currentPreset?.default_model;
                  const info = modelInfoMap.get(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={isSelected}
                      className={`ai-chip${isSelected ? ' active' : ''}`}
                      title={info?.description || undefined}
                      onClick={() => onModelChange(m)}
                    >
                      <span>{m}</span>
                      {info?.tier === 'free' && (
                        <span className="ai-chip-tag ai-chip-tag-free">free</span>
                      )}
                      {info?.tier === 'paid' && (
                        <span className="ai-chip-tag ai-chip-tag-paid">paid</span>
                      )}
                      {isDefault && <span className="ai-chip-tag">default</span>}
                    </button>
                  );
                })}
              </div>
            )
          )}
          {isOpenClaw && (
            <span className="ai-helper">
              Routes via your running local OpenClaw Gateway (<code>127.0.0.1:18789</code>) using{' '}
              <code>x-openclaw-model</code> and isolated incognito sessions. Loopback tokens are
              auto-detected from <code>~/.openclaw/openclaw.json</code>.
            </span>
          )}
          {provider === 'gemini' && selectedModelInfo?.tier === 'paid' && (
            <div className="ai-warning-inline" role="alert">
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                <strong>{selectedModelInfo.id}</strong> requires a paid Gemini API billing tier and
                is not available on the Free Tier.
              </span>
            </div>
          )}
          {provider === 'gemini' && selectedModelInfo?.tier === 'free' && (
            <span className="ai-helper">
              {selectedModelInfo.description}.{' '}
              <a
                href="https://aistudio.google.com/rate-limit"
                target="_blank"
                rel="noreferrer"
                className="ai-helper-link"
              >
                View Free Tier limits in AI Studio
              </a>
            </span>
          )}
        </div>
      </section>

      {/* Section 2: Authentication & Endpoint */}
      <section className="ai-section" aria-labelledby="ai-sec-auth">
        <div className="ai-section-header">
          <div className="ai-section-title" id="ai-sec-auth">
            <KeyRound size={15} />
            <span>Authentication &amp; Endpoint</span>
          </div>
          {keyStatusBadge}
        </div>

        <div className="ai-field">
          <label className="ai-label" htmlFor="ai-apikey-input">
            API Key
            {!currentPreset?.requires_api_key && (
              <span className="muted" style={{ fontWeight: 400 }}>
                {' '}
                (Optional)
              </span>
            )}
          </label>
          <div className="ai-key-row">
            <div className="input-with-action">
              <input
                id="ai-apikey-input"
                className="input"
                type={showApiKey ? 'text' : 'password'}
                autoComplete="off"
                value={apiKey}
                onChange={(e) => {
                  onApiKeyChange(e.target.value);
                  if (e.target.value) onClearKeyChange(false);
                }}
                placeholder={
                  keyInfo?.has_key && !clearKey
                    ? 'Leave blank to keep saved key, or paste new key'
                    : `Paste ${currentPreset?.name || provider} API key`
                }
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowApiKey((v) => !v)}
                aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                title={showApiKey ? 'Hide API key' : 'Show API key'}
              >
                {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {keyInfo?.source === 'saved' && !clearKey && (
              <button
                type="button"
                className="btn btn-sm ai-danger-btn"
                onClick={() => {
                  onApiKeyChange('');
                  onClearKeyChange(true);
                }}
                title="Remove saved API key for this provider"
                aria-label="Remove saved API key"
              >
                <Trash2 size={14} />
                <span className="ai-btn-label-sm">Remove</span>
              </button>
            )}
          </div>
          {clearKey && (
            <div className="ai-clear-key-notice">
              <span>
                Saved API key for {currentPreset?.name || provider} will be removed when you save.
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm ai-inline-btn"
                onClick={() => onClearKeyChange(false)}
              >
                <Undo2 size={12} />
                Undo
              </button>
            </div>
          )}
        </div>

        <div className="ai-disclosure">
          <button
            type="button"
            className="ai-disclosure-btn"
            aria-expanded={showBaseUrlField}
            onClick={() => setBaseUrlOpen((v) => !v)}
          >
            {showBaseUrlField ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <span>Custom Base URL</span>
            {isCustomBaseUrl && <span className="ai-status-badge ai-status-accent">Modified</span>}
          </button>

          {showBaseUrlField && (
            <div className="ai-field" style={{ marginTop: 8 }}>
              <div className="ai-label-row">
                <label className="ai-label" htmlFor="ai-baseurl-input">
                  Endpoint URL
                </label>
                {defaultBaseUrl && isCustomBaseUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm ai-inline-btn"
                    onClick={() => onBaseUrlChange(defaultBaseUrl)}
                  >
                    <RotateCcw size={12} />
                    Reset URL
                  </button>
                )}
              </div>
              <input
                id="ai-baseurl-input"
                className="input"
                type="url"
                value={baseUrl}
                onChange={(e) => onBaseUrlChange(e.target.value)}
                placeholder={defaultBaseUrl || 'https://api.example.com/v1'}
              />
              <span className="ai-helper">
                Override only if routing through a proxy or local OpenAI-compatible server.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Editing Style & Chunking */}
      <section className="ai-section" aria-labelledby="ai-sec-tuning">
        <div className="ai-section-header">
          <div className="ai-section-title" id="ai-sec-tuning">
            <SlidersHorizontal size={15} />
            <span>Editing Style &amp; Chunking</span>
          </div>
        </div>

        <div className="ai-two-col">
          <div className="ai-field" style={isAgBridge ? { opacity: 0.6 } : undefined}>
            <div className="ai-label-row">
              <label className="ai-label" htmlFor="ai-temp-range">
                Temperature
              </label>
              <span className="ai-value-pill">
                {isAgBridge ? 'Ignored' : temperature.toFixed(2)}
              </span>
            </div>
            <div className="ai-chip-row" role="group" aria-label="Temperature presets">
              {TEMPERATURE_PRESETS.map((preset) => {
                const isSelected = Math.abs(temperature - preset.value) < 0.01;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isAgBridge}
                    aria-pressed={isSelected}
                    className={`ai-chip${isSelected ? ' active' : ''}`}
                    onClick={() => onTemperatureChange(preset.value)}
                  >
                    {preset.label} ({preset.value.toFixed(1)})
                  </button>
                );
              })}
            </div>
            <input
              id="ai-temp-range"
              className="ai-range"
              type="range"
              disabled={isAgBridge}
              min={0}
              max={1.5}
              step={0.05}
              value={temperature}
              onChange={(e) => onTemperatureChange(Number(e.target.value))}
            />
            <div className="ai-range-scale">
              <span>Literal (0.0)</span>
              <span>Balanced</span>
              <span>Expressive (1.5)</span>
            </div>
            {isAgBridge && (
              <span className="ai-helper">
                AG Local Bridge ignores temperature; adjust creativity and reasoning via Thinking
                Effort (Low / Medium / High) above.
              </span>
            )}
            {isGemini4Model && (
              <span className="ai-helper">
                Gemini 4 manages sampling automatically and ignores custom temperature values.
              </span>
            )}
          </div>

          <div className="ai-field">
            <div className="ai-label-row">
              <label className="ai-label" htmlFor="ai-chunk-input">
                Max Chunk Size
              </label>
              <span className="muted ai-section-meta">chars / pass</span>
            </div>
            <div className="ai-chip-row" role="group" aria-label="Chunk size presets">
              {CHUNK_SIZE_PRESETS.map((preset) => {
                const isSelected = maxChunkChars === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={isSelected}
                    className={`ai-chip${isSelected ? ' active' : ''}`}
                    onClick={() => onMaxChunkCharsChange(preset.value)}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <input
              id="ai-chunk-input"
              className="input"
              type="number"
              inputMode="numeric"
              min={1500}
              max={48000}
              step={500}
              value={maxChunkChars}
              onChange={(e) => onMaxChunkCharsChange(Number(e.target.value) || 6000)}
            />
            {isAgBridge && maxChunkChars < 16000 ? (
              <div className="ai-info-inline">
                <span>
                  AG Local Bridge adds ~9,100–9,900 base input tokens per chunk. Larger chunks
                  reduce repeated prompt overhead.
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm ai-inline-btn"
                  onClick={() => onMaxChunkCharsChange(24000)}
                >
                  Use 24k
                </button>
              </div>
            ) : (
              <span className="ai-helper">
                Smaller chunks process faster; larger chunks preserve more context.
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Section 4: Editorial System Prompt */}
      <section className="ai-section" aria-labelledby="ai-sec-prompt">
        <div className="ai-section-header">
          <div className="ai-section-title" id="ai-sec-prompt">
            <FileText size={15} />
            <span>Editorial System Prompt</span>
            {isCustomPrompt && (
              <span className="ai-status-badge ai-status-accent">Customized</span>
            )}
          </div>
          <div className="ai-section-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm ai-inline-btn"
              onClick={() => setPromptExpanded((v) => !v)}
              aria-label={promptExpanded ? 'Compact prompt editor' : 'Expand prompt editor'}
            >
              {promptExpanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
              <span>{promptExpanded ? 'Compact' : 'Expand'}</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm ai-inline-btn"
              disabled={!settings || !isCustomPrompt}
              onClick={() => {
                if (settings) onSystemPromptChange(settings.default_system_prompt);
              }}
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {missingPlaceholderRule && (
          <div className="ai-warning-inline" role="alert">
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Your prompt doesn&apos;t reference <code>[[TERM_N]]</code>. Keep that rule so
              glossary placeholders stay intact.
            </span>
          </div>
        )}

        <textarea
          id="ai-prompt-textarea"
          className="input ai-prompt-textarea"
          rows={promptExpanded ? 14 : 6}
          value={systemPrompt}
          onChange={(e) => onSystemPromptChange(e.target.value)}
        />

        <div className="ai-prompt-meta">
          <span className="ai-helper">
            Tip: Keep guideline #6 intact so the model preserves <code>[[TERM_N]]</code> glossary
            placeholders.
          </span>
          <span className="ai-char-count">{systemPrompt.length.toLocaleString()} chars</span>
        </div>
      </section>
    </div>
  );
}
