import { useAppOutletContext } from '@/components/Layout';
import { LibraryView } from '@/features/library/components/LibraryView';

export default function NovelsPage() {
  const { onNotify } = useAppOutletContext();

  return <LibraryView onNotify={onNotify} />;
}
