import { useState } from 'react';
import { Loader2, RotateCcw, Save, Sparkles, X } from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { ParaphraseSettings } from '@/types';
import { useAiSettings } from '../hooks/useAiSettings';
import type { SettingsTab } from '../settings.types';
import { AiEditorSettingsTab } from './AiEditorSettingsTab';
import { SourceCookieTab } from './SourceCookieTab';

interface AiSettingsModalProps {
  novelId?: string;
  novelTitle?: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
  onSaved?: (settings: ParaphraseSettings) => void;
}

export function AiSettingsModal({
  novelId,
  novelTitle,
  onClose,
  onNotify,
  onSaved,
}: AiSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('ai');
  const state = useAiSettings({ novelId, onClose, onNotify, onSaved });
  const isNovelScoped = Boolean(novelId);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div
          className="stack"
          style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--border)', gap: 12 }}
        >
          <div className="row-between">
            <div className="row" style={{ gap: 8 }}>
              <Sparkles size={18} style={{ color: 'var(--accent)' }} />
              <div>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>
                    {isNovelScoped ? 'Novel AI Editor Settings' : 'Editor & Source Settings'}
                  </span>
                  {isNovelScoped && state.settings && (
                    <span
                      className="pill"
                      style={{
                        fontSize: 11,
                        color: state.settings.has_override ? 'var(--accent)' : undefined,
                      }}
                    >
                      {state.settings.has_override ? 'Custom override' : 'Using global defaults'}
                    </span>
                  )}
                </div>
                <div className="muted">
                  {isNovelScoped
                    ? novelTitle || 'Override LLM provider, model, prompt, or temperature for this novel'
                    : 'Configure global LLM paraphrasing defaults and WTR-Lab login session'}
                </div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          {!isNovelScoped && (
            <SegmentedControl<SettingsTab>
              role="tablist"
              value={activeTab}
              onChange={(nextTab) => {
                setActiveTab(nextTab);
                state.setError(null);
              }}
              options={[
                { value: 'ai', label: 'AI Editor' },
                {
                  value: 'source',
                  label: `WTR-Lab Login${state.cookieStatus?.has_cookie ? ' ✓' : ''}`,
                },
              ]}
            />
          )}
        </div>

        <div className="stack" style={{ padding: 20, overflowY: 'auto', gap: 16 }}>
          {state.loading ? (
            <div className="row muted" style={{ justifyContent: 'center', padding: 36 }}>
              <Loader2 size={16} className="spin" />
              <span>Loading settings...</span>
            </div>
          ) : activeTab === 'source' ? (
            <SourceCookieTab
              error={state.error}
              cookieStatus={state.cookieStatus}
              cookieDraft={state.cookieDraft}
              savingCookie={state.savingCookie}
              onCookieDraftChange={state.setCookieDraft}
              onSaveCookie={state.handleSaveCookie}
            />
          ) : (
            <AiEditorSettingsTab
              settings={state.settings}
              error={state.error}
              provider={state.provider}
              model={state.model}
              baseUrl={state.baseUrl}
              apiKey={state.apiKey}
              clearKey={state.clearKey}
              systemPrompt={state.systemPrompt}
              temperature={state.temperature}
              maxChunkChars={state.maxChunkChars}
              currentPreset={state.currentPreset}
              keyInfo={state.keyInfo}
              onProviderChange={state.handleProviderChange}
              onModelChange={state.setModel}
              onBaseUrlChange={state.setBaseUrl}
              onApiKeyChange={state.setApiKey}
              onClearKeyChange={state.setClearKey}
              onSystemPromptChange={state.setSystemPrompt}
              onTemperatureChange={state.setTemperature}
              onMaxChunkCharsChange={state.setMaxChunkChars}
            />
          )}
        </div>

        {activeTab === 'ai' && (
          <div
            className="row-between"
            style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', gap: 8 }}
          >
            <div className="row" style={{ gap: 8 }}>
              <button className="btn" onClick={onClose}>
                Cancel
              </button>
              {isNovelScoped && state.settings?.has_override && (
                <button
                  className="btn"
                  onClick={() => void state.handleResetToGlobal()}
                  disabled={state.loading || state.saving || state.resetting}
                  title="Remove per-novel override and inherit global AI Editor settings"
                >
                  {state.resetting ? (
                    <Loader2 size={14} className="spin" />
                  ) : (
                    <RotateCcw size={14} />
                  )}
                  Reset to Global
                </button>
              )}
            </div>
            <button
              className="btn btn-primary"
              onClick={() => void state.handleSave()}
              disabled={state.loading || state.saving || state.resetting}
            >
              {state.saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {state.saving
                ? 'Saving...'
                : isNovelScoped
                  ? 'Save for This Novel'
                  : 'Save Settings'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
