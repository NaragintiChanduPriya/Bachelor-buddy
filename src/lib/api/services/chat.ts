import { apiDelete, apiGet, apiGetPaginated, apiPost } from '../client'
import type {
  ChatMessageRequest,
  ChatReply,
  ConversationDetail,
  ConversationSummary,
  DeleteConversationResponse,
} from '@/types/chat'

export const chatService = {
  send: (payload: ChatMessageRequest) => apiPost<ChatReply>('/chat/messages', payload),
  conversations: (page: number, pageSize = 20) =>
    apiGetPaginated<ConversationSummary[]>('/chat/conversations', { page, pageSize }),
  conversation: (id: string) =>
    apiGet<ConversationDetail>(`/chat/conversations/${encodeURIComponent(id)}`),
  deleteConversation: (id: string) =>
    apiDelete<DeleteConversationResponse>(`/chat/conversations/${encodeURIComponent(id)}`),
}
