import { useEffect, useState } from 'react';
import { BookOpen, LogOut, Sparkles } from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import { AiSettingsModal } from './components/AiSettingsModal';
import { LibraryView } from './components/LibraryView';
import { LoginView } from './components/LoginView';
import { NovelView } from './components/NovelView';
import { ReaderView } from './components/ReaderView';
import type { ReaderTheme, User } from './types';

type Route =
  | { view: 'library' }
  | { view: 'novel'; novelId: string }
  | { view: 'reader'; chapterId: string };

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [route, setRoute] = useState<Route>({ view: 'library' });
  const [toast, setToast] = useState<string | null>(null);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<ReaderTheme>(() => {
    const saved = localStorage.getItem('lncrawl_ui_theme') as ReaderTheme | null;
    return saved === 'dark' || saved === 'sepia' || saved === 'light'
      ? saved
      : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('lncrawl_ui_theme', theme);
  }, [theme]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .getMe()
      .then((u) => setUser(u))
      .catch(() => setStoredToken(null))
      .finally(() => setAuthChecked(true));
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setRoute({ view: 'library' });
  }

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

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" onClick={() => setRoute({ view: 'library' })}>
          <div className="brand-badge">
            <BookOpen size={15} />
          </div>
          <span>LNCrawl Reader</span>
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
          <button className="btn btn-sm" onClick={handleLogout} title="Sign Out">
            <LogOut size={13} />
            <span className="hide-mobile">Sign Out</span>
          </button>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {route.view === 'library' && (
          <LibraryView
            onSelectNovel={(novelId) => setRoute({ view: 'novel', novelId })}
            onNotify={notify}
          />
        )}

        {route.view === 'novel' && (
          <NovelView
            novelId={route.novelId}
            onBack={() => setRoute({ view: 'library' })}
            onOpenChapter={(chapterId) => setRoute({ view: 'reader', chapterId })}
            onNotify={notify}
          />
        )}

        {route.view === 'reader' && (
          <ReaderView
            chapterId={route.chapterId}
            theme={theme}
            onChangeTheme={setTheme}
            onBackToNovel={(novelId) => setRoute({ view: 'novel', novelId })}
            onNavigateChapter={(chapterId) => setRoute({ view: 'reader', chapterId })}
            onOpenAiSettings={() => setAiSettingsOpen(true)}
            onNotify={notify}
          />
        )}
      </main>

      {aiSettingsOpen && (
        <AiSettingsModal
          onClose={() => setAiSettingsOpen(false)}
          onNotify={notify}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
