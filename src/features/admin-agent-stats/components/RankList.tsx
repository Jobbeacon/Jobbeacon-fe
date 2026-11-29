import { fmtNumber } from '../../../shared/utils/admin-format'
import type { ValueCount } from '../types/agent-stats.types'

type RankListProps = {
  title: string
  rows: ValueCount[]
}

// Top giá trị kèm thanh ngang tỉ lệ với giá trị đứng đầu.
export function RankList({ title, rows }: RankListProps) {
  const top = rows[0]?.count ?? 0
  return (
    <div>
      <h3>{title}</h3>
      {rows.length ? (
        <ol className="adm-agent-rank">
          {rows.map((row) => (
            <li key={row.value}>
              <span title={row.value}>{row.value}</span>
              <b>{fmtNumber(row.count)}</b>
              <span className="bar" aria-hidden="true">
                <i style={{ width: `${top ? (row.count / top) * 100 : 0}%` }} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="unwired">Chưa có dữ liệu.</p>
      )}
    </div>
  )
}
