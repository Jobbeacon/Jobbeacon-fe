import { useState } from 'react'
import { ErrorState } from '../../../shared/components/common/ErrorState'
import { LoadingState } from '../../../shared/components/common/LoadingState'
import { fmtNumber } from '../../../shared/utils/admin-format'
import { AgentKpis } from '../components/AgentKpis'
import { ModelTable, ToolTable, ZeroResultTable } from '../components/AgentTables'
import { DailyTurns } from '../components/DailyTurns'
import { RankList } from '../components/RankList'
import { useAgentStats } from '../hooks/useAgentStats'
import { BAD_OUTCOMES, outcomeLabel } from '../utils/agent-stats.format'
import '../agent-stats.css'

const RANGES = [7, 30, 90] as const

// Thống kê sử dụng JobBeacon Agent (chatbot), từ chat_turn_log.
export function AgentStatsPage() {
  const [days, setDays] = useState<number>(30)
  const { data, error, loading, retry } = useAgentStats(days)

  const header = (
    <header className="stage-head">
      <div>
        <h1>Thống kê Agent</h1>
      </div>
      <div className="switch" role="tablist" aria-label="Khoảng thời gian">
        {RANGES.map((range) => (
          <button key={range} type="button" role="tab" aria-selected={days === range} onClick={() => setDays(range)}>
            {range} ngày
          </button>
        ))}
      </div>
    </header>
  )

  if (!data) {
    return (
      <main className="stage">
        {header}
        {error ? <ErrorState message={error} onRetry={retry} /> : <LoadingState label="Đang tải thống kê agent..." />}
      </main>
    )
  }

  const outcomes = Object.entries(data.outcomes).sort(([, a], [, b]) => b - a)
  const limited = data.outcomes.limited ?? 0

  return (
    <main className="stage" aria-busy={loading}>
      {header}
      {limited ? (
        <p className="notice">
          {fmtNumber(limited)} tin nhắn bị chặn vì người dùng đã hết lượt chat trong ngày (CHAT_DAILY_LIMIT).
        </p>
      ) : null}
      {error ? <ErrorState message={error} onRetry={retry} /> : null}
      <div className="stack">
        <section className="sheet">
          <AgentKpis stats={data} />
          <DailyTurns daily={data.daily} />
          {outcomes.length ? (
            <div className="adm-agent-outcomes" aria-label="Kết quả lượt chat">
              {outcomes.map(([outcome, count]) => (
                <span key={outcome} className="pill" data-bad={BAD_OUTCOMES.has(outcome) ? '1' : undefined}>
                  <i />
                  {outcomeLabel(outcome)}: {fmtNumber(count)}
                </span>
              ))}
            </div>
          ) : null}
        </section>
        <section className="sheet split-sheet">
          <ToolTable rows={data.tools} />
          <ModelTable rows={data.models} />
        </section>
        <section className="sheet">
          <div className="sheet-head">
            <h2>Người dùng tìm gì</h2>
          </div>
          <div className="adm-agent-grid">
            <RankList title="Tỉnh/thành" rows={data.searchFilters.provinces} />
            <RankList title="Ngành" rows={data.searchFilters.categories} />
            <RankList title="Kỹ năng" rows={data.searchFilters.skills} />
            <RankList title="Từ khoá" rows={data.searchFilters.keywords} />
          </div>
          <p className="fine">Chỉ tính các lần tìm mới của search_jobs, không tính lần xem trang tiếp theo.</p>
        </section>
        <ZeroResultTable rows={data.zeroResultSearches} />
      </div>
    </main>
  )
}
