import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAppOutletContext } from '@/components/Layout';
import { ReaderView } from '@/features/reader/components/ReaderView';
import { ROUTES } from '@/routes';

export default function ReaderPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const navigate = useNavigate();
  const { theme, onChangeTheme, onOpenAiSettings, onNotify } =
    useAppOutletContext();

  if (!chapterId) {
    return <Navigate to={ROUTES.library()} replace />;
  }

  return (
    <ReaderView
      chapterId={chapterId}
      theme={theme}
      onChangeTheme={onChangeTheme}
      onBackToNovel={(novelId) => navigate(ROUTES.novel(novelId))}
      onNavigateChapter={(nextChapterId) => navigate(ROUTES.chapter(nextChapterId))}
      onOpenAiSettings={onOpenAiSettings}
      onNotify={onNotify}
    />
  );
}
