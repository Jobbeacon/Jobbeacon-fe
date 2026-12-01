import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../../shared/api/api-client'
import { getJobMap } from '../api/jobs.api'
import type { JobMapResult, JobSearchParams } from '../types/job.types'

type JobMapState = {
  requestKey: string | null
  /** Key của truy vấn đã sinh ra `result`; giữ nguyên khi lỗi để bản đồ không fit lại/đóng popup. */
  dataKey: string | null
  result: JobMapResult
  error: string | null
}

const emptyResult: JobMapResult = { points: [], totalInView: 0, withoutLocation: 0 }

const initialState: JobMapState = {
  requestKey: null,
  dataKey: null,
  result: emptyResult,
  error: null,
}

function getJobMapError(error: unknown) {
  if (error instanceof ApiError) {
    return error.message
  }

  return 'Không thể tải bản đồ việc làm. Vui lòng thử lại.'
}

/** Ghim bản đồ theo cùng bộ lọc với danh sách; chỉ gọi API khi `enabled` (đang ở chế độ bản đồ). */
export function useJobMap(params: JobSearchParams, enabled: boolean) {
  const [state, setState] = useState(initialState)
  const [requestVersion, setRequestVersion] = useState(0)
  // BE bỏ qua page/size/sort_by nên loại khỏi key để đổi trang không tải lại bản đồ.
  const filters: Partial<JobSearchParams> = { ...params }
  delete filters.page
  delete filters.size
  delete filters.sortBy
  const requestKey = enabled ? JSON.stringify({ ...filters, requestVersion }) : null

  useEffect(() => {
    if (!requestKey) return
    const controller = new AbortController()
    const query = JSON.parse(requestKey) as JobSearchParams & { requestVersion?: number }
    delete query.requestVersion

    void getJobMap(query, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setState({ requestKey, dataKey: requestKey, result, error: null })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
          return
        }
        setState((current) => ({
          requestKey,
          dataKey: current.dataKey,
          result: current.result,
          error: getJobMapError(error),
        }))
      })

    return () => controller.abort()
  }, [requestKey])

  const retry = useCallback(() => {
    setRequestVersion((current) => current + 1)
  }, [])

  const isCurrent = requestKey !== null && state.requestKey === requestKey
  return {
    points: state.result.points,
    totalInView: state.result.totalInView,
    withoutLocation: state.result.withoutLocation,
    /** Key của truy vấn đã sinh ra `points` (null khi chưa có dữ liệu). */
    dataKey: state.dataKey,
    error: isCurrent ? state.error : null,
    isLoading: requestKey !== null && !isCurrent,
    retry,
  }
}
