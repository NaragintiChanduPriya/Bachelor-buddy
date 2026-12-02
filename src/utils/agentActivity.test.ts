import { describe, expect, it } from 'vitest'
import type { AgentActivity, AgentActivityEvent, AgentName } from '@/types/chat'
import { summarizeActivity } from './agentActivity'

function step(
  event: AgentActivityEvent,
  agent: AgentName,
  extra: Partial<AgentActivity> = {},
): AgentActivity {
  return { event, agent, task: null, tool: null, step: null, ...extra }
}

describe('summarizeActivity', () => {
  it('starts out planning', () => {
    expect(summarizeActivity([step('thinking', 'concierge')])).toEqual({
      phase: 'planning',
      lanes: [],
      busy: 0,
    })
  })

  it('shows agents working in parallel, each with its task and steps', () => {
    const progress = summarizeActivity([
      step('thinking', 'concierge'),
      step('agent_started', 'shopping', { task: 'Formal shoes under ₹1,800' }),
      step('agent_started', 'deals', { task: 'Card offers on shoes' }),
      step('tool_called', 'shopping', { tool: 'search_products', step: 'Comparing prices…' }),
      step('tool_called', 'shopping', { tool: 'search_products', step: 'Comparing prices…' }),
      step('agent_finished', 'deals'),
    ])
    expect(progress.phase).toBe('working')
    expect(progress.busy).toBe(1)
    expect(progress.lanes).toEqual([
      {
        agent: 'shopping',
        task: 'Formal shoes under ₹1,800',
        steps: ['Comparing prices…'],
        done: false,
      },
      { agent: 'deals', task: 'Card offers on shoes', steps: [], done: true },
    ])
  })

  it('reviews once every agent is done, then composes', () => {
    const base = [
      step('thinking', 'concierge'),
      step('agent_started', 'budget'),
      step('agent_finished', 'budget'),
    ]
    expect(summarizeActivity(base).phase).toBe('reviewing')
    expect(summarizeActivity([...base, step('thinking', 'concierge')]).phase).toBe('reviewing')
    expect(summarizeActivity([...base, step('composing', 'concierge')]).phase).toBe('composing')
  })

  it('treats tool-only lanes (direct tools mode) as done when Buddy thinks again', () => {
    const progress = summarizeActivity([
      step('thinking', 'concierge'),
      step('tool_called', 'deals', { tool: 'find_offers', step: 'Finding offers…' }),
      step('thinking', 'concierge'),
    ])
    expect(progress.lanes[0]).toMatchObject({ agent: 'deals', done: true })
    expect(progress.phase).toBe('reviewing')
  })
})
