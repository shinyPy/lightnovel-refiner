import { CheckCircle2, KeyRound, RotateCcw, Trash2 } from 'lucide-react';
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
  return (
    <>
      {error && <ErrorBanner message={error} />}

      <div className="stack" style={{ gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 13 }}>LLM Provider</label>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {settings?.presets.map((p) => {
            const hasKey = settings.configured_keys[p.id]?.has_key;
            const active = provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                onClick={() => onProviderChange(p.id)}
              >
                <span>{p.name}</span>
                {hasKey && <CheckCircle2 size={12} />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 13 }}>Model</label>
        <input
          className="input"
          value={model}
          onChange={(e) => onModelChange(e.target.value)}
          placeholder={currentPreset?.default_model || 'Enter model name'}
        />
        {currentPreset && currentPreset.models.length > 0 && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            {currentPreset.models.map((m) => (
              <button
                key={m}
                type="button"
                className="pill"
                style={{
                  cursor: 'pointer',
                  borderColor: model === m ? 'var(--accent)' : undefined,
                  color: model === m ? 'var(--accent)' : undefined,
                }}
                onClick={() => onModelChange(m)}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <div className="row-between">
          <label style={{ fontWeight: 600, fontSize: 13 }}>
            API Key{' '}
            {!currentPreset?.requires_api_key && <span className="muted">(Optional)</span>}
          </label>
          {keyInfo?.has_key && !clearKey && (
            <span className="row muted" style={{ fontSize: 12, gap: 4 }}>
              <KeyRound size={12} />
              {keyInfo.source === 'saved'
                ? `Saved (${keyInfo.masked})`
                : 'Using server env var'}
            </span>
          )}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="input"
            type="password"
            value={apiKey}
            onChange={(e) => {
              onApiKeyChange(e.target.value);
              if (e.target.value) onClearKeyChange(false);
            }}
            placeholder={
              keyInfo?.has_key && !clearKey
                ? 'Leave blank to keep existing key, or paste a new key'
                : `Paste ${currentPreset?.name || provider} API key`
            }
          />
          {keyInfo?.source === 'saved' && !clearKey && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                onApiKeyChange('');
                onClearKeyChange(true);
              }}
              title="Remove saved API key for this provider"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
        {clearKey && (
          <div className="muted" style={{ fontSize: 12, color: 'var(--danger)' }}>
            Saved API key for {currentPreset?.name || provider} will be removed on Save.
          </div>
        )}
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 13 }}>Base URL</label>
        <input
          className="input"
          value={baseUrl}
          onChange={(e) => onBaseUrlChange(e.target.value)}
          placeholder={currentPreset?.default_base_url || 'https://...'}
        />
      </div>

      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <div className="stack" style={{ flex: 1, minWidth: 160, gap: 6 }}>
          <label style={{ fontWeight: 600, fontSize: 13 }}>
            Temperature ({temperature.toFixed(2)})
          </label>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={temperature}
            onChange={(e) => onTemperatureChange(Number(e.target.value))}
          />
        </div>
        <div className="stack" style={{ flex: 1, minWidth: 160, gap: 6 }}>
          <label style={{ fontWeight: 600, fontSize: 13 }}>Max Chunk Size (chars)</label>
          <input
            className="input"
            type="number"
            min={1500}
            max={24000}
            step={500}
            value={maxChunkChars}
            onChange={(e) => onMaxChunkCharsChange(Number(e.target.value) || 6000)}
          />
        </div>
      </div>

      <div className="stack" style={{ gap: 6 }}>
        <div className="row-between">
          <label style={{ fontWeight: 600, fontSize: 13 }}>Editorial System Prompt</label>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (settings) onSystemPromptChange(settings.default_system_prompt);
            }}
          >
            <RotateCcw size={12} />
            Reset to Default
          </button>
        </div>
        <textarea
          className="input"
          rows={10}
          style={{ fontFamily: 'inherit', lineHeight: 1.5, resize: 'vertical' }}
          value={systemPrompt}
          onChange={(e) => onSystemPromptChange(e.target.value)}
        />
        <div className="muted" style={{ fontSize: 12 }}>
          Tip: Keep guideline #6 intact so the model preserves <code>[[TERM_N]]</code>{' '}
          glossary placeholders.
        </div>
      </div>
    </>
  );
}
