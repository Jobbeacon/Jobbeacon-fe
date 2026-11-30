import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowUpRight, Bell, CheckCircle2, OctagonAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useNotificationsContext } from '../../features/notifications/hooks/useNotificationsContext'
import type { AppNotification } from '../../features/notifications/types/notification.types'
import { useToast } from '../../shared/components/admin'
import { formatRelativeTime } from '../../shared/utils/date'
import type { AdminAlert } from '../utils/admin-alert'
import { alertStateLabel, alertTone, isAdminAlert, toAdminAlert } from '../utils/admin-alert'
import { AlertDetail } from './AlertDetail'

// Chuông cảnh báo hệ thống ở chân sidebar: số chưa đọc, danh sách mới nhất, cập nhật realtime qua SSE.
// Cảnh báo mới (đang xảy ra) đến khi trang đang mở còn hiện toast.
export function AlertBell() {
  const { items, unreadCount, isLoading, error, notSynced, refresh, markRead, markAllRead } = useNotificationsContext()
  const [open, setOpen] = useState(false)
  // Cảnh báo đang xem chi tiết (drawer): mô tả, thời gian, cách xử lý, link dashboard / log.
  const [selected, setSelected] = useState<AdminAlert | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const toast = useToast()
  useNewAlertToasts(items, toast)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const openItem = (notification: AppNotification) => {
    if (!notification.read) void markRead(notification.id).catch(() => undefined)
    setOpen(false)
    if (isAdminAlert(notification)) setSelected(toAdminAlert(notification))
  }

  const badge = unreadCount > 99 ? '99+' : String(unreadCount)
  const label = unreadCount > 0 ? `Cảnh báo hệ thống, ${unreadCount} chưa đọc` : 'Cảnh báo hệ thống'

  return (
    <div className="alert-bell" ref={rootRef}>
      <button
        type="button"
        className="theme-toggle alert-bell__trigger"
        title={label}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell aria-hidden="true" strokeWidth={1.8} />
        {unreadCount > 0 ? <span className="alert-bell__badge">{badge}</span> : null}
      </button>

      {open ? (
        <div className="alert-panel" role="dialog" aria-label="Cảnh báo hệ thống">
          <div className="alert-panel__head">
            <strong>Cảnh báo hệ thống</strong>
            <button
              type="button"
              className="btn ghost xs"
              disabled={unreadCount === 0}
              onClick={() => void markAllRead().catch(() => toast('Không thể đánh dấu đã đọc. Vui lòng thử lại.'))}
            >
              Đánh dấu đã đọc
            </button>
          </div>

          <div className="alert-panel__body">
            {notSynced ? (
              <p className="alert-panel__empty">Tài khoản đang được đồng bộ sang dịch vụ thông báo, thử lại sau ít phút.</p>
            ) : error ? (
              <div className="alert-panel__empty">
                <p>{error}</p>
                <button type="button" className="btn ghost xs" onClick={refresh}>
                  Thử lại
                </button>
              </div>
            ) : items.length === 0 ? (
              <p className="alert-panel__empty">
                {isLoading ? 'Đang tải...' : 'Chưa có cảnh báo nào. Hệ thống đang hoạt động bình thường.'}
              </p>
            ) : (
              <ul className="alert-list">
                {items.map((notification) => (
                  <AlertRow key={notification.id} notification={notification} onOpen={() => openItem(notification)} />
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            className="alert-panel__foot"
            onClick={() => {
              setOpen(false)
              navigate('/monitoring')
            }}
          >
            Mở trang giám sát hệ thống
          </button>
        </div>
      ) : null}

      <AlertDetail alert={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function AlertRow({ notification, onOpen }: { notification: AppNotification; onOpen: () => void }) {
  if (!isAdminAlert(notification)) {
    return (
      <li className={notification.read ? 'alert-item' : 'alert-item alert-item--unread'}>
        <button type="button" className="alert-item__main" onClick={onOpen}>
          <span className="alert-item__title">{notification.title}</span>
          <span className="alert-item__desc">{notification.body}</span>
          <span className="alert-item__meta">{formatRelativeTime(notification.createdAt)}</span>
        </button>
      </li>
    )
  }

  const alert = toAdminAlert(notification)
  const tone = alertTone(alert)
  const Icon = tone === 'good' ? CheckCircle2 : tone === 'danger' ? OctagonAlert : AlertTriangle
  return (
    <li className={alert.read ? 'alert-item' : 'alert-item alert-item--unread'}>
      <span className={`alert-item__icon alert-item__icon--${tone}`} aria-hidden="true">
        <Icon size={16} strokeWidth={2} />
      </span>
      <button type="button" className="alert-item__main" onClick={onOpen}>
        <span className={`alert-item__state alert-item__state--${tone}`}>{alertStateLabel(alert)}</span>
        <span className="alert-item__title">{alert.summary}</span>
        <span className="alert-item__desc">{alert.description}</span>
        <span className="alert-item__meta">
          {alert.service ? <span className="alert-item__service">{alert.service}</span> : null}
          {formatRelativeTime(alert.createdAt)}
        </span>
      </button>
      {alert.sourceUrl ? (
        <a className="alert-item__source" href={alert.sourceUrl} target="_blank" rel="noreferrer" title="Xem trên Grafana">
          <ArrowUpRight size={15} aria-hidden="true" />
          <span className="sr-only">Xem trên Grafana</span>
        </a>
      ) : null}
    </li>
  )
}

// Hiện toast cho cảnh báo vừa đến qua SSE. Chỉ những cái tạo sau khi trang mở (trừ 5 giây lệch giờ),
// nên lần tải danh sách đầu tiên không bắn toast cho cảnh báo cũ.
const CLOCK_SKEW_MS = 5000

function useNewAlertToasts(items: AppNotification[], toast: (message: string) => void) {
  const [openedAt] = useState(() => Date.now())
  const toastedRef = useRef(new Set<string>())

  useEffect(() => {
    for (const item of items) {
      if (item.read || !isAdminAlert(item) || toastedRef.current.has(item.id)) continue
      if (new Date(item.createdAt).getTime() < openedAt - CLOCK_SKEW_MS) continue
      toastedRef.current.add(item.id)
      const alert = toAdminAlert(item)
      toast(`${alertStateLabel(alert)}: ${alert.summary}`)
    }
  }, [items, openedAt, toast])
}
