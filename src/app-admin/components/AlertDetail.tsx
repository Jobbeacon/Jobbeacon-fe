import { AlertTriangle, CheckCircle2, Copy, ExternalLink, LayoutDashboard, OctagonAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { dashboardForService, getGrafanaUrl } from '../../features/admin-monitoring/api/monitoring.api'
import { Dialog, useToast } from '../../shared/components/admin'
import { formatRelativeTime } from '../../shared/utils/date'
import type { AdminAlert, AlertLogs } from '../utils/admin-alert'
import { alertGuide, alertStateLabel, alertTone, visibleLabels } from '../utils/admin-alert'

type AlertDetailProps = {
  alert: AdminAlert | null
  onClose: () => void
}

// Drawer chi tiết một cảnh báo hệ thống: chuyện gì, ở đâu, từ lúc nào, nên xử lý thế nào và mở đúng chỗ để điều tra.
export function AlertDetail({ alert, onClose }: AlertDetailProps) {
  return (
    <Dialog open={Boolean(alert)} onClose={onClose} className="drawer wide" labelledBy="alert-heading" resizeKey="alert">
      {alert ? <AlertDetailBody alert={alert} onClose={onClose} /> : null}
    </Dialog>
  )
}

const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTimeFormat.format(date)
}

function formatDuration(fromIso: string, toIso: string | null) {
  const ms = (toIso ? new Date(toIso).getTime() : Date.now()) - new Date(fromIso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return null
  const minutes = Math.round(ms / 60000)
  if (minutes < 1) return 'dưới 1 phút'
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} giờ ${rest} phút` : `${hours} giờ`
}

function AlertDetailBody({ alert, onClose }: { alert: AdminAlert; onClose: () => void }) {
  const navigate = useNavigate()
  const grafanaUrl = getGrafanaUrl()
  const tone = alertTone(alert)
  const Icon = tone === 'good' ? CheckCircle2 : tone === 'danger' ? OctagonAlert : AlertTriangle
  const guide = alertGuide(alert)
  // Tab của service nếu có, không thì tab Hệ thống.
  const dashboard = dashboardForService(guide.dashboard)
  const duration = alert.startsAt ? formatDuration(alert.startsAt, alert.endsAt) : null
  const labels = visibleLabels(alert)

  const openDashboard = () => {
    onClose()
    navigate(`/monitoring?dashboard=${dashboard.key}`)
  }

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <div className="drawer-bar">
        <div>
          <span className={`alert-detail__state alert-detail__state--${tone}`}>
            <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
            {alertStateLabel(alert)}
          </span>
          <h2 id="alert-heading">{alert.summary}</h2>
          <p className="fine">{alert.alertName}</p>
        </div>
      </div>

      <div className="drawer-body">
        {alert.description ? <p className="alert-detail__desc">{alert.description}</p> : null}

        <dl className="alert-detail__facts">
          {alert.service ? (
            <>
              <dt>Service</dt>
              <dd><code>{alert.service}</code></dd>
            </>
          ) : null}
          <dt>Mức độ</dt>
          <dd>{alert.severity === 'critical' ? 'Nghiêm trọng' : 'Cảnh báo'}</dd>
          {alert.startsAt ? (
            <>
              <dt>Bắt đầu</dt>
              <dd>{formatDateTime(alert.startsAt)}</dd>
            </>
          ) : null}
          {alert.endsAt ? (
            <>
              <dt>Khôi phục</dt>
              <dd>{formatDateTime(alert.endsAt)}</dd>
            </>
          ) : null}
          {duration ? (
            <>
              <dt>{alert.resolved ? 'Kéo dài' : 'Đã kéo dài'}</dt>
              <dd>{alert.resolved ? duration : `${duration} (chưa khôi phục)`}</dd>
            </>
          ) : null}
          <dt>Nhận lúc</dt>
          <dd>{formatRelativeTime(alert.createdAt)}</dd>
        </dl>

        {alert.resolved ? (
          <p className="notice">Sự cố này đã tự khôi phục. Vẫn nên xem log quanh thời điểm trên để biết nguyên nhân.</p>
        ) : null}

        <AlertLogSection logs={alert.logs} resolved={alert.resolved} />

        <div>
          <p className="block-title">Cách xử lý gợi ý</p>
          <ol className="alert-detail__steps">
            {guide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="alert-detail__links">
          <button type="button" className="btn ghost" onClick={openDashboard}>
            <LayoutDashboard aria-hidden="true" strokeWidth={1.8} />
            Dashboard {dashboard.title}
          </button>
          {alert.sourceUrl ? (
            <a className="btn ghost" href={alert.sourceUrl} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" strokeWidth={1.8} />
              Xem rule trên Grafana
            </a>
          ) : null}
        </div>
        {!grafanaUrl ? (
          <p className="fine">Chưa cấu hình VITE_GRAFANA_URL nên trang Giám sát không hiển thị được dashboard.</p>
        ) : null}

        {labels.length > 0 ? (
          <div>
            <p className="block-title">Nhãn kỹ thuật</p>
            <dl className="alert-detail__facts alert-detail__facts--mono">
              {labels.map(([key, value]) => (
                <div key={key} className="alert-detail__row">
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>

      <div className="drawer-actions">
        <button className="btn ghost" type="button" onClick={onClose}>
          Đóng
        </button>
      </div>
    </form>
  )
}

const timeFormat = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function formatTime(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : timeFormat.format(date)
}

// Log của service lúc xảy ra sự cố, notification-service lấy từ Loki và lưu cùng cảnh báo: đọc được ngay tại đây,
// kể cả khi Loki đã xoá log cũ.
function AlertLogSection({ logs, resolved }: { logs: AlertLogs | null; resolved: boolean }) {
  const toast = useToast()

  let summary: string
  if (!logs) {
    summary = 'Cảnh báo này nhận trước khi hệ thống lưu log kèm cảnh báo.'
  } else if (logs.status === 'ok') {
    // Khoảng log: từ 15 phút trước khi sự cố bắt đầu tới lúc khôi phục (đã khôi phục) hoặc lúc nhận cảnh báo.
    const range = logs.from ? ` từ ${formatTime(logs.from)} đến ${formatTime(logs.to)}` : ''
    const when = resolved ? ' trong lúc sự cố (trước khi khôi phục)' : ''
    summary =
      logs.kind === 'error'
        ? `${logs.lines.length} dòng log ERROR của ${logs.service}${when}${range}.`
        : `${logs.service} không ghi log ERROR nào${when}${range}; đây là ${logs.lines.length} dòng log gần nhất.`
  } else if (logs.status === 'empty') {
    summary = `${logs.service ?? 'Service'} không ghi dòng log nào từ ${formatTime(logs.from)} đến ${formatTime(logs.to)} (có thể đã dừng hẳn).`
  } else if (logs.status === 'no_service') {
    summary = 'Cảnh báo này không gắn với service nào (ví dụ cảnh báo ổ đĩa) nên không có log.'
  } else if (logs.status === 'disabled') {
    summary = 'Chưa bật lưu log kèm cảnh báo (LOKI_QUERY_URL của notification-service đang trống).'
  } else {
    summary = 'Không đọc được log từ Loki lúc nhận cảnh báo.'
  }

  const lines = logs?.status === 'ok' ? logs.lines : []
  const copyAll = () => {
    const content = lines.map((item) => item.line).join('\n')
    navigator.clipboard.writeText(content).then(
      () => toast('Đã sao chép log.'),
      () => toast('Không sao chép được. Hãy chọn và sao chép thủ công.'),
    )
  }

  return (
    <div>
      <div className="alert-logs__head">
        <p className="block-title">{resolved ? 'Log trong lúc sự cố' : 'Log lúc xảy ra sự cố'}</p>
        {lines.length > 0 ? (
          <button type="button" className="btn ghost xs" onClick={copyAll}>
            <Copy aria-hidden="true" size={14} strokeWidth={1.8} />
            Sao chép
          </button>
        ) : null}
      </div>
      <p className="fine">{summary}</p>
      {lines.length > 0 ? (
        <ol className="alert-logs">
          {lines.map((item, index) => {
            const [first, ...rest] = item.line.split('\n')
            return (
              <li key={`${item.ts}-${index}`} className={/ ERROR +\[/.test(first) ? 'alert-logs__line is-error' : 'alert-logs__line'}>
                {rest.length > 0 ? (
                  <details>
                    <summary>
                      <code>{first}</code>
                    </summary>
                    <pre>{rest.join('\n')}</pre>
                  </details>
                ) : (
                  <code>{first}</code>
                )}
              </li>
            )
          })}
        </ol>
      ) : null}
    </div>
  )
}
