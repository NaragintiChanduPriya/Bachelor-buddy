import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Client-side session state.
 *
 * - `refreshToken` is persisted so a reload stays signed in; the short-lived access token is
 *   never persisted (it lives in memory in the API client).
 * - `signedIn` drives the route guards. It becomes true once an access token is in memory.
 * - `onboarded` mirrors the server's flag (`/me`) so the guard can decide without flashing the
 *   wrong screen.
 *
 * Use the functions in `src/lib/api/session.ts` to sign in and out; they keep this store and
 * the API client in step.
 */
interface SessionState {
  signedIn: boolean
  refreshToken: string | null
  onboarded: boolean
  setOnboarded: (onboarded: boolean) => void
  setSession: (refreshToken: string, onboarded?: boolean) => void
  clear: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      signedIn: false,
      refreshToken: null,
      onboarded: false,
      setOnboarded: (onboarded) => set({ onboarded }),
      setSession: (refreshToken, onboarded) =>
        set((state) => ({
          signedIn: true,
          refreshToken,
          onboarded: onboarded ?? state.onboarded,
        })),
      clear: () => set({ signedIn: false, refreshToken: null, onboarded: false }),
    }),
    {
      name: 'bb-session',
      // `signedIn` is not persisted: after a reload it turns true only when the stored refresh
      // token has been exchanged for a new access token.
      partialize: (state) => ({ refreshToken: state.refreshToken, onboarded: state.onboarded }),
    },
  ),
)
