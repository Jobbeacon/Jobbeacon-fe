import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../../shared/api/api-client'
import { getJobMatch } from '../api/job-assistant.api'
import type { JobMatch } from '../types/job-assistant.types'

export type AssistantError = {
  /** cv_required: the user has no CV yet, which the panel answers with an upload link rather than an error. */
  kind: 'cv_required' | 'other'
  message: string
}

function toAssistantError(error: unknown): AssistantError {
  if (error instanceof ApiError && error.code === 'cv_required') {
    return { kind: 'cv_required', message: error.message }
  }
  if (error instanceof ApiError) {
    return { kind: 'other', message: error.message }
  }
  return { kind: 'other', message: 'Không thể kết nối trợ lý AI. Vui lòng thử lại.' }
}

/** The CV-job match, loaded as soon as a signed-in user opens the job. */
export function useJobMatch(jobId: string, enabled: boolean) {
  const [state, setState] = useState<{ key: string | null; match: JobMatch | null; error: AssistantError | null }>({
    key: null,
    match: null,
    error: null,
  })
  const key = enabled ? jobId : null

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    void getJobMatch(key, controller.signal)
      .then((match) => setState({ key, match, error: null }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setState({ key, match: null, error: toAssistantError(error) })
      })
    return () => controller.abort()
  }, [key])

  const isCurrent = state.key === key
  return {
    match: isCurrent ? state.match : null,
    error: isCurrent ? state.error : null,
    isLoading: Boolean(key) && !isCurrent,
  }
}

/**
 * One assistant tool (interview questions, CV review): generated on demand, since each run calls Gemini. Switching to
 * another job clears it.
 */
export function useAssistantTool<T>(jobId: string, fetcher: (jobId: string, refresh: boolean) => Promise<T>) {
  const [state, setState] = useState<{ jobId: string; data: T | null; error: AssistantError | null }>({
    jobId,
    data: null,
    error: null,
  })
  // The job whose request is in flight: a late answer for a job the user has left is dropped.
  const [loadingJob, setLoadingJob] = useState<string | null>(null)
  const latestJob = useRef(jobId)

  useEffect(() => {
    latestJob.current = jobId
  }, [jobId])

  const run = useCallback(
    async (refresh = false) => {
      const requestedJob = jobId
      setLoadingJob(requestedJob)
      try {
        const data = await fetcher(requestedJob, refresh)
        if (latestJob.current === requestedJob) setState({ jobId: requestedJob, data, error: null })
      } catch (error) {
        if (latestJob.current === requestedJob) {
          setState((current) => ({
            jobId: requestedJob,
            data: current.jobId === requestedJob ? current.data : null,
            error: toAssistantError(error),
          }))
        }
      } finally {
        setLoadingJob((current) => (current === requestedJob ? null : current))
      }
    },
    [fetcher, jobId],
  )

  const isCurrent = state.jobId === jobId
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : null,
    isLoading: loadingJob === jobId,
    run,
  }
}
