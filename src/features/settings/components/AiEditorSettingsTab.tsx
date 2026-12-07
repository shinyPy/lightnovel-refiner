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
import type { ConfiguredKeyInfo, ParaphraseSettings, ProviderPreset } from '@/types';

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
];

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

  useEffect(() => {
    setShowApiKey(false);
  }, [provider]);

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
      return (
        <span className="ai-status-badge ai-status-success">
          <CheckCircle2 size={12} />
          {keyInfo.source === 'saved' ? `Saved (${keyInfo.masked})` : 'Server env var'}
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
          <input
            id="ai-model-input"
            className="input"
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            placeholder={currentPreset?.default_model || 'Enter model name'}
          />
          {currentPreset && currentPreset.models.length > 0 && (
            <div className="ai-chip-row" role="group" aria-label="Model presets">
              {currentPreset.models.map((m) => {
                const isSelected = model === m;
                const isDefault = m === currentPreset.default_model;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={isSelected}
                    className={`ai-chip${isSelected ? ' active' : ''}`}
                    onClick={() => onModelChange(m)}
                  >
                    <span>{m}</span>
                    {isDefault && <span className="ai-chip-tag">default</span>}
                  </button>
                );
              })}
            </div>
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
          <div className="ai-field">
            <div className="ai-label-row">
              <label className="ai-label" htmlFor="ai-temp-range">
                Temperature
              </label>
              <span className="ai-value-pill">{temperature.toFixed(2)}</span>
            </div>
            <div className="ai-chip-row" role="group" aria-label="Temperature presets">
              {TEMPERATURE_PRESETS.map((preset) => {
                const isSelected = Math.abs(temperature - preset.value) < 0.01;
                return (
                  <button
                    key={preset.label}
                    type="button"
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
              max={24000}
              step={500}
              value={maxChunkChars}
              onChange={(e) => onMaxChunkCharsChange(Number(e.target.value) || 6000)}
            />
            <span className="ai-helper">
              Smaller chunks process faster; larger chunks preserve more context.
            </span>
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
