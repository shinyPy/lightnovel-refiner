import { useEffect, useState } from 'react';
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

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !state.saving && !state.resetting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, state.saving, state.resetting]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal modal-ai-settings"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ai-modal-header">
          <div className="ai-modal-header-top">
            <div className="ai-modal-title-wrap">
              <div className="ai-modal-icon">
                <Sparkles size={17} />
              </div>
              <div className="ai-modal-heading">
                <div className="ai-modal-title-row">
                  <h2 id="ai-settings-title" className="ai-modal-title">
                    {isNovelScoped ? 'Novel AI Editor Settings' : 'Editor & Source Settings'}
                  </h2>
                  {isNovelScoped && state.settings && (
                    <span
                      className={`ai-status-badge ${
                        state.settings.has_override ? 'ai-status-accent' : 'ai-status-neutral'
                      }`}
                    >
                      {state.settings.has_override ? 'Custom override' : 'Global defaults'}
                    </span>
                  )}
                </div>
                <p className="ai-modal-subtitle">
                  {isNovelScoped
                    ? novelTitle || 'Override LLM provider, model, prompt, or temperature for this novel'
                    : 'Configure global LLM paraphrasing defaults and WTR-Lab login session'}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm ai-modal-close"
              onClick={onClose}
              aria-label="Close settings"
            >
              <X size={16} />
            </button>
          </div>

          {!isNovelScoped && (
            <SegmentedControl<SettingsTab>
              role="tablist"
              className="segmented-stretch-mobile"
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

        <div className="ai-modal-body">
          {state.loading ? (
            <div className="row muted" style={{ justifyContent: 'center', padding: 36 }}>
              <Loader2 size={16} className="spin" />
              <span>Loading settings...</span>
            </div>
          ) : activeTab === 'source' ? (
            <div className="stack" style={{ gap: 16 }}>
              <SourceCookieTab
                error={state.error}
                cookieStatus={state.cookieStatus}
                cookieDraft={state.cookieDraft}
                savingCookie={state.savingCookie}
                onCookieDraftChange={state.setCookieDraft}
                onSaveCookie={state.handleSaveCookie}
              />
            </div>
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
          <div className="ai-modal-footer">
            <div className="ai-modal-footer-secondary">
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              {isNovelScoped && state.settings?.has_override && (
                <button
                  type="button"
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
                  <span>Reset to Global</span>
                </button>
              )}
            </div>
            <div className="ai-modal-footer-primary">
              {state.isDirty && !state.loading && (
                <span className="ai-dirty-indicator" aria-live="polite">
                  <span className="ai-dirty-dot" />
                  Unsaved changes
                </span>
              )}
              <button
                type="button"
                className="btn btn-primary ai-modal-save-btn"
                onClick={() => void state.handleSave()}
                disabled={state.loading || state.saving || state.resetting}
              >
                {state.saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
                <span>
                  {state.saving
                    ? 'Saving...'
                    : isNovelScoped
                      ? 'Save for This Novel'
                      : 'Save Settings'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
