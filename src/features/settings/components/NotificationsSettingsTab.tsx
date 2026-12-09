import { useState } from 'react';
import { Bell, Loader2, Save } from 'lucide-react';
import { api } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { User } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface NotificationsSettingsTabProps {
  user: User;
  onUserUpdated: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const NOTIFICATION_ITEMS: Array<{ code: number; title: string; description: string }> = [
  {
    code: 10,
    title: 'Job Running',
    description: 'Notify when a queued crawl, export, or paraphrase job starts running.',
  },
  {
    code: 20,
    title: 'Job Completed',
    description: 'Notify when any requested job finishes successfully.',
  },
  {
    code: 30,
    title: 'Job Failed',
    description: 'Notify if a crawl, export, or translation job fails.',
  },
  {
    code: 40,
    title: 'Job Canceled',
    description: 'Notify when a job is canceled.',
  },
  {
    code: 50,
    title: 'Novel Ready',
    description: 'Notify when a novel fetch finishes.',
  },
  {
    code: 60,
    title: 'Export Artifact Ready',
    description: 'Notify when an EPUB/TXT/JSON export artifact finishes building.',
  },
];

function parseInitialAlerts(user: User): Record<number, boolean> {
  const raw = (user.extra?.email_alerts || {}) as Record<string, unknown>;
  const map: Record<number, boolean> = {};
  for (const item of NOTIFICATION_ITEMS) {
    const val = raw[String(item.code)] ?? raw[item.code as unknown as string];
    map[item.code] = Boolean(val);
  }
  return map;
}

export function NotificationsSettingsTab({
  user,
  onUserUpdated,
  onNotify,
}: NotificationsSettingsTabProps) {
  const [alerts, setAlerts] = useState<Record<number, boolean>>(() =>
    parseInitialAlerts(user),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(code: number) {
    setAlerts((prev) => ({ ...prev, [code]: !prev[code] }));
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const payload: Record<number, number> = {};
      for (const item of NOTIFICATION_ITEMS) {
        payload[item.code] = alerts[item.code] ? 1 : 0;
      }
      await api.updateNotificationSettings(payload);
      await onUserUpdated();
      onNotify('Notification preferences saved');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save notification settings'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card stack" style={{ gap: 14 }}>
      <div className="row" style={{ gap: 8 }}>
        <Bell size={16} style={{ color: 'var(--accent)' }} />
        <h2 style={{ margin: 0, fontSize: 16 }}>Email Notifications</h2>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>
        Choose which background job events trigger email notifications from the server.
      </p>

      <div className="stack" style={{ gap: 8 }}>
        {NOTIFICATION_ITEMS.map((item) => (
          <label key={item.code} className="settings-toggle-row">
            <div className="stack" style={{ gap: 2 }}>
              <span style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {item.description}
              </span>
            </div>
            <input
              type="checkbox"
              checked={Boolean(alerts[item.code])}
              onChange={() => toggle(item.code)}
            />
          </label>
        ))}
      </div>

      {error && <ErrorBanner message={error} />}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={saving}
          onClick={() => void handleSave()}
        >
          {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
          {saving ? 'Saving...' : 'Save Notifications'}
        </button>
      </div>
    </section>
  );
}
