import { apiGet } from '../client'
import { postEventStream } from '../stream'
import type { Briefing } from '@/types/briefing'
import type { AgentActivity } from '@/types/chat'

export const briefingService = {
  /** Today's briefing, or null when it has not been prepared yet today. */
  today: () => apiGet<Briefing | null>('/briefing'),
  /** Prepare (or refresh) today's briefing, streaming the agents' steps to `onActivity`. */
  prepare: (onActivity: (activity: AgentActivity) => void) =>
    postEventStream<Briefing, AgentActivity>('/briefing/stream', {}, 'briefing', { onActivity }),
}
