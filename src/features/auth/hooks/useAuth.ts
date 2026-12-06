import { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '@/api';
import type { User } from '@/types';

export function useAuth(onLogoutCallback?: () => void) {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .getMe()
      .then((u) => setUser(u))
      .catch(() => setStoredToken(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    onLogoutCallback?.();
  }, [onLogoutCallback]);

  return {
    user,
    authChecked,
    setUser,
    logout,
  };
}
