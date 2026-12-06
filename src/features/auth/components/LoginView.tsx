import { useState, type FormEvent } from 'react';
import { BookOpen, LogIn } from 'lucide-react';
import { api, setStoredToken } from '@/api';
import type { User } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface LoginViewProps {
  onLogin: (user: User) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [email, setEmail] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(email.trim(), password);
      setStoredToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to sign in'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card stack" onSubmit={handleSubmit}>
        <div className="row">
          <div className="brand-badge">
            <BookOpen size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>lightnovel refiner</div>
            <div className="muted">Connect to your local lncrawl server</div>
          </div>
        </div>

        <div className="stack" style={{ gap: 6 }}>
          <label className="muted" htmlFor="email">
            Email or Username
          </label>
          <input
            id="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="stack" style={{ gap: 6 }}>
          <label className="muted" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>
        )}

        <button className="btn btn-primary" type="submit" disabled={loading}>
          <LogIn size={15} />
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <div className="muted" style={{ fontSize: 12 }}>
          Default dev credentials: <code>admin</code> / <code>admin</code> (make sure{' '}
          <code>make dev</code> is running on port 8181).
        </div>
      </form>
    </div>
  );
}
