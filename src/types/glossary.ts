export type GlossaryMap = Record<string, string>;

export interface GlossaryTermOption {
  to: string;
  userCount: number;
}

export interface GlossaryTermOptionsResponse {
  raw_term: string;
  default_term?: string | null;
  current_term?: string | null;
  options: GlossaryTermOption[];
}
