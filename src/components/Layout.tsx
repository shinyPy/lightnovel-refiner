import { Suspense, useCallback, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import { BookOpen, Library, LogOut, Sparkles } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { LoginView } from '@/features/auth/components/LoginView';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { ROUTES } from '@/routes';
import type { ReaderTheme } from '@/types';

export interface AppOutletContext {
  theme: ReaderTheme;
  onChangeTheme: (theme: ReaderTheme) => void;
  onOpenAiSettings: () => void;
  onNotify: (msg: string) => void;
}

export function useAppOutletContext() {
  return useOutletContext<AppOutletContext>();
}

function PageFallback() {
  return (
    <div className="container muted" style={{ padding: 60, textAlign: 'center' }}>
      Loading...
    </div>
  );
}

export function Layout() {
  const navigate = useNavigate();
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);

  const resetRoute = useCallback(
    () => navigate(ROUTES.library(), { replace: true }),
    [navigate],
  );
  const { user, authChecked, setUser, logout } = useAuth(resetRoute);
  const { theme, setTheme } = useTheme();
  const { toast, notify } = useToast();

  if (!authChecked) {
    return (
      <div className="login-wrap muted">
        Connecting to lncrawl server...
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={setUser} />;
  }

  const outletContext: AppOutletContext = {
    theme,
    onChangeTheme: setTheme,
    onOpenAiSettings: () => setAiSettingsOpen(true),
    onNotify: notify,
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="row" style={{ gap: 16 }}>
          <Link to={ROUTES.library()} className="brand">
            <div className="brand-badge">
              <BookOpen size={15} />
            </div>
            <span>LNCrawl Reader</span>
          </Link>

          <nav className="row hide-mobile" aria-label="Primary navigation" style={{ gap: 4 }}>
            <NavLink
              to={ROUTES.library()}
              end
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              <Library size={14} />
              <span>Library</span>
            </NavLink>
          </nav>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button
            className="btn btn-sm"
            onClick={() => setAiSettingsOpen(true)}
            title="AI Light Novel Editor Settings"
          >
            <Sparkles size={13} />
            <span>AI Editor</span>
          </button>
          <span className="muted hide-mobile" style={{ fontSize: 13 }}>
            {user.name || user.email}
          </span>
          <button className="btn btn-sm" onClick={logout} title="Sign Out">
            <LogOut size={13} />
            <span className="hide-mobile">Sign Out</span>
          </button>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Suspense fallback={<PageFallback />}>
          <Outlet context={outletContext} />
        </Suspense>
      </main>

      {aiSettingsOpen && (
        <AiSettingsModal
          onClose={() => setAiSettingsOpen(false)}
          onNotify={notify}
        />
      )}

      <Toast message={toast} />
    </div>
  );
}
