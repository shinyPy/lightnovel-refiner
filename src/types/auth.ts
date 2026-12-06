export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  tier: string;
  is_active: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}
