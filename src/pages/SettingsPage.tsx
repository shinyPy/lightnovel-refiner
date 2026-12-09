import { useAppOutletContext } from '@/components/Layout';
import { SettingsView } from '@/features/settings/components/SettingsView';

export default function SettingsPage() {
  const { user, refreshUser, onNotify } = useAppOutletContext();

  return (
    <SettingsView
      user={user}
      onUserUpdated={refreshUser}
      onNotify={onNotify}
    />
  );
}
