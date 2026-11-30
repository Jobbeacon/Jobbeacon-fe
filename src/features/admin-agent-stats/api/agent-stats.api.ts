import { apiClient } from '../../../shared/api/api-client'
import { toQuery, unwrap } from '../../../shared/api/case'
import type { ApiEnvelope } from '../../../shared/api/case'
import type {
  AgentDayStat,
  AgentModelStat,
  AgentStats,
  AgentSummary,
  AgentToolStat,
  ValueCount,
  ZeroResultSearch,
} from '../types/agent-stats.types'

// Map tay thay cho camelizeKeys: outcomes và filters là map có key do dữ liệu quyết định, không được đổi tên.
type ValueCountDto = { value: string; count: number }

type AgentStatsDto = {
  today: string
  days: number
  summary: {
    turns: number
    users: number
    failed_turns: number
    tool_calls: number
    avg_latency_ms: number | null
    p95_latency_ms: number | null
    prompt_tokens: number
    output_tokens: number
    ungrounded_links?: number
    turns_with_ungrounded_links?: number
  } | null
  outcomes: Record<string, number> | null
  daily: { date: string; turns: number; users: number; failed_turns: number }[] | null
  tools: { name: string; calls: number; failures: number; zero_results: number }[] | null
  models: {
    model: string
    turns: number
    avg_latency_ms: number
    avg_prompt_tokens: number
    avg_output_tokens: number
  }[] | null
  search_filters: {
    provinces: ValueCountDto[] | null
    categories: ValueCountDto[] | null
    skills: ValueCountDto[] | null
    keywords: ValueCountDto[] | null
  } | null
  zero_result_searches: { filters: Record<string, unknown> | null; count: number; last_at: string | null }[] | null
}

const EMPTY_SUMMARY: AgentSummary = {
  turns: 0,
  users: 0,
  failedTurns: 0,
  toolCalls: 0,
  avgLatencyMs: null,
  p95LatencyMs: null,
  promptTokens: 0,
  outputTokens: 0,
  ungroundedLinks: 0,
  turnsWithUngroundedLinks: 0,
}

function toSummary(dto: AgentStatsDto['summary']): AgentSummary {
  if (!dto) return EMPTY_SUMMARY
  return {
    turns: dto.turns,
    users: dto.users,
    failedTurns: dto.failed_turns,
    toolCalls: dto.tool_calls,
    avgLatencyMs: dto.avg_latency_ms,
    p95LatencyMs: dto.p95_latency_ms,
    promptTokens: dto.prompt_tokens,
    outputTokens: dto.output_tokens,
    ungroundedLinks: dto.ungrounded_links ?? 0,
    turnsWithUngroundedLinks: dto.turns_with_ungrounded_links ?? 0,
  }
}

const values = (rows: ValueCountDto[] | null | undefined): ValueCount[] => rows ?? []

export async function getAgentStats(days: number, signal?: AbortSignal): Promise<AgentStats> {
  const response = await apiClient.get<ApiEnvelope<AgentStatsDto>>(
    `/jobbeacon-be/api/v1/admin/chat-stats${toQuery({ days })}`,
    { signal },
  )
  const data = unwrap(response)
  return {
    today: data.today,
    days: data.days,
    summary: toSummary(data.summary),
    outcomes: data.outcomes ?? {},
    daily: (data.daily ?? []).map(
      (row): AgentDayStat => ({ date: row.date, turns: row.turns, users: row.users, failedTurns: row.failed_turns }),
    ),
    tools: (data.tools ?? []).map(
      (row): AgentToolStat => ({
        name: row.name,
        calls: row.calls,
        failures: row.failures,
        zeroResults: row.zero_results,
      }),
    ),
    models: (data.models ?? []).map(
      (row): AgentModelStat => ({
        model: row.model,
        turns: row.turns,
        avgLatencyMs: row.avg_latency_ms,
        avgPromptTokens: row.avg_prompt_tokens,
        avgOutputTokens: row.avg_output_tokens,
      }),
    ),
    searchFilters: {
      provinces: values(data.search_filters?.provinces),
      categories: values(data.search_filters?.categories),
      skills: values(data.search_filters?.skills),
      keywords: values(data.search_filters?.keywords),
    },
    zeroResultSearches: (data.zero_result_searches ?? []).map(
      (row): ZeroResultSearch => ({ filters: row.filters ?? {}, count: row.count, lastAt: row.last_at }),
    ),
  }
}
