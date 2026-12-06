import { useState } from 'react';
import { Loader2, Save, Sparkles, X } from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAiSettings } from '../hooks/useAiSettings';
import type { SettingsTab } from '../settings.types';
import { AiEditorSettingsTab } from './AiEditorSettingsTab';
import { SourceCookieTab } from './SourceCookieTab';

interface AiSettingsModalProps {
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function AiSettingsModal({ onClose, onNotify }: AiSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('ai');
  const state = useAiSettings({ onClose, onNotify });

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
                <div style={{ fontWeight: 700, fontSize: 16 }}>Editor & Source Settings</div>
                <div className="muted">Configure LLM paraphrasing and WTR-Lab login session</div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>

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
            style={{ padding: '14px 20px', borderTop: '1px solid var(--border)' }}
          >
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={() => void state.handleSave()}
              disabled={state.loading || state.saving}
            >
              {state.saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {state.saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
