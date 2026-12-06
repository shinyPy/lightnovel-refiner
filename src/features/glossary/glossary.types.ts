import type { GlossaryMap } from '@/types';

export interface GlossaryDrawerProps {
  language: string;
  terms: GlossaryMap;
  saving: boolean;
  onSave: (updated: GlossaryMap) => Promise<void>;
  onClose: () => void;
}

export interface GlossaryRowItem {
  id: number;
  raw: string;
  chosen: string;
}
