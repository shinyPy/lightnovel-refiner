import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileText,
  Globe,
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type {
  ModelPresetInfo,
  ProviderPreset,
  TranslationEngine,
  TranslationMode,
  TranslationSettings,
} from '@/types';
import { LANGUAGE_OPTIONS } from '@/utils/languages';

interface TranslationSettingsTabProps {
  settings: TranslationSettings | null;
  error: string | null;
  engine: TranslationEngine;
  mode: TranslationMode;
  defaultTargetLanguage: string;
  inheritParaphraseModel: boolean;
  autoExtractGlossary: boolean;
  provider: string;
  model: string;
  baseUrl: string;
  systemPrompt: string;
  temperature: number;
  maxChunkChars: number;
  currentPreset?: ProviderPreset;
  onEngineChange: (engine: TranslationEngine) => void;
  onModeChange: (mode: TranslationMode) => void;
  onDefaultTargetLanguageChange: (lang: string) => void;
  onInheritParaphraseModelChange: (inherit: boolean) => void;
  onAutoExtractGlossaryChange: (enabled: boolean) => void;
  onProviderChange: (provider: string) => void;
  onModelChange: (model: string) => void;
  onBaseUrlChange: (baseUrl: string) => void;
  onSystemPromptChange: (prompt: string) => void;
  onTemperatureChange: (temp: number) => void;
  onMaxChunkCharsChange: (chars: number) => void;
}

const TEMPERATURE_PRESETS = [
  { label: 'Faithful', value: 0.2 },
  { label: 'Balanced', value: 0.4 },
  { label: 'Expressive', value: 0.7 },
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

const ENGINE_OPTIONS: {
  value: TranslationEngine;
  name: string;
  badge: string;
  desc: string;
}[] = [
  {
    value: 'auto',
    name: 'Auto (LLM Preferred)',
    badge: 'Recommended',
    desc: 'Uses your configured AI provider when available, and falls back to the built-in translator.',
  },
  {
    value: 'llm',
    name: 'LLM Only',
    badge: 'Shared keys',
    desc: 'Always translates through your AI provider using keys saved in AI Editor.',
  },
  {
    value: 'embedded',
    name: 'Built-in Translator',
    badge: 'Literal only',
    desc: 'Uses the server embedded lncrawl-translator engines (no LLM tokens used).',
  },
];

const MODE_OPTIONS: {
  value: TranslationMode;
  name: string;
  badge: string;
  desc: string;
}[] = [
  {
    value: 'localize',
    name: '1-Pass Translate & Localize',
    badge: 'Recommended',
    desc: 'Translates directly into polished light-novel prose in a single pass and skips redundant paraphrasing.',
  },
  {
    value: 'literal',
    name: '2-Stage Literal + Paraphrase',
    badge: 'Compare both',
    desc: 'Produces a faithful literal translation first; optionally run AI Paraphrase on top and toggle between both.',
  },
];

export function TranslationSettingsTab({
  settings,
  error,
  engine,
  mode,
  defaultTargetLanguage,
  inheritParaphraseModel,
  autoExtractGlossary,
  provider,
  model,
  baseUrl,
  systemPrompt,
  temperature,
  maxChunkChars,
  currentPreset,
  onEngineChange,
  onModeChange,
  onDefaultTargetLanguageChange,
  onInheritParaphraseModelChange,
  onAutoExtractGlossaryChange,
  onProviderChange,
  onModelChange,
  onBaseUrlChange,
  onSystemPromptChange,
  onTemperatureChange,
  onMaxChunkCharsChange,
}: TranslationSettingsTabProps) {
  const [baseUrlOpen, setBaseUrlOpen] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);

  const showLlmOptions = engine !== 'embedded';
  const effectiveProvider = inheritParaphraseModel
    ? settings?.provider || provider
    : provider;
  const effectiveModel = inheritParaphraseModel
    ? settings?.model || model
    : model;

  const isAgBridge = effectiveProvider === 'ag-local-bridge';
  const isGemini4Model =
    effectiveProvider === 'gemini' &&
    effectiveModel.trim().toLowerCase().startsWith('gemini-4-');

  const modelInfoMap = new Map<string, ModelPresetInfo>(
    (currentPreset?.model_info ?? []).map((item) => [item.id, item]),
  );
  const selectedModelInfo = modelInfoMap.get(model.trim());
  const isCustomAgBridge = provider === 'ag-local-bridge';
  const isCustomOpenClaw = provider === 'openclaw';
  const activeAgFamily = isCustomAgBridge
    ? AG_BRIDGE_FAMILIES.find((fam) =>
        fam.variants.some((v) => v.modelId === model.trim()),
      ) ?? AG_BRIDGE_FAMILIES[0]
    : null;
  const activeAgVariant = activeAgFamily?.variants.find(
    (v) => v.modelId === model.trim(),
  );

  const defaultBaseUrl = currentPreset?.default_base_url || '';
  const isCustomBaseUrl = Boolean(
    baseUrl.trim() && baseUrl.trim() !== defaultBaseUrl,
  );
  const showBaseUrlField = baseUrlOpen || isCustomBaseUrl || !defaultBaseUrl;

  const defaultModePrompt =
    mode === 'localize'
      ? settings?.default_localize_prompt || settings?.default_system_prompt || ''
      : settings?.default_literal_prompt || settings?.default_system_prompt || '';

  const isCustomPrompt = systemPrompt.trim().length > 0;
  const missingPlaceholderRule =
    isCustomPrompt && !systemPrompt.includes('[[TERM_N]]');

  return (
    <div className="ai-settings-sections">
      {error && <ErrorBanner message={error} />}

      {/* Section 1: Engine & Pipeline */}
      <section className="ai-section" aria-labelledby="trans-sec-pipeline">
        <div className="ai-section-header">
          <div className="ai-section-title" id="trans-sec-pipeline">
            <Globe size={15} />
            <span>Engine &amp; Pipeline</span>
          </div>
          <span className="ai-status-badge ai-status-accent">
            {engine === 'embedded'
              ? 'Built-in'
              : mode === 'localize'
                ? '1-Pass Localize'
                : '2-Stage'}
          </span>
        </div>

        <div className="ai-field">
          <span className="ai-label">Translation Engine</span>
          <div className="ai-provider-grid" role="group" aria-label="Translation engine">
            {ENGINE_OPTIONS.map((opt) => {
              const active = engine === opt.value;
              const disabled =
                opt.value === 'embedded' && settings?.embedded_enabled === false;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  className={`ai-provider-card${active ? ' active' : ''}`}
                  onClick={() => onEngineChange(opt.value)}
                >
                  <span className="ai-provider-name">{opt.name}</span>
                  <span className={`ai-provider-status${active ? ' ready' : ' optional'}`}>
                    {active ? <CheckCircle2 size={11} /> : <span className="ai-status-dot" />}
                    {disabled ? 'Disabled' : opt.badge}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="ai-helper">
            {ENGINE_OPTIONS.find((o) => o.value === engine)?.desc}
          </span>
        </div>

        {showLlmOptions && (
          <div className="ai-field">
            <span className="ai-label">Paraphrase Integration Mode</span>
            <div className="ai-two-col" role="group" aria-label="Paraphrase integration mode">
              {MODE_OPTIONS.map((opt) => {
                const active = mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    className={`ai-provider-card${active ? ' active' : ''}`}
                    style={{ textAlign: 'left', gap: 6 }}
                    onClick={() => onModeChange(opt.value)}
                  >
                    <div className="ai-label-row" style={{ width: '100%' }}>
                      <span className="ai-provider-name">{opt.name}</span>
                      <span className={`ai-provider-status${active ? ' ready' : ' optional'}`}>
                        {active ? <Sparkles size={11} /> : <span className="ai-status-dot" />}
                        {opt.badge}
                      </span>
                    </div>
                    <span className="ai-helper" style={{ margin: 0 }}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="ai-two-col">
          <div className="ai-field">
            <label className="ai-label" htmlFor="trans-default-lang">
              Default Target Language
            </label>
            <select
              id="trans-default-lang"
              className="input"
              value={defaultTargetLanguage}
              onChange={(e) => onDefaultTargetLanguageChange(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} ({opt.code})
                </option>
              ))}
            </select>
            <span className="ai-helper">
              Used for 1-click toggling from Original in the reader header.
            </span>
          </div>

          {showLlmOptions && (
            <div className="ai-field" style={{ justifyContent: 'center' }}>
              <span className="ai-label">Glossary Auto-Builder</span>
              <label className="ai-toggle-inline" style={{ marginTop: 4 }}>
                <input
                  type="checkbox"
                  checked={autoExtractGlossary}
                  onChange={(e) => onAutoExtractGlossaryChange(e.target.checked)}
                />
                <span>Auto-extract new names &amp; terms per chapter</span>
              </label>
              <span className="ai-helper">
                Adds newly discovered proper nouns into the novel glossary without overwriting your manual edits.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: LLM Provider & Model */}
      {showLlmOptions && (
        <section className="ai-section" aria-labelledby="trans-sec-provider">
          <div className="ai-section-header">
            <div className="ai-section-title" id="trans-sec-provider">
              <Cpu size={15} />
              <span>LLM Provider &amp; Model</span>
            </div>
            <span className="ai-status-badge ai-status-neutral">
              {inheritParaphraseModel ? 'Inherited from AI Editor' : currentPreset?.protocol || provider}
            </span>
          </div>

          <div className="ai-field">
            <label className="ai-toggle-inline">
              <input
                type="checkbox"
                checked={inheritParaphraseModel}
                onChange={(e) => onInheritParaphraseModelChange(e.target.checked)}
              />
              <span>
                Use same provider &amp; model as AI Editor
                {settings ? ` (${settings.provider} / ${settings.model})` : ''}
              </span>
            </label>
            <span className="ai-helper">
              API keys are always shared with the AI Editor tab. Uncheck to choose a dedicated translation model.
            </span>
          </div>

          {!inheritParaphraseModel && settings && (
            <>
              <div className="ai-field">
                <span className="ai-label">Dedicated Provider</span>
                <div className="ai-provider-grid" role="group" aria-label="Translation LLM Provider">
                  {settings.presets.map((p) => {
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
                  <label className="ai-label" htmlFor="trans-model-input">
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
                  id="trans-model-input"
                  className="input"
                  value={model}
                  onChange={(e) => onModelChange(e.target.value)}
                  placeholder={currentPreset?.default_model || 'Enter model name'}
                />

                {isCustomAgBridge ? (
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
                  </div>
                ) : (
                  currentPreset &&
                  currentPreset.models.length > 0 && (
                    <div className="ai-chip-row" role="group" aria-label="Model presets">
                      {currentPreset.models.map((m) => {
                        const isSelected = model === m;
                        const isDefault = m === currentPreset.default_model;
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

                {isCustomOpenClaw && (
                  <span className="ai-helper">
                    Routes via your running local OpenClaw Gateway (<code>127.0.0.1:18789</code>){' '}
                    using <code>x-openclaw-model</code> and isolated incognito sessions.
                  </span>
                )}

                {provider === 'gemini' && selectedModelInfo?.tier === 'paid' && (
                  <div className="ai-warning-inline" role="alert">
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>
                      <strong>{selectedModelInfo.id}</strong> requires a paid Gemini API billing tier.
                    </span>
                  </div>
                )}
              </div>

              <div className="ai-field">
                <button
                  type="button"
                  className="ai-collapse-toggle"
                  aria-expanded={showBaseUrlField}
                  onClick={() => setBaseUrlOpen((v) => !v)}
                >
                  {showBaseUrlField ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Custom Base URL</span>
                  {isCustomBaseUrl && (
                    <span className="ai-status-badge ai-status-accent">Custom</span>
                  )}
                </button>
                {showBaseUrlField && (
                  <div className="ai-collapse-body">
                    <div className="ai-label-row">
                      <label className="ai-label" htmlFor="trans-baseurl-input">
                        Endpoint Base URL
                      </label>
                      {isCustomBaseUrl && defaultBaseUrl && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm ai-inline-btn"
                          onClick={() => onBaseUrlChange(defaultBaseUrl)}
                        >
                          Reset to default
                        </button>
                      )}
                    </div>
                    <input
                      id="trans-baseurl-input"
                      className="input"
                      type="url"
                      value={baseUrl}
                      onChange={(e) => onBaseUrlChange(e.target.value)}
                      placeholder={defaultBaseUrl || 'https://api.example.com/v1'}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {/* Section 3: Sampling & Chunking */}
      {showLlmOptions && (
        <section className="ai-section" aria-labelledby="trans-sec-tuning">
          <div className="ai-section-header">
            <div className="ai-section-title" id="trans-sec-tuning">
              <SlidersHorizontal size={15} />
              <span>Sampling &amp; Chunking</span>
            </div>
          </div>

          <div className="ai-two-col">
            <div className="ai-field" style={isAgBridge ? { opacity: 0.6 } : undefined}>
              <div className="ai-label-row">
                <label className="ai-label" htmlFor="trans-temp-range">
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
                id="trans-temp-range"
                className="ai-range"
                type="range"
                disabled={isAgBridge}
                min={0}
                max={1.2}
                step={0.05}
                value={temperature}
                onChange={(e) => onTemperatureChange(Number(e.target.value))}
              />
              <div className="ai-range-scale">
                <span>Literal (0.0)</span>
                <span>Balanced</span>
                <span>Expressive (1.2)</span>
              </div>
              {isAgBridge && (
                <span className="ai-helper">
                  AG Local Bridge ignores temperature; adjust creativity and reasoning via Thinking
                  Effort (Low / Medium / High).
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
                <label className="ai-label" htmlFor="trans-chunk-input">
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
                id="trans-chunk-input"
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
                    AG Local Bridge adds base input tokens per chunk. Larger chunks reduce repeated
                    prompt overhead.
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
      )}

      {/* Section 4: Translation System Prompt */}
      {showLlmOptions && (
        <section className="ai-section" aria-labelledby="trans-sec-prompt">
          <div className="ai-section-header">
            <div className="ai-section-title" id="trans-sec-prompt">
              <FileText size={15} />
              <span>Translation System Prompt</span>
              {isCustomPrompt ? (
                <span className="ai-status-badge ai-status-accent">Customized</span>
              ) : (
                <span className="ai-status-badge ai-status-neutral">
                  {mode === 'localize' ? 'Default Localize' : 'Default Literal'}
                </span>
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
                disabled={!isCustomPrompt}
                onClick={() => onSystemPromptChange('')}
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
                Your prompt doesn&apos;t reference <code>[[TERM_N]]</code>. Keep that rule so locked
                glossary placeholders stay intact.
              </span>
            </div>
          )}

          <textarea
            id="trans-prompt-textarea"
            className="input ai-prompt-textarea"
            rows={promptExpanded ? 14 : 6}
            value={systemPrompt}
            onChange={(e) => onSystemPromptChange(e.target.value)}
            placeholder={defaultModePrompt}
          />

          <div className="ai-prompt-meta">
            <span className="ai-helper">
              Leave blank to use the built-in {mode === 'localize' ? '1-pass localize' : 'literal'}{' '}
              prompt. Use <code>{'{target_language}'}</code> for the active language.
            </span>
            <span className="ai-char-count">
              {(systemPrompt || defaultModePrompt).length.toLocaleString()} chars
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
