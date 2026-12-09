import { useCallback, useState } from 'react';
import {
  Bell,
  Cookie,
  Loader2,
  Save,
  Server,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import type { User } from '@/types';
import { useAiSettings } from '../hooks/useAiSettings';
import { AccountSettingsTab } from './AccountSettingsTab';
import { AdminConfigTab } from './AdminConfigTab';
import { AdminServerTab } from './AdminServerTab';
import { AiEditorSettingsTab } from './AiEditorSettingsTab';
import { NotificationsSettingsTab } from './NotificationsSettingsTab';
import { SourceCookiesSettingsTab } from './SourceCookiesSettingsTab';

type SettingsSectionId =
  | 'ai'
  | 'cookies'
  | 'account'
  | 'notifications'
  | 'admin-server'
  | 'admin-config';

interface SettingsViewProps {
  user: User;
  onUserUpdated: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function GlobalAiSettingsPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const noop = useCallback(() => {}, []);
  const state = useAiSettings({ onClose: noop, onNotify });

  return (
    <section className="card stack" style={{ gap: 16 }}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <Sparkles size={16} style={{ color: 'var(--accent)' }} />
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>Global AI Editor Defaults</h2>
            <div className="muted" style={{ fontSize: 12.5 }}>
              Default provider, model, prompt, and API keys used across all novels (can be overridden per novel).
            </div>
          </div>
        </div>
      </div>

      {state.loading ? (
        <div className="app-loading-state">
          <Loader2 size={18} className="spin" />
          <span>Loading AI editor settings...</span>
        </div>
      ) : (
        <>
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

          <div
            className="row-between"
            style={{
              paddingTop: 12,
              borderTop: '1px solid var(--border)',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span className="muted" style={{ fontSize: 12.5 }}>
              {state.isDirty ? 'You have unsaved changes.' : 'All changes saved.'}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={state.saving || !state.isDirty}
              onClick={() => void state.handleSave()}
            >
              {state.saving ? (
                <Loader2 size={14} className="spin" />
              ) : (
                <Save size={14} />
              )}
              {state.saving ? 'Saving...' : 'Save AI Settings'}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function SettingsView({
  user,
  onUserUpdated,
  onNotify,
}: SettingsViewProps) {
  const [section, setSection] = useState<SettingsSectionId>('ai');
  const isAdmin = user.role === 'admin';

  const sections: Array<{
    id: SettingsSectionId;
    label: string;
    icon: typeof Sparkles;
    adminOnly?: boolean;
  }> = [
    { id: 'ai', label: 'AI Editor', icon: Sparkles },
    { id: 'cookies', label: 'Source Cookies', icon: Cookie },
    { id: 'account', label: 'Account', icon: UserIcon },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'admin-server', label: 'Server & Runner', icon: Server, adminOnly: true },
    { id: 'admin-config', label: 'Server Config', icon: SlidersHorizontal, adminOnly: true },
  ];

  const visibleSections = sections.filter((s) => !s.adminOnly || isAdmin);

  return (
    <div className="container stack page-shell" style={{ gap: 16 }}>
      <div className="library-header">
        <div className="library-header-title-group">
          <h1 className="library-title">Settings</h1>
          <span className="pill">{user.email}</span>
        </div>
      </div>

      <div className="settings-layout">
        <nav className="settings-sidebar" aria-label="Settings sections">
          {visibleSections.map(({ id, label, icon: Icon, adminOnly }) => (
            <button
              key={id}
              type="button"
              className={`settings-nav-item ${section === id ? 'active' : ''}`}
              onClick={() => setSection(id)}
            >
              <Icon size={15} />
              <span>{label}</span>
              {adminOnly && (
                <span className="pill" style={{ fontSize: 10, marginLeft: 'auto' }}>
                  Admin
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="settings-content">
          {section === 'ai' && <GlobalAiSettingsPanel onNotify={onNotify} />}
          {section === 'cookies' && <SourceCookiesSettingsTab onNotify={onNotify} />}
          {section === 'account' && (
            <AccountSettingsTab
              user={user}
              onUserUpdated={onUserUpdated}
              onNotify={onNotify}
            />
          )}
          {section === 'notifications' && (
            <NotificationsSettingsTab
              user={user}
              onUserUpdated={onUserUpdated}
              onNotify={onNotify}
            />
          )}
          {section === 'admin-server' && isAdmin && (
            <AdminServerTab onNotify={onNotify} />
          )}
          {section === 'admin-config' && isAdmin && (
            <AdminConfigTab onNotify={onNotify} />
          )}
        </div>
      </div>
    </div>
  );
}
