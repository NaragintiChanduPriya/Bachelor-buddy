import { apiPost } from '../client'
import type {
  AuthResponse,
  AuthTokens,
  LoginRequest,
  LogoutResponse,
  RegisterRequest,
} from '@/types/auth'

export const authService = {
  login: (body: LoginRequest) => apiPost<AuthResponse>('/auth/login', body),
  register: (body: RegisterRequest) => apiPost<AuthResponse>('/auth/register', body),
  /** Rotates: the returned refresh token replaces the one sent, which stops working. */
  refresh: (refreshToken: string) => apiPost<AuthTokens>('/auth/refresh', { refreshToken }),
  logout: (refreshToken: string) => apiPost<LogoutResponse>('/auth/logout', { refreshToken }),
}
