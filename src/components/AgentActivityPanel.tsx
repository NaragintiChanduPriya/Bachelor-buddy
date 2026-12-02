import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Bot, Check, Loader2 } from 'lucide-react'
import type { AgentActivity } from '@/types/chat'
import { agentMeta } from './agentMeta'
import { summarizeActivity, type TeamPhase } from '@/utils/agentActivity'
import { cn } from '@/utils/cn'

const headlines: Record<TeamPhase, (busy: number) => string> = {
  planning: () => 'Buddy is working out which agents to ask…',
  working: (busy) => (busy > 1 ? `${busy} agents are working in parallel…` : 'An agent is on it…'),
  reviewing: () => 'Buddy is reading what the agents found…',
  composing: () => 'Buddy is putting it together…',
}

export interface AgentActivityPanelProps {
  activity: AgentActivity[]
  className?: string
}

/**
 * The agent team at work, live: one row per agent with what Buddy asked it and each check it
 * runs. Shown while a chat reply or the dashboard briefing is being prepared.
 */
export function AgentActivityPanel({ activity, className }: AgentActivityPanelProps) {
  const reduceMotion = useReducedMotion()
  const { phase, lanes, busy } = summarizeActivity(activity)

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Your agents are working"
      className={cn('space-y-3', className)}
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        <span className="relative flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bot className="size-3.5" aria-hidden="true" />
          {!reduceMotion ? (
            <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
          ) : null}
        </span>
        {headlines[phase](busy)}
      </p>

      {lanes.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {lanes.map((lane) => {
              const meta = agentMeta[lane.agent]
              const Icon = meta.icon
              return (
                <motion.li
                  key={lane.agent}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2 }}
                  className={cn(
                    'rounded-lg border bg-card p-3 text-sm transition-colors',
                    lane.done ? 'border-border' : 'border-primary/40 shadow-sm',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-full',
                        meta.className,
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-medium">{meta.label} agent</span>
                    <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                      {lane.done ? (
                        <>
                          <Check className="size-3.5 text-success" aria-hidden="true" />
                          Done
                        </>
                      ) : (
                        <>
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          Working
                        </>
                      )}
                    </span>
                  </div>
                  {lane.task ? (
                    <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                      “{lane.task}”
                    </p>
                  ) : null}
                  {lane.steps.length > 0 ? (
                    <ul className="mt-2 space-y-1">
                      {lane.steps.map((step, index) => {
                        const running = !lane.done && index === lane.steps.length - 1
                        return (
                          <li key={step} className="flex items-center gap-1.5 text-xs">
                            {running ? (
                              <Loader2
                                className="size-3 shrink-0 animate-spin text-muted-foreground"
                                aria-hidden="true"
                              />
                            ) : (
                              <Check className="size-3 shrink-0 text-success" aria-hidden="true" />
                            )}
                            {step}
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      ) : null}
    </div>
  )
}
