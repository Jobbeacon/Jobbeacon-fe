import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../../shared/api/api-client'
import { getAgentStats } from '../api/agent-stats.api'
import type { AgentStats } from '../types/agent-stats.types'

type State = {
  requestKey: string | null
  data: AgentStats | null
  error: string | null
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

// Tải thống kê agent theo số ngày; đổi số ngày thì giữ số liệu cũ trên màn hình đến khi có số mới.
export function useAgentStats(days: number) {
  const [state, setState] = useState<State>({ requestKey: null, data: null, error: null })
  const [version, setVersion] = useState(0)
  const requestKey = `${days}:${version}`

  useEffect(() => {
    const controller = new AbortController()
    getAgentStats(days, controller.signal)
      .then((data) => setState({ requestKey, data, error: null }))
      .catch((error: unknown) => {
        if (isAbort(error)) {
          return
        }
        const message = error instanceof ApiError ? error.message : 'Không tải được thống kê agent.'
        setState((current) => ({ requestKey, data: current.data, error: message }))
      })
    return () => controller.abort()
  }, [days, requestKey])

  const retry = useCallback(() => setVersion((current) => current + 1), [])

  return {
    data: state.data,
    error: state.requestKey === requestKey ? state.error : null,
    loading: state.requestKey !== requestKey,
    retry,
  }
}
