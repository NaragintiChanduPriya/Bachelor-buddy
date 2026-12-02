import { apiDelete, apiGet, apiGetPaginated, apiPost } from '../client'
import { postEventStream } from '../stream'
import type {
  AgentActivity,
  ChatMessageRequest,
  ChatReply,
  ConversationDetail,
  ConversationSummary,
  DeleteConversationResponse,
} from '@/types/chat'

export const chatService = {
  send: (payload: ChatMessageRequest) => apiPost<ChatReply>('/chat/messages', payload),
  /** The same reply, with the agent team's live steps streamed to `onActivity` first. */
  sendStream: (payload: ChatMessageRequest, onActivity: (activity: AgentActivity) => void) =>
    postEventStream<ChatReply, AgentActivity>('/chat/messages/stream', payload, 'reply', {
      onActivity,
    }),
  conversations: (page: number, pageSize = 20) =>
    apiGetPaginated<ConversationSummary[]>('/chat/conversations', { page, pageSize }),
  conversation: (id: string) =>
    apiGet<ConversationDetail>(`/chat/conversations/${encodeURIComponent(id)}`),
  deleteConversation: (id: string) =>
    apiDelete<DeleteConversationResponse>(`/chat/conversations/${encodeURIComponent(id)}`),
}
