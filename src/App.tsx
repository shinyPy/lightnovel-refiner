import { useCallback, useState } from 'react';
import { BookOpen, LogOut, Sparkles } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { LoginView } from '@/features/auth/components/LoginView';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { LibraryView } from '@/features/library/components/LibraryView';
import { NovelView } from '@/features/novel/components/NovelView';
import { ReaderView } from '@/features/reader/components/ReaderView';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import type { Route } from '@/types';

export function App() {
  const [route, setRoute] = useState<Route>({ view: 'library' });
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);

  const resetRoute = useCallback(() => setRoute({ view: 'library' }), []);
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

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand" onClick={() => setRoute({ view: 'library' })}>
          <div className="brand-badge">
            <BookOpen size={15} />
          </div>
          <span>lightnovel refiner</span>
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

      <Toast message={toast} />
    </div>
  );
}
