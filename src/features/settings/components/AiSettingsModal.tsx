import { useEffect, useState } from 'react';
import { Loader2, RotateCcw, Save, Sparkles, X } from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { ParaphraseSettings } from '@/types';
import { useAiSettings } from '../hooks/useAiSettings';
import { useTranslationSettings } from '../hooks/useTranslationSettings';
import type { SettingsTab } from '../settings.types';
import { AiEditorSettingsTab } from './AiEditorSettingsTab';
import { SourceCookieTab } from './SourceCookieTab';
import { TranslationSettingsTab } from './TranslationSettingsTab';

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
  const trans = useTranslationSettings({ novelId, onNotify });
  const isNovelScoped = Boolean(novelId);

  const isBusy =
    state.saving || state.resetting || trans.saving || trans.resetting;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isBusy) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isBusy]);

  const tabOptions: { value: SettingsTab; label: string }[] = isNovelScoped
    ? [
        { value: 'ai', label: 'AI Editor' },
        { value: 'translation', label: 'Translation' },
      ]
    : [
        { value: 'ai', label: 'AI Editor' },
        { value: 'translation', label: 'Translation' },
        {
          value: 'source',
          label: `WTR-Lab Login${state.cookieStatus?.has_cookie ? ' ✓' : ''}`,
        },
      ];

  const activeHasOverride =
    activeTab === 'translation'
      ? Boolean(trans.settings?.has_override)
      : Boolean(state.settings?.has_override);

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
                    {isNovelScoped ? 'Novel AI & Translation Settings' : 'AI, Translation & Source Settings'}
                  </h2>
                  {isNovelScoped && (state.settings || trans.settings) && (
                    <span
                      className={`ai-status-badge ${
                        activeHasOverride ? 'ai-status-accent' : 'ai-status-neutral'
                      }`}
                    >
                      {activeHasOverride ? 'Custom override' : 'Global defaults'}
                    </span>
                  )}
                </div>
                <p className="ai-modal-subtitle">
                  {isNovelScoped
                    ? novelTitle || 'Override LLM paraphrasing or translation settings for this novel'
                    : 'Configure global LLM paraphrasing, hybrid translation, and WTR-Lab login'}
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

          <SegmentedControl<SettingsTab>
            role="tablist"
            className="segmented-stretch-mobile"
            value={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab);
              state.setError(null);
              trans.setError(null);
            }}
            options={tabOptions}
          />
        </div>

        <div className="ai-modal-body">
          {(activeTab === 'translation' ? trans.loading : state.loading) ? (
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
          ) : activeTab === 'translation' ? (
            <TranslationSettingsTab
              settings={trans.settings}
              error={trans.error}
              engine={trans.engine}
              mode={trans.mode}
              defaultTargetLanguage={trans.defaultTargetLanguage}
              inheritParaphraseModel={trans.inheritParaphraseModel}
              autoExtractGlossary={trans.autoExtractGlossary}
              provider={trans.provider}
              model={trans.model}
              baseUrl={trans.baseUrl}
              systemPrompt={trans.systemPrompt}
              temperature={trans.temperature}
              maxChunkChars={trans.maxChunkChars}
              currentPreset={trans.currentPreset}
              onEngineChange={trans.setEngine}
              onModeChange={trans.setMode}
              onDefaultTargetLanguageChange={trans.setDefaultTargetLanguage}
              onInheritParaphraseModelChange={trans.setInheritParaphraseModel}
              onAutoExtractGlossaryChange={trans.setAutoExtractGlossary}
              onProviderChange={trans.handleProviderChange}
              onModelChange={trans.setModel}
              onBaseUrlChange={trans.setBaseUrl}
              onSystemPromptChange={trans.setSystemPrompt}
              onTemperatureChange={trans.setTemperature}
              onMaxChunkCharsChange={trans.setMaxChunkChars}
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

        {(activeTab === 'ai' || activeTab === 'translation') && (
          <div className="ai-modal-footer">
            <div className="ai-modal-footer-secondary">
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              {isNovelScoped && activeHasOverride && (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    void (activeTab === 'translation'
                      ? trans.handleResetToGlobal()
                      : state.handleResetToGlobal())
                  }
                  disabled={
                    activeTab === 'translation'
                      ? trans.loading || trans.saving || trans.resetting
                      : state.loading || state.saving || state.resetting
                  }
                  title="Remove per-novel override and inherit global defaults"
                >
                  {(activeTab === 'translation' ? trans.resetting : state.resetting) ? (
                    <Loader2 size={14} className="spin" />
                  ) : (
                    <RotateCcw size={14} />
                  )}
                  <span>Reset to Global</span>
                </button>
              )}
            </div>
            <div className="ai-modal-footer-primary">
              {(activeTab === 'translation' ? trans.isDirty && !trans.loading : state.isDirty && !state.loading) && (
                <span className="ai-dirty-indicator" aria-live="polite">
                  <span className="ai-dirty-dot" />
                  Unsaved changes
                </span>
              )}
              <button
                type="button"
                className="btn btn-primary ai-modal-save-btn"
                onClick={() =>
                  void (activeTab === 'translation'
                    ? trans.handleSave()
                    : state.handleSave())
                }
                disabled={
                  activeTab === 'translation'
                    ? trans.loading || trans.saving || trans.resetting
                    : state.loading || state.saving || state.resetting
                }
              >
                {(activeTab === 'translation' ? trans.saving : state.saving) ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Save size={14} />
                )}
                <span>
                  {(activeTab === 'translation' ? trans.saving : state.saving)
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
