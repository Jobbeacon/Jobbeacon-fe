import { fmtNumber } from '../../../shared/utils/admin-format'
import type { AgentStats } from '../types/agent-stats.types'
import { compact, duration, percent } from '../utils/agent-stats.format'

type Kpi = { label: string; value: string; note: string; warn?: boolean }

// Dải chỉ số chính của agent trong khung đang xem.
export function AgentKpis({ stats }: { stats: AgentStats }) {
  const { summary, outcomes } = stats
  const limited = outcomes.limited ?? 0
  // Lượt bị chặn do hết lượt không gọi Gemini, nên không tính vào tỉ lệ lỗi.
  const answered = summary.turns - limited
  const failedShare = answered ? summary.failedTurns / answered : 0

  const kpis: Kpi[] = [
    {
      label: `Lượt chat · ${stats.days} ngày`,
      value: fmtNumber(summary.turns),
      note: `${fmtNumber(summary.users)} người dùng · ${fmtNumber(summary.toolCalls)} lần gọi tool`,
    },
    {
      label: 'Tỉ lệ lỗi',
      value: percent(summary.failedTurns, answered),
      note: `${fmtNumber(summary.failedTurns)} lượt lỗi hoặc không trả lời được`,
      warn: failedShare >= 0.05,
    },
    {
      label: 'Độ trễ',
      value: duration(summary.avgLatencyMs),
      note: `p95 ${duration(summary.p95LatencyMs)}`,
    },
    {
      label: 'Token',
      value: compact(summary.promptTokens + summary.outputTokens),
      note: `${compact(summary.promptTokens)} vào · ${compact(summary.outputTokens)} ra`,
    },
    {
      label: 'Link bịa bị chặn',
      value: fmtNumber(summary.ungroundedLinks),
      note: summary.turnsWithUngroundedLinks
        ? `Trong ${fmtNumber(summary.turnsWithUngroundedLinks)} lượt (${percent(summary.turnsWithUngroundedLinks, answered)})`
        : 'Không có lượt nào',
      warn: summary.ungroundedLinks > 0,
    },
  ]

  return (
    <div className="metric-band adm-agent-kpis" aria-label="Chỉ số agent">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="metric" data-warn={kpi.warn ? '1' : undefined}>
          <span>{kpi.label}</span>
          <strong>{kpi.value}</strong>
          <small>{kpi.note}</small>
        </div>
      ))}
    </div>
  )
}
