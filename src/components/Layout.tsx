import { Suspense, useCallback, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Coffee,
  Globe,
  Library,
  Loader2,
  LogOut,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { api } from '@/api';
import { Toast } from '@/components/ui/Toast';
import { LoginView } from '@/features/auth/components/LoginView';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes';
import type { ReaderTheme, User } from '@/types';

const THEME_CYCLE: readonly ReaderTheme[] = ['light', 'sepia', 'dark'];

const THEME_META: Record<ReaderTheme, { label: string; next: ReaderTheme }> = {
  light: { label: 'Light theme', next: 'sepia' },
  sepia: { label: 'Sepia theme', next: 'dark' },
  dark: { label: 'Dark theme', next: 'light' },
};

export interface NovelAiOverrideContext {
  novelId: string;
  novelTitle?: string;
  hasOverride?: boolean;
  onSaved?: () => void;
}

export interface AppOutletContext {
  user: User;
  refreshUser: () => Promise<void>;
  theme: ReaderTheme;
  onChangeTheme: (theme: ReaderTheme) => void;
  onOpenAiSettings: () => void;
  setNovelAiOverride: (ctx: NovelAiOverrideContext | null) => void;
  onNotify: (msg: string) => void;
}

export function useAppOutletContext() {
  return useOutletContext<AppOutletContext>();
}

function PageFallback() {
  return (
    <div className="app-loading-state">
      <Loader2 size={20} className="spin" />
      <span>Loading...</span>
    </div>
  );
}

function ThemeIcon({ theme }: { theme: ReaderTheme }) {
  if (theme === 'dark') return <Moon size={15} />;
  if (theme === 'sepia') return <Coffee size={15} />;
  return <Sun size={15} />;
}

export function Layout() {
  const navigate = useNavigate();
  const [novelAiOverride, setNovelAiOverride] =
    useState<NovelAiOverrideContext | null>(null);
  const [novelAiModalOpen, setNovelAiModalOpen] = useState(false);

  const resetRoute = useCallback(
    () => navigate(ROUTES.novels(), { replace: true }),
    [navigate],
  );
  const { user, authChecked, setUser, logout } = useAuth(resetRoute);
  const { theme, setTheme } = useTheme();
  const { toast, notify } = useToast();

  const refreshUser = useCallback(async () => {
    try {
      const fresh = await api.getMe();
      setUser(fresh);
    } catch {
      // Non-fatal
    }
  }, [setUser]);

  const handleOpenAiSettings = useCallback(() => {
    if (novelAiOverride) {
      setNovelAiModalOpen(true);
    } else {
      navigate(ROUTES.settings());
    }
  }, [novelAiOverride, navigate]);

  const cycleTheme = useCallback(() => {
    const idx = THEME_CYCLE.indexOf(theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    setTheme(next);
  }, [theme, setTheme]);

  if (!authChecked) {
    return (
      <div className="login-wrap">
        <div className="app-loading-state">
          <Loader2 size={22} className="spin" />
          <span>Connecting to lncrawl server...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={setUser} />;
  }

  const outletContext: AppOutletContext = {
    user,
    refreshUser,
    theme,
    onChangeTheme: setTheme,
    onOpenAiSettings: handleOpenAiSettings,
    setNovelAiOverride,
    onNotify: notify,
  };

  const themeMeta = THEME_META[theme];

  const navItems = [
    { to: ROUTES.novels(), label: 'Novels', icon: BookOpen, end: true },
    { to: ROUTES.libraries(), label: 'Libraries', icon: Library, end: false },
    { to: ROUTES.requests(), label: 'Requests', icon: Activity, end: false },
    { to: ROUTES.sources(), label: 'Sources', icon: Globe, end: false },
    { to: ROUTES.settings(), label: 'Settings', icon: Settings, end: false },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <Link to={ROUTES.novels()} className="brand">
            <span className="brand-title">lightnovel refiner</span>
          </Link>

          <nav className="topbar-nav hide-mobile" aria-label="Primary navigation">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={14} />
                <span>{label}</span>
              </NavLink>
            ))}
            {novelAiOverride && (
              <button
                type="button"
                className="nav-link nav-link-btn"
                onClick={() => setNovelAiModalOpen(true)}
                title={`Per-novel AI Editor override${novelAiOverride.novelTitle ? ` for ${novelAiOverride.novelTitle}` : ''}`}
              >
                <Sparkles
                  size={14}
                  style={novelAiOverride.hasOverride ? { color: 'var(--accent)' } : undefined}
                />
                <span>AI Override</span>
                {novelAiOverride.hasOverride && (
                  <span className="novel-status-dot" aria-label="Custom override active" />
                )}
              </button>
            )}
          </nav>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-sm topbar-icon-btn"
            onClick={cycleTheme}
            title={`${themeMeta.label} — click to switch`}
            aria-label={`${themeMeta.label}. Switch to ${themeMeta.next} theme`}
          >
            <ThemeIcon theme={theme} />
          </button>

          {novelAiOverride && (
            <button
              type="button"
              className="btn btn-sm show-mobile-only"
              onClick={() => setNovelAiModalOpen(true)}
              title="Per-novel AI Editor override"
              aria-label="Novel AI Override"
            >
              <Sparkles
                size={14}
                style={novelAiOverride.hasOverride ? { color: 'var(--accent)' } : undefined}
              />
            </button>
          )}

          <Link
            to={ROUTES.settings()}
            className="btn btn-sm topbar-icon-btn"
            title="Settings"
            aria-label="Settings"
          >
            <Settings size={14} />
            <span className="topbar-btn-label">Settings</span>
          </Link>

          <span
            className="topbar-user hide-mobile"
            title={user.email || user.name || 'Signed in'}
          >
            {user.name || user.email}
          </span>

          <button
            type="button"
            className="btn btn-sm topbar-icon-btn"
            onClick={logout}
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut size={14} />
            <span className="hide-mobile">Sign Out</span>
          </button>
        </div>
      </header>

      <nav className="mobile-subnav" aria-label="Mobile navigation">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `mobile-subnav-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={14} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <main className="app-main">
        <Suspense fallback={<PageFallback />}>
          <Outlet context={outletContext} />
        </Suspense>
      </main>

      {novelAiModalOpen && novelAiOverride && (
        <AiSettingsModal
          novelId={novelAiOverride.novelId}
          novelTitle={novelAiOverride.novelTitle}
          onClose={() => setNovelAiModalOpen(false)}
          onNotify={notify}
          onSaved={(saved) => {
            setNovelAiOverride((prev) =>
              prev ? { ...prev, hasOverride: Boolean(saved.has_override) } : prev,
            );
            novelAiOverride.onSaved?.();
          }}
        />
      )}

      <Toast message={toast} />
    </div>
  );
}
