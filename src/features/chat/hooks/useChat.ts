import { useCallback, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { chatService } from '@/lib/api/services/chat'
import { isApiError } from '@/lib/api/ApiError'
import { budgetKeys, chatKeys, expenseKeys, savingsKeys } from '@/lib/api/queryKeys'
import { useChatStore } from '@/store/chatStore'
import type { ChatMessage } from '@/types/chat'

let messageCounter = 0
function localId(prefix: string) {
  messageCounter += 1
  return `${prefix}_local_${messageCounter}`
}

interface SendVariables {
  message: string
  conversationId: string | null
}

/**
 * The open conversation: a new chat, or one reopened from history (loaded from the server).
 * The transcript lives in the chat store so it survives leaving the page; sending is a
 * mutation. Replies always belong to the conversation they were sent in.
 */
export function useChat() {
  const queryClient = useQueryClient()
  const activeId = useChatStore((s) => s.activeId)
  const transcriptOf = useChatStore((s) => s.transcriptOf)
  const stored = useChatStore((s) => s.messages)
  const activity = useChatStore((s) => s.activity)

  // A conversation opened from history (or after a reload) is read from the server first.
  const needsHistory = activeId !== null && transcriptOf !== activeId
  const history = useQuery({
    queryKey: chatKeys.conversation(activeId ?? 'new'),
    queryFn: () => chatService.conversation(activeId as string),
    enabled: needsHistory,
    staleTime: 0,
    retry: (count, error) => !(isApiError(error) && error.code === 'NOT_FOUND') && count < 2,
  })
  const loaded = history.data?.id === activeId ? history.data : undefined
  const messages = useMemo<ChatMessage[]>(
    () => (needsHistory ? (loaded?.messages ?? []) : stored),
    [needsHistory, loaded, stored],
  )

  const mutation = useMutation({
    // Streamed, so the chat can show the agent team working while the reply is prepared.
    mutationFn: ({ message, conversationId }: SendVariables) => {
      const store = useChatStore.getState()
      store.clearActivity()
      return chatService.sendStream({ message, conversationId }, store.addActivity)
    },
    onSettled: () => useChatStore.getState().clearActivity(),
    onSuccess: (reply, variables) => {
      // If another conversation was opened meanwhile, the reply is still saved on the server.
      if (useChatStore.getState().activeId === variables.conversationId) {
        useChatStore.getState().appendReply(reply.conversationId, {
          id: reply.messageId,
          role: 'assistant',
          text: reply.text,
          cards: reply.cards,
          agentsUsed: reply.agentsUsed,
          steps: reply.steps,
          suggestedFollowUps: reply.suggestedFollowUps,
          createdAt: reply.createdAt,
        })
      }
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversations() })
      void queryClient.invalidateQueries({ queryKey: chatKeys.conversation(reply.conversationId) })
      // Agents read live data and can log an expense, so refresh what they may have changed.
      void queryClient.invalidateQueries({ queryKey: budgetKeys.all })
      void queryClient.invalidateQueries({ queryKey: expenseKeys.all })
      void queryClient.invalidateQueries({ queryKey: savingsKeys.all })
    },
  })

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || mutation.isPending || (needsHistory && !loaded)) return
      useChatStore.getState().setTranscript(activeId, [
        ...messages,
        {
          id: localId('msg'),
          role: 'user',
          text: trimmed,
          cards: [],
          agentsUsed: [],
          steps: [],
          suggestedFollowUps: [],
          createdAt: new Date().toISOString(),
        },
      ])
      mutation.mutate({ message: trimmed, conversationId: activeId })
    },
    [activeId, loaded, messages, mutation, needsHistory],
  )

  const retry = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')
    if (lastUser) mutation.mutate({ message: lastUser.text, conversationId: activeId })
  }, [activeId, messages, mutation])

  const open = useCallback(
    (id: string) => {
      mutation.reset()
      useChatStore.getState().open(id)
    },
    [mutation],
  )

  const startNew = useCallback(() => {
    mutation.reset()
    useChatStore.getState().startNew()
  }, [mutation])

  return {
    activeId,
    messages,
    send,
    retry,
    open,
    startNew,
    isThinking: mutation.isPending,
    /** The agents' live steps while a reply is on its way (empty in rules mode). */
    activity,
    isError: mutation.isError,
    error: mutation.error,
    isLoadingHistory: needsHistory && !loaded && !history.isError,
    historyError: needsHistory && !loaded ? history.error : null,
    reloadHistory: () => void history.refetch(),
  }
}
