export interface UserLibrary {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  is_public: boolean;
  cover_file?: string | null;
  cover_available?: boolean;
  created_at?: number;
  updated_at?: number;
  extra?: Record<string, unknown>;
}

export interface LibraryItem {
  id: string;
  name: string;
  description?: string | null;
  cover_file?: string | null;
  cover_available?: boolean;
  is_public: boolean;
}

export interface LibraryCreatePayload {
  name: string;
  description?: string | null;
  is_public: boolean;
}

export interface LibraryUpdatePayload {
  name?: string | null;
  description?: string | null;
  is_public?: boolean | null;
}
