import { useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, Loader2, Save, Shield, User as UserIcon } from 'lucide-react';
import { api } from '@/api';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import type { User } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface AccountSettingsTabProps {
  user: User;
  onUserUpdated: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AccountSettingsTab({
  user,
  onUserUpdated,
  onNotify,
}: AccountSettingsTabProps) {
  const [name, setName] = useState(user.name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Display name cannot be empty');
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      await api.updateMyName(trimmed);
      await onUserUpdated();
      onNotify('Display name updated');
    } catch (err) {
      setNameError(getErrorMessage(err, 'Failed to update display name'));
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    if (!oldPassword || !newPassword) {
      setPasswordError('Please enter both your current and new password');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await api.updateMyPassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('Password updated');
    } catch (err) {
      setPasswordError(getErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="card stack" style={{ gap: 12 }}>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="row" style={{ gap: 8 }}>
            <UserIcon size={16} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: 16 }}>Account Profile</h2>
          </div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <span className="pill">
              <Shield size={11} />
              {user.role}
            </span>
            {user.tier && <span className="pill">Tier: {user.tier}</span>}
            {user.is_verified && (
              <span className="pill" style={{ color: 'var(--success, #2f855a)' }}>
                <CheckCircle2 size={11} />
                Verified
              </span>
            )}
          </div>
        </div>

        <form className="stack" style={{ gap: 12 }} onSubmit={(e) => void handleSaveName(e)}>
          <div className="stack" style={{ gap: 4 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Email</label>
            <input className="input" value={user.email} disabled />
          </div>

          <div className="stack" style={{ gap: 4 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Display Name</label>
            <input
              className="input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {nameError && <ErrorBanner message={nameError} />}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={savingName || !name.trim() || name.trim() === (user.name || '')}
            >
              {savingName ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {savingName ? 'Saving...' : 'Save Name'}
            </button>
          </div>
        </form>
      </section>

      <section className="card stack" style={{ gap: 12 }}>
        <div className="row" style={{ gap: 8 }}>
          <KeyRound size={16} style={{ color: 'var(--accent)' }} />
          <h2 style={{ margin: 0, fontSize: 16 }}>Change Password</h2>
        </div>

        <form
          className="stack"
          style={{ gap: 12 }}
          onSubmit={(e) => void handleChangePassword(e)}
        >
          <div className="stack" style={{ gap: 4 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Current Password</label>
            <input
              type="password"
              className="input"
              autoComplete="current-password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
          </div>

          <div className="stack" style={{ gap: 4 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>New Password</label>
            <input
              type="password"
              className="input"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="stack" style={{ gap: 4 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Confirm New Password</label>
            <input
              type="password"
              className="input"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {passwordError && <ErrorBanner message={passwordError} />}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={savingPassword || !oldPassword || !newPassword}
            >
              {savingPassword ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
