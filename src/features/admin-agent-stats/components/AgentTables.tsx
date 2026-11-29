import { fmtNumber, stamp } from '../../../shared/utils/admin-format'
import type { AgentModelStat, AgentToolStat, ZeroResultSearch } from '../types/agent-stats.types'
import { compact, describeFilters, duration, percent, toolLabel } from '../utils/agent-stats.format'

// Số lần gọi và tỉ lệ lỗi theo từng tool.
export function ToolTable({ rows }: { rows: AgentToolStat[] }) {
  return (
    <div className="split-pane">
      <h2>Tool</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tool</th>
              <th className="adm-agent-num">Lần gọi</th>
              <th className="adm-agent-num">Lỗi</th>
              <th className="adm-agent-num">Không ra kết quả</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row.name}>
                  <td>
                    {toolLabel(row.name)}
                    <span className="sub">{row.name}</span>
                  </td>
                  <td className="adm-agent-num">{fmtNumber(row.calls)}</td>
                  <td className="adm-agent-num">
                    {fmtNumber(row.failures)} <span className="sub">{percent(row.failures, row.calls)}</span>
                  </td>
                  <td className="adm-agent-num">
                    {row.name === 'search_jobs' ? (
                      <>
                        {fmtNumber(row.zeroResults)} <span className="sub">{percent(row.zeroResults, row.calls)}</span>
                      </>
                    ) : (
                      <span className="empty">—</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty" colSpan={4}>
                  Chưa có lần gọi tool nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Độ trễ và token trung bình theo model đã trả lời (có danh sách model dự phòng).
export function ModelTable({ rows }: { rows: AgentModelStat[] }) {
  return (
    <div className="split-pane">
      <h2>Model</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Model</th>
              <th className="adm-agent-num">Lượt</th>
              <th className="adm-agent-num">Độ trễ TB</th>
              <th className="adm-agent-num">Token TB (vào / ra)</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row.model}>
                  <td>{row.model}</td>
                  <td className="adm-agent-num">{fmtNumber(row.turns)}</td>
                  <td className="adm-agent-num">{duration(row.avgLatencyMs)}</td>
                  <td className="adm-agent-num">
                    {compact(row.avgPromptTokens)} / {compact(row.avgOutputTokens)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty" colSpan={4}>
                  Chưa có lượt nào gọi tới model.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="fine">Model đầu danh sách dự phòng bị lỗi hoặc hết quota thì lượt chạy bằng model sau.</p>
    </div>
  )
}

// Lần tìm không ra tin nào, gộp theo bộ lọc: nhu cầu mà dữ liệu crawl chưa đáp ứng.
export function ZeroResultTable({ rows }: { rows: ZeroResultSearch[] }) {
  return (
    <section className="sheet">
      <div className="sheet-head">
        <h2>Tìm không ra kết quả</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Bộ lọc</th>
              <th className="adm-agent-num adm-agent-fit">Số lần</th>
              <th className="adm-agent-fit">Gần nhất</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => {
                const key = JSON.stringify(row.filters)
                return (
                  <tr key={key}>
                    <td>{describeFilters(row.filters)}</td>
                    <td className="adm-agent-num">{fmtNumber(row.count)}</td>
                    <td className="when">{stamp(row.lastAt)}</td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td className="empty" colSpan={3}>
                  Không có lần tìm nào trả về 0 kết quả.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="fine">
        Gộp các lần tìm cùng bộ lọc (bỏ qua trang và cách sắp xếp). Hay gặp thì nên bổ sung nguồn crawl cho loại việc
        đó.
      </p>
    </section>
  )
}
