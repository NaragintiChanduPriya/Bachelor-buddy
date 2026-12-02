import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { BriefingCard, type BriefingCardProps } from './BriefingCard'
import type { Briefing } from '@/types/briefing'

const briefing: Briefing = {
  id: 'brief_001',
  date: '2026-11-15',
  headline: 'Keep an eye on shopping: 72% used',
  points: [
    { agent: 'budget', text: 'Shopping is at 72% with ₹700 left.' },
    { agent: 'savings', text: "You've saved ₹2,730 so far." },
  ],
  cards: [],
  agentsUsed: ['concierge', 'budget', 'savings'],
  suggestedFollowUps: ['Where is my money going?'],
  createdAt: '2026-11-15T03:35:00.000Z',
}

function props(overrides: Partial<BriefingCardProps> = {}): BriefingCardProps {
  return {
    briefing,
    loading: false,
    preparing: false,
    activity: [],
    error: null,
    refreshFailed: false,
    onRefresh: vi.fn(),
    onRetry: vi.fn(),
    onAsk: vi.fn(),
    ...overrides,
  }
}

describe('BriefingCard', () => {
  it('shows the headline, one point per agent and who prepared it', () => {
    renderWithProviders(<BriefingCard {...props()} />)
    expect(screen.getByRole('heading', { name: "Today's briefing" })).toBeVisible()
    expect(screen.getByText('Keep an eye on shopping: 72% used')).toBeVisible()
    expect(screen.getByText('Shopping is at 72% with ₹700 left.')).toBeVisible()
    expect(screen.getByText("You've saved ₹2,730 so far.")).toBeVisible()
    expect(screen.getByText(/Prepared by your agents at/)).toBeVisible()
    expect(screen.getByText('Agents involved:')).toBeVisible()
  })

  it('asks Buddy a suggested question and refreshes on request', async () => {
    const onAsk = vi.fn()
    const onRefresh = vi.fn()
    renderWithProviders(<BriefingCard {...props({ onAsk, onRefresh })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Where is my money going?' }))
    expect(onAsk).toHaveBeenCalledWith('Where is my money going?')
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(onRefresh).toHaveBeenCalledOnce()
  })

  it('shows the agents at work while preparing', () => {
    renderWithProviders(
      <BriefingCard
        {...props({
          briefing: undefined,
          preparing: true,
          activity: [
            { event: 'thinking', agent: 'concierge', task: null, tool: null, step: null },
            { event: 'agent_started', agent: 'budget', task: null, tool: null, step: null },
            { event: 'agent_started', agent: 'savings', task: null, tool: null, step: null },
          ],
        })}
      />,
    )
    expect(screen.getByRole('status', { name: 'Your agents are working' })).toBeVisible()
    expect(screen.getByText('2 agents are working in parallel…')).toBeVisible()
    expect(screen.getByText('Budget agent')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled()
  })

  it('keeps the earlier briefing when a refresh fails', () => {
    renderWithProviders(<BriefingCard {...props({ refreshFailed: true })} />)
    expect(screen.getByText('Keep an eye on shopping: 72% used')).toBeVisible()
    expect(screen.getByRole('alert')).toHaveTextContent("Refreshing didn't work")
  })
})
