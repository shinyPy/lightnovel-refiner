import { useNavigate } from 'react-router-dom';
import { useAppOutletContext } from '@/components/Layout';
import { LibraryView } from '@/features/library/components/LibraryView';
import { ROUTES } from '@/routes';

export default function LibraryPage() {
  const navigate = useNavigate();
  const { onNotify } = useAppOutletContext();

  return (
    <LibraryView
      onSelectNovel={(novelId) => navigate(ROUTES.novel(novelId))}
      onNotify={onNotify}
    />
  );
}
