import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { SeoTitle } from '@/components/SeoTitle'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { useSessionStore } from '@/store/sessionStore'

/** Where the guard sent the user from, so signing in returns them there. */
function returnPath(state: unknown): string {
  if (state && typeof state === 'object' && 'from' in state && typeof state.from === 'string') {
    return state.from.startsWith('/') && !state.from.startsWith('//') ? state.from : '/'
  }
  return '/'
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const signedIn = useSessionStore((s) => s.signedIn)
  const target = returnPath(location.state)

  if (signedIn) return <Navigate to={target} replace />

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your budget and what your agents found."
      footer={
        <>
          New here?{' '}
          <Link
            to="/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <SeoTitle title="Sign in" description="Sign in to BachelorBuddy." />
      <LoginForm
        onSuccess={(user) => navigate(user.onboarded ? target : '/onboarding', { replace: true })}
      />
    </AuthShell>
  )
}
