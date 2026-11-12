import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSessionStore } from '@/store/sessionStore'

/**
 * Everything except /login and /register needs a session. A stored session is renewed before
 * the first render (see main.tsx), so this only redirects when there really is none, or when a
 * refresh failed and the session was cleared.
 */
export function RequireAuth() {
  const signedIn = useSessionStore((s) => s.signedIn)
  const location = useLocation()

  if (!signedIn) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to="/login" replace state={{ from }} />
  }
  return <Outlet />
}
