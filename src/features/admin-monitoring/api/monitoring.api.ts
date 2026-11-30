// URL Grafana để nhúng dashboard giám sát hệ thống; rỗng → báo chưa cấu hình.
export function getGrafanaUrl() {
  const runtime = (window as unknown as { __ENV__?: Record<string, string | undefined> }).__ENV__
  const raw = runtime?.VITE_GRAFANA_URL || (import.meta.env.VITE_GRAFANA_URL as string | undefined) || ''
  // env.js chưa render (còn "$VITE_...") coi như chưa cấu hình.
  return raw.startsWith('$') ? '' : raw.replace(/\/$/, '')
}

export type MonitoringDashboard = {
  // Dùng trong URL /monitoring?dashboard=<key>; với tab của một service, key = tên service (job Prometheus,
  // label service trong Loki) để cảnh báo của service đó mở thẳng đúng tab.
  key: string
  title: string
  description: string
  path: string
  // Biến dashboard Grafana cố định cho tab này (truyền qua var-<tên>=...).
  vars?: Record<string, string>
}

// Mỗi service một dashboard riêng (uid <service>-detail, sinh bởi infras-deployment/grafana/tools/gen_service_dashboards.py),
// chỉ gồm các nhóm panel ứng với thành phần service đó thật sự dùng.
function serviceTab(key: string, title: string, description: string): MonitoringDashboard {
  return { key, title, description, path: `/d/${key}-detail` }
}

// Dashboard đã provision sẵn trong Grafana (grafana/provisioning/dashboards). Thêm dòng mới ở đây khi có dashboard
// hoặc service mới (key = job Prometheus = label service trong Loki).
export const MONITORING_DASHBOARDS: MonitoringDashboard[] = [
  {
    key: 'system',
    title: 'Hệ thống',
    description: 'Trạng thái từng service, CPU/RAM/disk server, JVM heap theo dịch vụ.',
    path: '/d/system-overview/he-thong',
  },
  serviceTab('backend', 'Backend', 'API chính: endpoint, DB pool, truy vấn repository, RabbitMQ gửi đi, job embedding, JVM và log.'),
  serviceTab('gateway', 'Gateway', 'Lưu lượng, độ trễ và lỗi theo route, lỗi ngay tại gateway, preflight CORS, JVM và log.'),
  serviceTab('recommendation', 'Recommendation', 'Gợi ý việc làm: endpoint, DB pool, repository, job làm mới graph, JVM và log.'),
  serviceTab('notification', 'Notification', 'Thông báo: endpoint, kết nối SSE, sự kiện RabbitMQ nhận, job gửi email, DB pool, JVM và log.'),
  serviceTab('sync', 'Sync', 'Đồng bộ Postgres → Elasticsearch (Debezium): DB pool, JVM và log.'),
  serviceTab('discovery', 'Discovery', 'Eureka: heartbeat, đăng ký / huỷ đăng ký instance, JVM và log.'),
  {
    key: 'crawler',
    title: 'Crawler',
    description: 'Worker, hàng đợi, tốc độ thu thập và lỗi theo domain; DB pool, RabbitMQ gửi đi, JVM và log.',
    path: '/d/crawler-overview/crawler',
  },
]

// Tab trên trang Giám sát cho một service (cảnh báo của service đó mở thẳng tab này); không có thì tab Hệ thống.
export function dashboardForService(service: string | null | undefined): MonitoringDashboard {
  return MONITORING_DASHBOARDS.find((item) => item.key === service) ?? MONITORING_DASHBOARDS[0]
}

// URL nhúng / mở Grafana cho một dashboard (kèm biến cố định của tab).
export function dashboardUrl(grafanaUrl: string, dashboard: MonitoringDashboard, theme: string, kiosk: boolean) {
  const params = new URLSearchParams({ orgId: '1', theme })
  for (const [name, value] of Object.entries(dashboard.vars ?? {})) params.set(`var-${name}`, value)
  return `${grafanaUrl}${dashboard.path}?${params.toString()}${kiosk ? '&kiosk' : ''}`
}
