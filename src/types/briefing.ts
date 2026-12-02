import type { AgentName, ChatCard } from './chat'

export interface BriefingPoint {
  agent: AgentName
  text: string
}

/**
 * The dashboard's briefing for one IST day, prepared by the budget, savings, shopping and deals
 * agents. Every amount in it comes from the same calculations as the pages.
 */
export interface Briefing {
  id: string
  /** The IST day it was prepared for, `YYYY-MM-DD`. */
  date: string
  headline: string
  points: BriefingPoint[]
  cards: ChatCard[]
  agentsUsed: AgentName[]
  suggestedFollowUps: string[]
  createdAt: string
}
