import { Link, Navigate, useNavigate } from 'react-router-dom'
import { SeoTitle } from '@/components/SeoTitle'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { RegisterForm } from '@/features/auth/components/RegisterForm'
import { useSessionStore } from '@/store/sessionStore'

export default function RegisterPage() {
  const navigate = useNavigate()
  const signedIn = useSessionStore((s) => s.signedIn)

  if (signedIn) return <Navigate to="/" replace />

  return (
    <AuthShell
      title="Create your account"
      subtitle="Then tell us your salary and areas, and your agents get to work."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SeoTitle title="Create account" description="Create your BachelorBuddy account." />
      <RegisterForm onSuccess={() => navigate('/onboarding', { replace: true })} />
    </AuthShell>
  )
}
