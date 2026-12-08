import type { GlossaryMap } from '@/types';

export interface GlossaryDrawerProps {
  novelId?: string;
  novelTitle?: string;
  novelDomain?: string;
  language: string;
  terms: GlossaryMap;
  saving: boolean;
  onSave: (updated: GlossaryMap) => Promise<void>;
  onWtrLabLinkChanged?: () => void | Promise<void>;
  onNotify?: (msg: string) => void;
  onClose: () => void;
}

export interface GlossaryRowItem {
  id: number;
  raw: string;
  chosen: string;
}
