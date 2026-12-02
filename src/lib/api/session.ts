import { setAuthToken, setUnauthorizedHandler } from './client'
import { queryClient } from './queryClient'
import { userKeys } from './queryKeys'
import { authService } from './services/auth'
import { useSessionStore } from '@/store/sessionStore'
import { useOnboardingStore } from '@/store/onboardingStore'
import { useChatStore } from '@/store/chatStore'
import type { AuthResponse, AuthTokens } from '@/types/auth'

/**
 * Signing in and out, and keeping the access token fresh.
 *
 * Refresh tokens rotate: every refresh returns a new pair and the old refresh token stops
 * working. Presenting an old one makes the server sign the user out everywhere, so only the
 * newest token is ever stored, and parallel 401s share a single refresh.
 */

function applyTokens(tokens: AuthTokens, onboarded?: boolean): void {
  setAuthToken(tokens.accessToken)
  useSessionStore.getState().setSession(tokens.refreshToken, onboarded)
}

/** After login or registration: store the tokens and seed `/me` so no extra request is made. */
export function signIn({ user, tokens }: AuthResponse): void {
  // A different account must never see the previous one's cached data.
  queryClient.clear()
  useChatStore.getState().reset()
  applyTokens(tokens, user.onboarded)
  queryClient.setQueryData(userKeys.me(), user)
}

/** Forget everything locally. The server-side revoke is best effort. */
export function signOut(): void {
  const { refreshToken, clear } = useSessionStore.getState()
  if (refreshToken) void authService.logout(refreshToken).catch(() => undefined)
  setAuthToken(null)
  clear()
  useOnboardingStore.getState().reset()
  useChatStore.getState().reset()
  queryClient.clear()
}

let inFlight: Promise<string | null> | null = null

/** A new access token, or null (and signed out) when the session cannot be renewed. */
export function refreshAccessToken(): Promise<string | null> {
  inFlight ??= (async () => {
    const refreshToken = useSessionStore.getState().refreshToken
    if (!refreshToken) return null
    try {
      const tokens = await authService.refresh(refreshToken)
      applyTokens(tokens)
      return tokens.accessToken
    } catch {
      signOut()
      return null
    } finally {
      inFlight = null
    }
  })()
  return inFlight
}

/** Before the first render: turn a stored refresh token back into a signed-in session. */
export async function restoreSession(): Promise<void> {
  setUnauthorizedHandler(refreshAccessToken)
  if (useSessionStore.getState().refreshToken) await refreshAccessToken()
}
