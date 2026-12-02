import type { BudgetCategorySummary } from './budget'
import type { FoodListingSummary } from './food'
import type { GroceryPlanSummary } from './grocery'
import type { HomeSummary } from './home'
import type { Offer } from './offer'
import type { ProductSummary } from './product'

export type AgentName =
  | 'concierge'
  | 'budget'
  | 'food'
  | 'grocery'
  | 'shopping'
  | 'deals'
  | 'home'
  | 'savings'

export type ChatCard =
  | { type: 'food'; listing: FoodListingSummary }
  | { type: 'product'; product: ProductSummary }
  | { type: 'home'; home: HomeSummary }
  | { type: 'budgetSummary'; budget: BudgetCategorySummary[] }
  | { type: 'offer'; offer: Offer }
  | { type: 'groceryPlan'; plan: GroceryPlanSummary }

export interface ChatReply {
  messageId: string
  conversationId: string
  text: string
  cards: ChatCard[]
  agentsUsed: AgentName[]
  steps: string[]
  suggestedFollowUps: string[]
  createdAt: string
}

export type AgentActivityEvent =
  | 'thinking'
  | 'agent_started'
  | 'tool_called'
  | 'agent_finished'
  | 'composing'

/** One live step of the agent team, streamed while it works (the `activity` event). */
export interface AgentActivity {
  event: AgentActivityEvent
  agent: AgentName
  /** What Buddy asked the agent (agent_started); null when it quoted an unchecked amount. */
  task: string | null
  /** The tool that ran (tool_called) and its fixed label, e.g. "Checking your budget…". */
  tool: string | null
  step: string | null
}

export interface ChatMessageRequest {
  message: string
  conversationId?: string | null
}

/** Client-side message record; user turns never have cards. */
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  cards: ChatCard[]
  agentsUsed: AgentName[]
  steps: string[]
  suggestedFollowUps: string[]
  createdAt: string
}

/** One past conversation in the history list. */
export interface ConversationSummary {
  id: string
  /** The first thing the user asked, shortened. */
  title: string
  /** The latest message, shortened. */
  preview: string
  messageCount: number
  createdAt: string
  updatedAt: string
}

/** A stored conversation, oldest message first. */
export interface ConversationDetail {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: ChatMessage[]
}

export interface DeleteConversationResponse {
  deleted: true
  conversationId: string
}
