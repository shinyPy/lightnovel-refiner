import { useAppOutletContext } from '@/components/Layout';
import { RequestsView } from '@/features/requests/components/RequestsView';

export default function RequestsPage() {
  const { user, onNotify } = useAppOutletContext();

  return <RequestsView user={user} onNotify={onNotify} />;
}
