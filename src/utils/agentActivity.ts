import type { AgentActivity, AgentName } from '@/types/chat'

/** One specialist's part of the run: what it was asked, what it checked, whether it is done. */
export interface AgentLane {
  agent: AgentName
  task: string | null
  steps: string[]
  done: boolean
}

/**
 * - planning: Buddy is deciding who to ask
 * - working: at least one agent is still busy
 * - reviewing: the agents are done and Buddy is reading what they found
 * - composing: Buddy is writing the answer
 */
export type TeamPhase = 'planning' | 'working' | 'reviewing' | 'composing'

export interface TeamProgress {
  phase: TeamPhase
  lanes: AgentLane[]
  /** How many agents are busy right now (more than one means they run in parallel). */
  busy: number
}

/** Folds the streamed activity into one lane per agent, in the order they started. */
export function summarizeActivity(activity: AgentActivity[]): TeamProgress {
  const lanes = new Map<AgentName, AgentLane>()
  let composing = false
  const laneFor = (agent: AgentName): AgentLane => {
    let lane = lanes.get(agent)
    if (!lane) {
      lane = { agent, task: null, steps: [], done: false }
      lanes.set(agent, lane)
    }
    return lane
  }
  for (const item of activity) {
    if (item.agent === 'concierge') {
      if (item.event === 'composing') composing = true
      if (item.event === 'thinking') {
        // Buddy only thinks between rounds, when no agent is running.
        composing = false
        for (const lane of lanes.values()) lane.done = true
      }
      continue
    }
    const lane = laneFor(item.agent)
    if (item.event === 'agent_started') {
      lane.done = false
      lane.task = item.task ?? lane.task
    } else if (item.event === 'tool_called' && item.step && !lane.steps.includes(item.step)) {
      lane.done = false
      lane.steps.push(item.step)
    } else if (item.event === 'agent_finished') {
      lane.done = true
    }
  }
  const list = [...lanes.values()].map((lane) => (composing ? { ...lane, done: true } : lane))
  const busy = list.filter((lane) => !lane.done).length
  const phase: TeamPhase = composing
    ? 'composing'
    : busy > 0
      ? 'working'
      : list.length > 0
        ? 'reviewing'
        : 'planning'
  return { phase, lanes: list, busy }
}
