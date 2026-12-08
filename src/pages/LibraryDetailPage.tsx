import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAppOutletContext } from '@/components/Layout';
import { LibraryDetailView } from '@/features/libraries/components/LibraryDetailView';
import { ROUTES } from '@/routes';

export default function LibraryDetailPage() {
  const { libraryId } = useParams<{ libraryId: string }>();
  const navigate = useNavigate();
  const { user, onNotify } = useAppOutletContext();

  if (!libraryId) {
    return <Navigate to={ROUTES.libraries()} replace />;
  }

  return (
    <LibraryDetailView
      libraryId={libraryId}
      user={user}
      onBack={() => navigate(ROUTES.libraries())}
      onNotify={onNotify}
    />
  );
}
