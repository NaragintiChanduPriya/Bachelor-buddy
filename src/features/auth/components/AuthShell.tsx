import type { ReactNode } from 'react'
import { Wallet2 } from 'lucide-react'

export interface AuthShellProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

/** The centred card shared by the sign-in and sign-up pages (same frame as onboarding). */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <main id="main-content" className="w-full max-w-md space-y-8">
        <div className="flex items-center justify-center gap-2">
          <span className="bg-brand flex size-9 items-center justify-center rounded-xl text-white">
            <Wallet2 className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">BachelorBuddy</span>
        </div>
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="text-center text-sm text-muted-foreground">{footer}</p>
      </main>
    </div>
  )
}
