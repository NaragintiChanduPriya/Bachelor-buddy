import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MessageSquarePlus, SendHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ErrorState'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { isApiError } from '@/lib/api/ApiError'
import { ChatHistory } from './ChatHistory'
import { ChatMessageItem } from './ChatMessageItem'
import { ThinkingState } from './ThinkingState'
import { useChat } from '../hooks/useChat'

const starterPrompts = [
  'What is left in my budget?',
  'Show places to eat near me, cheapest first',
  'Where is my money going?',
  'Cheapest way to buy groceries this month',
  'Show PGs near my office',
  'What offers can I use on my cards?',
]

/**
 * Ask Buddy, laid out on the page itself: the page scrolls (no scroll box inside it), the
 * history icon stays at the top and the composer stays at the bottom of the screen.
 */
export function ChatPanel() {
  const chat = useChat()
  const { messages, send, isThinking } = chat
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  // A question handed over from elsewhere (the dashboard briefing) starts its own chat.
  const handedOver = useRef<string | null>(null)

  // Keep the newest message in view: the window is the only scroll container.
  useEffect(() => {
    if (messages.length === 0 && !isThinking) return
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
  }, [messages.length, isThinking])

  const submit = (text: string) => {
    send(text)
    setDraft('')
    inputRef.current?.focus()
  }

  const { startNew, activeId } = chat
  useEffect(() => {
    const prompt = (location.state as { prompt?: unknown } | null)?.prompt
    if (typeof prompt !== 'string' || !prompt.trim()) return
    handedOver.current = prompt
    void navigate('.', { replace: true, state: null })
    startNew()
  }, [location.state, navigate, startNew])

  useEffect(() => {
    const prompt = handedOver.current
    if (!prompt || activeId !== null || messages.length > 0 || isThinking) return
    handedOver.current = null
    send(prompt)
  }, [activeId, messages.length, isThinking, send])

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter makes a new line.
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit(draft)
    }
  }

  const gone = isApiError(chat.historyError) && chat.historyError.code === 'NOT_FOUND'

  return (
    // Fills the screen below the top bar, so the composer sits at the bottom even when empty.
    // The negative bottom margin cancels the page padding so the composer meets the edge.
    <div className="-mb-28 flex min-h-[calc(100dvh-5.5rem)] flex-col lg:-mb-12 lg:min-h-[calc(100dvh-6rem)]">
      <div className="sticky top-16 z-20 -mt-2 flex justify-end py-2">
        <ChatHistory activeId={chat.activeId} onOpen={chat.open} onNew={chat.startNew} />
      </div>

      {/* Right gutter: nothing sits under the floating history icon. */}
      <div className="flex flex-1 flex-col justify-end pb-4 pr-12">
        {chat.isLoadingHistory ? (
          <div className="space-y-4" aria-label="Loading conversation">
            <Skeleton className="ml-auto h-12 w-2/5 rounded-2xl" />
            <Skeleton className="h-28 w-3/5 rounded-2xl" />
            <Skeleton className="ml-auto h-12 w-1/3 rounded-2xl" />
          </div>
        ) : chat.historyError ? (
          gone ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                This conversation is no longer available.
              </p>
              <Button type="button" onClick={chat.startNew} className="gap-2">
                <MessageSquarePlus aria-hidden="true" />
                Start a new chat
              </Button>
            </div>
          ) : (
            <ErrorState
              error={chat.historyError}
              title="This conversation could not load"
              onRetry={chat.reloadHistory}
            />
          )
        ) : messages.length === 0 && !isThinking ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium text-muted-foreground">Try asking</p>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {starterPrompts.map((prompt) => (
                <li key={prompt}>
                  <button
                    type="button"
                    onClick={() => submit(prompt)}
                    className="h-full w-full rounded-lg border border-border bg-card px-4 py-3 text-left text-sm transition-colors hover:border-primary/40 hover:bg-accent/60"
                  >
                    {prompt}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="space-y-4" aria-live="polite" aria-label="Conversation">
            {messages.map((message) => (
              <ChatMessageItem key={message.id} message={message} onFollowUp={submit} />
            ))}
            {isThinking ? (
              <li>
                {/* The live agent team in llm mode; rules mode answers too fast to stream. */}
                {chat.activity.length > 0 ? (
                  <AgentActivityPanel activity={chat.activity} className="max-w-3xl" />
                ) : (
                  <ThinkingState />
                )}
              </li>
            ) : null}
            {chat.isError ? (
              <li>
                <ErrorState
                  error={chat.error}
                  title="Buddy could not answer that"
                  onRetry={chat.retry}
                  className="max-w-[85%]"
                />
              </li>
            ) : null}
          </ul>
        )}
      </div>

      {/* Pinned to the bottom of the screen; on phones it clears the bottom navigation. */}
      <div className="sticky bottom-0 z-20 -mx-4 border-t border-border/60 bg-background/95 px-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 lg:pb-5">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            submit(draft)
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            Ask Buddy a question
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask Buddy anything…"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-input bg-card px-4 py-2.5 text-sm shadow-card outline-none placeholder:text-muted-foreground focus-visible:border-ring"
          />
          <Button
            type="submit"
            size="icon"
            className="size-11 rounded-xl"
            disabled={!draft.trim() || isThinking || chat.isLoadingHistory}
          >
            <SendHorizontal aria-hidden="true" />
            <span className="sr-only">Send</span>
          </Button>
        </form>
        <p className="pt-1.5 text-[11px] text-muted-foreground">
          Enter sends · Shift + Enter for a new line
        </p>
      </div>
    </div>
  )
}
