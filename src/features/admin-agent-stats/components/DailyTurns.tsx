import type { CSSProperties } from 'react'
import { fmtNumber } from '../../../shared/utils/admin-format'
import type { AgentDayStat } from '../types/agent-stats.types'
import { dayLabel } from '../utils/agent-stats.format'

// Số lượt chat theo ngày: phần đỏ là lượt lỗi/không trả lời được.
export function DailyTurns({ daily }: { daily: AgentDayStat[] }) {
  const peak = Math.max(0, ...daily.map((day) => day.turns))
  const busiest = daily.reduce<AgentDayStat | null>((best, day) => (!best || day.turns > best.turns ? day : best), null)
  // Nhãn trục x thưa dần khi nhiều ngày.
  const every = daily.length > 45 ? 14 : daily.length > 14 ? 7 : 1

  return (
    <div className="split-pane">
      <div className="chart-tools">
        <h2>Lượt chat theo ngày</h2>
        <div className="adm-agent-legend">
          <span>
            <i style={{ background: 'var(--blue)' }} />
            Trả lời được
          </span>
          <span>
            <i style={{ background: 'var(--danger)' }} />
            Lỗi / không trả lời được
          </span>
        </div>
      </div>
      <div className="adm-agent-days" style={{ '--adm-agent-days': daily.length || 1 } as CSSProperties}>
        {daily.map((day) => {
          const failed = Math.min(day.failedTurns, day.turns)
          const label = `${dayLabel(day.date)}: ${fmtNumber(day.turns)} lượt, ${fmtNumber(day.users)} người dùng, ${fmtNumber(failed)} lỗi`
          const height = (value: number) => `${peak ? (value / peak) * 100 : 0}%`
          return (
            <div
              key={day.date}
              className="adm-agent-day"
              data-empty={day.turns ? undefined : '1'}
              title={label}
              tabIndex={0}
              role="img"
              aria-label={label}
            >
              {failed ? <span className="bad" style={{ height: height(failed) }} /> : null}
              <span className="ok" style={day.turns ? { height: height(day.turns - failed) } : undefined} />
            </div>
          )
        })}
      </div>
      <div className="adm-agent-day-labels" style={{ '--adm-agent-days': daily.length || 1 } as CSSProperties}>
        {daily.map((day, index) => (
          <span key={day.date}>{index % every === 0 ? dayLabel(day.date) : ''}</span>
        ))}
      </div>
      <p className="fine">
        {busiest && busiest.turns
          ? `Nhiều nhất ${dayLabel(busiest.date)} với ${fmtNumber(busiest.turns)} lượt của ${fmtNumber(busiest.users)} người dùng.`
          : 'Chưa có lượt chat nào trong khoảng này.'}
      </p>
    </div>
  )
}
