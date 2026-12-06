import { useEffect, useState } from 'react';
import type { ReaderTheme } from '@/types';
import { getStoredTheme, setStoredTheme } from '@/utils/storage';

export function useTheme() {
  const [theme, setTheme] = useState<ReaderTheme>(getStoredTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    setStoredTheme(theme);
  }, [theme]);

  return { theme, setTheme };
}
