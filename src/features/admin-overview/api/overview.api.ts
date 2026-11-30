import { backendService } from '../../../shared/api/backend.service'
import { camelizeKeys, toQuery, unwrap } from '../../../shared/api/case'
import type { ApiEnvelope } from '../../../shared/api/case'
import type { Overview } from '../types/overview.types'

export async function getOverview(days: number, signal?: AbortSignal) {
  const response = await backendService.get<ApiEnvelope<unknown>>(`/admin/overview${toQuery({ days })}`, { signal })
  const data = camelizeKeys<Overview>(unwrap(response))
  // Phòng thủ khi backend thiếu mảng.
  return {
    ...data,
    sources: data.sources ?? [],
    daily: data.daily ?? [],
    monthly: data.monthly ?? [],
    hours: data.hours ?? [],
    quietSources: data.quietSources ?? [],
    recent: data.recent ?? [],
  } satisfies Overview
}
