import type { User } from './user'

/** Issued by /auth/login, /auth/register and /auth/refresh. Lifetimes are in seconds. */
export interface AuthTokens {
  accessToken: string
  refreshToken: string
  tokenType: 'bearer'
  expiresIn: number
  refreshExpiresIn: number
}

export interface AuthResponse {
  user: User
  tokens: AuthTokens
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
  age: number
  occupation: string
}

export interface LogoutResponse {
  loggedOut: true
}
