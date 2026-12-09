export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  tier: string;
  is_active: boolean;
  is_verified?: boolean;
  extra?: Record<string, unknown>;
}

export interface LoginResponse {
  token: string;
  user: User;
}
