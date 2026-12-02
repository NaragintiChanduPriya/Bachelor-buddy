import { MessageCircle, RefreshCw, Sparkles } from 'lucide-react'
import type { Briefing } from '@/types/briefing'
import type { AgentActivity } from '@/types/chat'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AgentBadge } from '@/components/AgentBadge'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { ErrorState } from '@/components/ErrorState'
import { ChatCardRenderer } from '@/features/chat/components/ChatCardRenderer'
import { formatTime } from '@/utils/date'

export interface BriefingCardProps {
  briefing?: Briefing
  loading: boolean
  preparing: boolean
  activity: AgentActivity[]
  error: unknown
  refreshFailed: boolean
  onRefresh: () => void
  onRetry: () => void
  /** Ask Buddy one of the suggested questions (opens a new chat). */
  onAsk: (question: string) => void
}

/**
 * Today's briefing from the budget, savings, shopping and deals agents: the one place outside
 * chat where agents weigh several areas together. Every amount comes from the backend.
 */
export function BriefingCard({
  briefing,
  loading,
  preparing,
  activity,
  error,
  refreshFailed,
  onRefresh,
  onRetry,
  onAsk,
}: BriefingCardProps) {
  const specialists = briefing?.agentsUsed.filter((agent) => agent !== 'concierge') ?? []

  return (
    <Card className="border-primary/25 bg-gradient-to-br from-primary/5 via-card to-card">
      <section aria-labelledby="briefing-title">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2
                id="briefing-title"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                Today&apos;s briefing
              </h2>
              {briefing && !preparing ? (
                <p className="text-xs text-muted-foreground">
                  Prepared by your agents at {formatTime(briefing.createdAt)}
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={preparing || loading}
              className="gap-1.5"
            >
              <RefreshCw className={preparing ? 'animate-spin' : undefined} aria-hidden="true" />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-3" aria-label="Loading today's briefing">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : preparing ? (
            <AgentActivityPanel activity={activity} />
          ) : error && !briefing ? (
            <ErrorState
              error={error}
              title="Your agents could not prepare today's briefing"
              onRetry={onRetry}
            />
          ) : briefing ? (
            <>
              <p className="text-lg font-semibold leading-snug">{briefing.headline}</p>

              <ul className="space-y-2.5">
                {briefing.points.map((point) => (
                  <li key={`${point.agent}-${point.text}`} className="flex items-start gap-3">
                    <AgentBadge agent={point.agent} className="mt-0.5 shrink-0" />
                    <p className="text-sm leading-relaxed">{point.text}</p>
                  </li>
                ))}
              </ul>

              {briefing.cards.length > 0 ? (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {briefing.cards.map((card, index) => (
                    <li key={`${briefing.id}_card_${index}`}>
                      <ChatCardRenderer card={card} />
                    </li>
                  ))}
                </ul>
              ) : null}

              {briefing.suggestedFollowUps.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MessageCircle className="size-3.5" aria-hidden="true" />
                    Ask Buddy
                  </span>
                  {briefing.suggestedFollowUps.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => onAsk(question)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-xs transition-colors hover:border-primary/50 hover:bg-accent"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              ) : null}

              {specialists.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-3">
                  <span className="text-xs text-muted-foreground">Agents involved:</span>
                  {specialists.map((agent) => (
                    <AgentBadge key={agent} agent={agent} />
                  ))}
                </div>
              ) : null}

              {refreshFailed ? (
                <p role="alert" className="text-xs text-destructive">
                  Refreshing didn&apos;t work, so this is the earlier briefing. Try again in a
                  little while.
                </p>
              ) : null}
            </>
          ) : null}
        </CardContent>
      </section>
    </Card>
  )
}
