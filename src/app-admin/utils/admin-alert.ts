import type { AppNotification } from '../../features/notifications/types/notification.types'

export type AlertSeverity = 'critical' | 'warning'

export type AlertLogLine = {
  // ISO instant của dòng log (Loki).
  ts: string
  // Nguyên dòng log; một stack trace là một dòng nhiều hàng.
  line: string
}

// Log của service được notification-service lấy từ Loki lúc nhận cảnh báo và lưu cùng cảnh báo (payload.logs).
export type AlertLogs = {
  // ok | empty (service không ghi log nào) | unavailable (không đọc được Loki) | no_service | disabled
  status: string
  // error = các dòng ERROR; recent = không có ERROR nên lấy các dòng gần nhất
  kind: 'error' | 'recent'
  service: string | null
  from: string | null
  to: string | null
  lines: AlertLogLine[]
}

// Cảnh báo hệ thống (ADMIN_ALERT) đọc từ payload do notification-service ghi (xem AdminAlertService ở backend đó).
export type AdminAlert = {
  id: string
  resolved: boolean
  severity: AlertSeverity
  summary: string
  description: string
  service: string | null
  alertName: string
  sourceUrl: string | null
  // ISO instant lúc sự cố bắt đầu / kết thúc (kết thúc chỉ có khi đã khôi phục).
  startsAt: string | null
  endsAt: string | null
  labels: Record<string, string>
  // null: cảnh báo nhận trước khi có tính năng lưu log.
  logs: AlertLogs | null
  read: boolean
  createdAt: string
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function stringMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object') return {}
  const result: Record<string, string> = {}
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    const itemText = text(item)
    if (itemText) result[key] = itemText
  }
  return result
}

function toLogs(value: unknown): AlertLogs | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const lines = Array.isArray(raw.lines)
    ? raw.lines.flatMap((item) => {
        if (!item || typeof item !== 'object') return []
        const entry = item as Record<string, unknown>
        return typeof entry.line === 'string' ? [{ ts: typeof entry.ts === 'string' ? entry.ts : '', line: entry.line }] : []
      })
    : []
  return {
    status: text(raw.status) ?? 'unavailable',
    kind: raw.kind === 'recent' ? 'recent' : 'error',
    service: text(raw.service),
    from: text(raw.from),
    to: text(raw.to),
    lines,
  }
}

export function isAdminAlert(notification: AppNotification) {
  return notification.type === 'ADMIN_ALERT'
}

export function toAdminAlert(notification: AppNotification): AdminAlert {
  const payload = notification.payload
  return {
    id: notification.id,
    resolved: payload.alert_status === 'resolved',
    severity: payload.severity === 'critical' ? 'critical' : 'warning',
    summary: text(payload.summary) ?? notification.title,
    description: notification.body,
    service: text(payload.service),
    alertName: text(payload.alert_name) ?? 'Cảnh báo hệ thống',
    sourceUrl: text(payload.source_url),
    startsAt: text(payload.starts_at),
    endsAt: text(payload.ends_at),
    labels: stringMap(payload.labels),
    logs: toLogs(payload.logs),
    read: notification.read,
    createdAt: notification.createdAt,
  }
}

// Nhãn ngắn hiển thị ở đầu mỗi cảnh báo.
export function alertStateLabel(alert: AdminAlert) {
  if (alert.resolved) return 'Đã khôi phục'
  return alert.severity === 'critical' ? 'Nghiêm trọng' : 'Cảnh báo'
}

export function alertTone(alert: AdminAlert): 'good' | 'danger' | 'warn' {
  if (alert.resolved) return 'good'
  return alert.severity === 'critical' ? 'danger' : 'warn'
}

// Label nội bộ của Grafana, không giúp gì cho người xử lý nên ẩn khỏi màn chi tiết.
const HIDDEN_LABELS = new Set(['alertname', 'severity', 'grafana_folder', '__alert_rule_uid__'])

export function visibleLabels(alert: AdminAlert) {
  return Object.entries(alert.labels).filter(([key]) => !HIDDEN_LABELS.has(key) && !key.startsWith('__'))
}

export type AlertGuide = {
  // Key của tab trên trang Giám sát nên mở để xem số liệu quanh sự cố (tab của service nếu có, xem
  // MONITORING_DASHBOARDS); AlertDetail tự quay về tab Hệ thống nếu không có tab nào khớp.
  dashboard: string
  // Các bước kiểm tra / xử lý gợi ý, theo thứ tự nên làm.
  steps: string[]
}

// Hướng dẫn xử lý theo từng rule (khớp theo title của rule trong grafana/provisioning/alerting/rules.yml).
// Tên service trong docker compose trùng với job của Prometheus nên dùng thẳng trong lệnh gợi ý.
export function alertGuide(alert: AdminAlert): AlertGuide {
  const service = alert.service ?? '<service>'
  switch (alert.alertName) {
    case 'Service down':
      return {
        dashboard: alert.service ?? 'system',
        steps: [
          `Kiểm tra container còn chạy không: docker compose ps ${service}`,
          `Xem log trước lúc dừng: docker compose logs --tail 200 ${service} (hoặc phần "Log lúc xảy ra sự cố" bên dưới).`,
          'Nếu lỗi kết nối Postgres / RabbitMQ / Redis: kiểm tra các container hạ tầng đó trước.',
          `Khởi động lại: docker compose restart ${service}, rồi xem service đã đăng ký lại trên Eureka chưa.`,
        ],
      }
    case 'Log lỗi tăng cao':
      return {
        dashboard: alert.service ?? 'system',
        steps: [
          'Đọc phần "Log lúc xảy ra sự cố" bên dưới: tìm stack trace lặp lại nhiều nhất.',
          'Xác định loại lỗi: kết nối (DB, MQ, Redis), dữ liệu hay gọi service khác.',
          'Dashboard của service có "Logger ghi ERROR nhiều nhất" nếu cần xem dài hơn.',
          'Đối chiếu panel CPU/RAM/JVM heap trên dashboard Hệ thống cùng thời điểm.',
        ],
      }
    case 'Tỉ lệ lỗi 5xx cao':
      return {
        dashboard: alert.service ?? 'system',
        steps: [
          'Đọc phần "Log lúc xảy ra sự cố" bên dưới để biết endpoint nào trả 5xx và nguyên nhân.',
          'Nếu là gateway: kiểm tra service phía sau có đang down hoặc chậm không (cảnh báo "Service down" đi kèm?).',
          'Kiểm tra kết nối DB / Elasticsearch / Neo4j nếu lỗi xuất phát từ tầng dữ liệu.',
        ],
      }
    case 'Crawler lỗi nhiều':
      return {
        dashboard: 'crawler',
        steps: [
          'Mở dashboard Crawler, panel "Errors/min theo domain và loại" để biết domain và loại lỗi.',
          'Lỗi HTTP 403/429: trang nguồn đang chặn, tăng delay của nguồn đó hoặc tạm tắt nguồn.',
          'Lỗi parse / thiếu trường: trang nguồn đổi giao diện, chờ structure discovery chạy lại hoặc sửa cấu hình domain.',
          'Lỗi timeout: kiểm tra mạng / proxy và tài nguyên của container crawler.',
        ],
      }
    case 'Ổ đĩa sắp đầy':
      return {
        dashboard: 'system',
        steps: [
          'Xem thư mục nào lớn: df -h và du -sh /var/lib/docker/*',
          'Dọn image / build cache Docker cũ: docker system prune (cẩn thận với volume dữ liệu).',
          'Giảm thời gian lưu của Loki / Prometheus hoặc mở rộng ổ đĩa.',
        ],
      }
    default:
      return {
        dashboard: alert.service ?? 'system',
        steps: ['Mở dashboard liên quan và Grafana để xem số liệu quanh thời điểm cảnh báo.'],
      }
  }
}
