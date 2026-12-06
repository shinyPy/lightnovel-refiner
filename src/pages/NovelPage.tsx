import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAppOutletContext } from '@/components/Layout';
import { NovelView } from '@/features/novel/components/NovelView';
import { ROUTES } from '@/routes';

export default function NovelPage() {
  const { novelId } = useParams<{ novelId: string }>();
  const navigate = useNavigate();
  const { onNotify } = useAppOutletContext();

  if (!novelId) {
    return <Navigate to={ROUTES.library()} replace />;
  }

  return (
    <NovelView
      novelId={novelId}
      onBack={() => navigate(ROUTES.library())}
      onOpenChapter={(chapterId) => navigate(ROUTES.chapter(chapterId))}
      onOpenMergedChapter={(mergedId) => navigate(ROUTES.mergedChapter(mergedId))}
      onNotify={onNotify}
    />
  );
}
