import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { AgentActivity, ChatMessage } from '@/types/chat'

/**
 * The conversation open in Ask Buddy. The transcript is kept in memory so leaving the page and
 * coming back is instant; only the conversation id is persisted (per tab), so a reload reopens
 * it from the server. `transcriptOf` says which conversation `messages` belongs to: `null` is a
 * new chat, `undefined` means the open conversation still has to be loaded from history.
 *
 * Cleared on sign-in and sign-out (src/lib/api/session.ts), so one person never sees another's.
 */
interface ChatState {
  activeId: string | null
  transcriptOf: string | null | undefined
  messages: ChatMessage[]
  /** The agent team's live steps for the reply being prepared (memory only). */
  activity: AgentActivity[]
  addActivity: (activity: AgentActivity) => void
  clearActivity: () => void
  /** Replaces the transcript of a conversation (or of a new chat, `null`). */
  setTranscript: (id: string | null, messages: ChatMessage[]) => void
  /** Adds a reply; the first reply of a new chat also gives it its id. */
  appendReply: (conversationId: string, message: ChatMessage) => void
  open: (id: string) => void
  startNew: () => void
  reset: () => void
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      activeId: null,
      transcriptOf: null,
      messages: [],
      activity: [],
      addActivity: (activity) => set((state) => ({ activity: [...state.activity, activity] })),
      clearActivity: () => set({ activity: [] }),
      setTranscript: (id, messages) => set({ activeId: id, transcriptOf: id, messages }),
      appendReply: (conversationId, message) =>
        set((state) => ({
          activeId: conversationId,
          transcriptOf: conversationId,
          messages: [...state.messages, message],
        })),
      open: (id) =>
        set((state) =>
          state.activeId === id
            ? state
            : { activeId: id, transcriptOf: undefined, messages: [], activity: [] },
        ),
      startNew: () => set({ activeId: null, transcriptOf: null, messages: [], activity: [] }),
      reset: () => set({ activeId: null, transcriptOf: null, messages: [], activity: [] }),
    }),
    {
      name: 'bb-chat',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ activeId: state.activeId }),
      // After a reload only the id is known; its messages come from the server.
      merge: (persisted, current) => {
        const activeId = (persisted as { activeId?: string | null } | undefined)?.activeId ?? null
        return { ...current, activeId, transcriptOf: activeId ? undefined : null, messages: [] }
      },
    },
  ),
)
