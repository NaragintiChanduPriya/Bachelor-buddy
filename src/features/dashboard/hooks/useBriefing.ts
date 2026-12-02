import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { briefingService } from '@/lib/api/services/briefing'
import { briefingKeys } from '@/lib/api/queryKeys'
import type { AgentActivity } from '@/types/chat'

/**
 * Today's briefing. The first visit of the day has the agents prepare it (streamed, so the
 * dashboard can show them working); later visits read the stored one. Refresh prepares it again.
 */
export function useBriefing() {
  const queryClient = useQueryClient()
  const [activity, setActivity] = useState<AgentActivity[]>([])
  const today = useQuery({ queryKey: briefingKeys.today(), queryFn: briefingService.today })

  const prepare = useMutation({
    mutationFn: () => {
      setActivity([])
      return briefingService.prepare((item) => setActivity((list) => [...list, item]))
    },
    onSuccess: (briefing) => queryClient.setQueryData(briefingKeys.today(), briefing),
  })

  const { mutate } = prepare
  const started = useRef(false)
  useEffect(() => {
    if (today.data === null && !started.current) {
      started.current = true
      mutate()
    }
  }, [today.data, mutate])

  const preparing = prepare.isPending || (today.data === null && !prepare.isError)
  return {
    briefing: today.data ?? undefined,
    loading: today.isPending,
    preparing,
    activity,
    /** A failure with nothing to show instead (a failed refresh keeps the old briefing). */
    error: today.error ?? (prepare.isError && !today.data ? prepare.error : null),
    refreshFailed: prepare.isError && Boolean(today.data),
    refresh: () => mutate(),
    retry: () => (today.isError ? void today.refetch() : mutate()),
  }
}
