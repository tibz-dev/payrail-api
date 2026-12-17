export interface LoginRequest {
  email: string;
  password: string;
  merchantRef?: string;
  deviceIdentifier?: string;
  deviceName?: string;
}
export interface AuthResponse { token: string; expiresAt: string; }
export interface UserProfile {
  userId: string;
  email: string;
  workspace: { merchantRef: string; businessName: string };
  roles: string[];
  permissions: string[];
}
