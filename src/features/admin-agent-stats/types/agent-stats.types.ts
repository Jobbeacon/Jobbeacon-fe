// Thống kê JobBeacon Agent: GET /jobbeacon-be/api/v1/admin/chat-stats?days=N (đã camelize).

export type AgentSummary = {
  turns: number
  users: number
  // Lượt lỗi hoặc trả câu mặc định (fallback).
  failedTurns: number
  toolCalls: number
  avgLatencyMs: number | null
  p95LatencyMs: number | null
  promptTokens: number
  outputTokens: number
  // Link bị bỏ khỏi câu trả lời vì không có trong kết quả tool.
  ungroundedLinks: number
  turnsWithUngroundedLinks: number
}

export type AgentDayStat = {
  date: string
  turns: number
  users: number
  failedTurns: number
}

export type AgentToolStat = {
  name: string
  calls: number
  failures: number
  // Lần search_jobs không ra tin nào.
  zeroResults: number
}

export type AgentModelStat = {
  model: string
  turns: number
  avgLatencyMs: number
  avgPromptTokens: number
  avgOutputTokens: number
}

export type ValueCount = {
  value: string
  count: number
}

export type AgentSearchFilters = {
  provinces: ValueCount[]
  categories: ValueCount[]
  skills: ValueCount[]
  keywords: ValueCount[]
}

export type ZeroResultSearch = {
  // Tham số search_jobs, đã bỏ page/size/sortBy.
  filters: Record<string, unknown>
  count: number
  lastAt: string | null
}

export type AgentStats = {
  today: string
  days: number
  summary: AgentSummary
  // ok / fallback / error / cancelled / busy / discarded / limited → số lượt.
  outcomes: Record<string, number>
  daily: AgentDayStat[]
  tools: AgentToolStat[]
  models: AgentModelStat[]
  searchFilters: AgentSearchFilters
  zeroResultSearches: ZeroResultSearch[]
}
