import { useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { History, MessageSquarePlus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ErrorState'
import { chatService } from '@/lib/api/services/chat'
import { chatKeys } from '@/lib/api/queryKeys'
import { formatRelative } from '@/utils/date'
import { cn } from '@/utils/cn'
import type { ConversationSummary } from '@/types/chat'

const PAGE_SIZE = 20

interface ChatHistoryProps {
  activeId: string | null
  onOpen: (id: string) => void
  onNew: () => void
}

/** One icon that opens the user's past conversations. */
export function ChatHistory({ activeId, onOpen, onNew }: ChatHistoryProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-10 rounded-full bg-card shadow-card"
        onClick={() => setOpen(true)}
      >
        <History aria-hidden="true" />
        <span className="sr-only">Chat history</span>
      </Button>
      <Modal open={open} onOpenChange={setOpen} title="Chat history">
        <HistoryList
          activeId={activeId}
          onOpen={(id) => {
            onOpen(id)
            setOpen(false)
          }}
          onNew={() => {
            onNew()
            setOpen(false)
          }}
        />
      </Modal>
    </>
  )
}

function HistoryList({ activeId, onOpen, onNew }: ChatHistoryProps) {
  const queryClient = useQueryClient()
  const list = useInfiniteQuery({
    queryKey: chatKeys.conversations(),
    queryFn: ({ pageParam }) => chatService.conversations(pageParam, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.pageSize < last.meta.total ? last.meta.page + 1 : undefined,
  })
  const remove = useMutation({
    mutationFn: (id: string) => chatService.deleteConversation(id),
    onSuccess: ({ conversationId }) => {
      queryClient.removeQueries({ queryKey: chatKeys.conversation(conversationId) })
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() })
      if (conversationId === activeId) onNew()
    },
  })
  const conversations = list.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" onClick={onNew} className="w-full justify-center gap-2">
        <MessageSquarePlus aria-hidden="true" />
        New chat
      </Button>

      {list.isPending ? (
        <ul className="space-y-2" aria-label="Loading conversations">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-14 w-full rounded-lg" />
            </li>
          ))}
        </ul>
      ) : list.isError ? (
        <ErrorState
          error={list.error}
          title="Your conversations could not load"
          onRetry={() => void list.refetch()}
        />
      ) : conversations.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No conversations yet. Ask Buddy something and it will be kept here.
        </p>
      ) : (
        <ul className="space-y-1" aria-label="Past conversations">
          {conversations.map((conversation) => (
            <HistoryItem
              key={conversation.id}
              conversation={conversation}
              active={conversation.id === activeId}
              deleting={remove.isPending && remove.variables === conversation.id}
              onOpen={() => onOpen(conversation.id)}
              onDelete={() => remove.mutate(conversation.id)}
            />
          ))}
        </ul>
      )}

      {remove.isError ? (
        <p role="alert" className="text-sm text-destructive">
          That conversation could not be deleted. Try again.
        </p>
      ) : null}

      {list.hasNextPage ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => void list.fetchNextPage()}
          disabled={list.isFetchingNextPage}
        >
          {list.isFetchingNextPage ? 'Loading…' : 'Show more'}
        </Button>
      ) : null}
    </div>
  )
}

interface HistoryItemProps {
  conversation: ConversationSummary
  active: boolean
  deleting: boolean
  onOpen: () => void
  onDelete: () => void
}

function HistoryItem({ conversation, active, deleting, onOpen, onDelete }: HistoryItemProps) {
  const [confirming, setConfirming] = useState(false)

  return (
    <li
      className={cn(
        'group flex items-center gap-1 rounded-lg border transition-colors',
        active ? 'border-primary/40 bg-accent/60' : 'border-transparent hover:bg-accent/40',
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-current={active ? 'true' : undefined}
        className="min-w-0 flex-1 rounded-lg px-3 py-2.5 text-left"
      >
        <span className="block truncate text-sm font-medium">{conversation.title}</span>
        <span className="mt-0.5 flex gap-2 text-xs text-muted-foreground">
          <span className="truncate">{conversation.preview}</span>
          <span className="ml-auto shrink-0">{formatRelative(conversation.updatedAt)}</span>
        </span>
      </button>
      {confirming ? (
        <span className="flex shrink-0 items-center gap-1 pr-2">
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={onDelete}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(false)}>
            Keep
          </Button>
        </span>
      ) : (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="mr-1 size-9 shrink-0 text-muted-foreground"
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden="true" />
          <span className="sr-only">Delete “{conversation.title}”</span>
        </Button>
      )}
    </li>
  )
}
