import { useEffect, useState } from 'react'
import { ApiError } from '../../../shared/api/api-client'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { getJobSuggestions } from '../api/jobs.api'
import type { JobSuggestions } from '../types/job.types'

const SUGGEST_DEBOUNCE_MS = 200
/** Dưới số ký tự này (sau trim) không gọi API, khớp với BE. */
export const SUGGEST_MIN_QUERY_LENGTH = 2
const SUGGEST_SIZE = 5

type SuggestState = {
  query: string
  data: JobSuggestions | null
  error: string | null
}

const initialState: SuggestState = { query: '', data: null, error: null }

const lower = (value: string) => value.toLocaleLowerCase('vi')

export function useJobSuggestions(input: string) {
  const trimmed = input.trim()
  const query = useDebounce(trimmed, SUGGEST_DEBOUNCE_MS)
  const isQueryable = query.length >= SUGGEST_MIN_QUERY_LENGTH
  const [state, setState] = useState(initialState)

  useEffect(() => {
    if (!isQueryable) return
    // Hủy request cũ để kết quả về muộn không ghi đè kết quả mới.
    const controller = new AbortController()

    void getJobSuggestions(query, SUGGEST_SIZE, controller.signal)
      .then((data) => setState({ query, data, error: null }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setState({
          query,
          data: null,
          error: error instanceof ApiError ? error.message : 'Không thể tải gợi ý.',
        })
      })

    return () => controller.abort()
  }, [query, isQueryable])

  const isActive = trimmed.length >= SUGGEST_MIN_QUERY_LENGTH
  const isCurrent = isActive && query === trimmed && state.query === query
  // Trong lúc chờ query mới, giữ kết quả của query liền trước (gõ tiếp hoặc xoá bớt) để danh sách không nháy.
  const isRelated =
    state.query !== '' && (lower(trimmed).startsWith(lower(state.query)) || lower(state.query).startsWith(lower(trimmed)))

  return {
    data: isCurrent || (isActive && isRelated) ? state.data : null,
    error: isCurrent ? state.error : null,
    // Còn đang chờ debounce hoặc chờ response của query hiện tại.
    isLoading: isActive && !isCurrent,
  }
}
