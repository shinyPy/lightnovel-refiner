import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAppOutletContext } from '@/components/Layout';
import { ReaderView } from '@/features/reader/components/ReaderView';
import { ROUTES } from '@/routes';

export default function MergedReaderPage() {
  const { mergedId } = useParams<{ mergedId: string }>();
  const navigate = useNavigate();
  const { theme, onChangeTheme, onOpenAiSettings, onNotify } =
    useAppOutletContext();

  if (!mergedId) {
    return <Navigate to={ROUTES.library()} replace />;
  }

  return (
    <ReaderView
      chapterId={mergedId}
      isMerged
      theme={theme}
      onChangeTheme={onChangeTheme}
      onBackToNovel={(novelId) => navigate(ROUTES.novel(novelId))}
      onNavigateChapter={(nextMergedId) =>
        navigate(ROUTES.mergedChapter(nextMergedId))
      }
      onOpenAiSettings={onOpenAiSettings}
      onNotify={onNotify}
    />
  );
}
