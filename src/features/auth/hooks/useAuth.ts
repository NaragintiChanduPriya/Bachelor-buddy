import { useMutation } from '@tanstack/react-query'
import { authService } from '@/lib/api/services/auth'
import { signIn, signOut } from '@/lib/api/session'
import type { LoginRequest, RegisterRequest } from '@/types/auth'

export function useLogin() {
  return useMutation({
    mutationFn: (body: LoginRequest) => authService.login(body),
    onSuccess: signIn,
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: (body: RegisterRequest) => authService.register(body),
    onSuccess: signIn,
  })
}

/** Signing out is local and immediate; revoking the token on the server is best effort. */
export function useSignOut() {
  return signOut
}
