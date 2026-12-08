import { useAppOutletContext } from '@/components/Layout';
import { LibrariesView } from '@/features/libraries/components/LibrariesView';

export default function LibrariesPage() {
  const { user, onNotify } = useAppOutletContext();

  return <LibrariesView user={user} onNotify={onNotify} />;
}
