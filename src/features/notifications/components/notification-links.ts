import { ROUTE_PATHS } from '../../../app/router/route-paths'
import type { AppNotification, NotificationJobItem } from '../types/notification.types'

// Đường dẫn trang danh sách thông báo
export const NOTIFICATIONS_PATH = ROUTE_PATHS.NOTIFICATIONS

// Chỉ chấp nhận đường dẫn nội bộ cùng origin (chặn '//evil.com', '/\\evil.com', URL tuyệt đối)
export function toInternalPath(url: string): string | null {
  if (!url.startsWith('/') || url.startsWith('//') || url.startsWith('/\\')) return null
  try {
    const origin = window.location.origin
    const parsed = new URL(url, origin)
    if (parsed.origin !== origin) return null
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return null
  }
}

// Đường dẫn tới trang chi tiết của một job trong digest; null nếu không có đích hợp lệ
export function getJobPath(job: NotificationJobItem): string | null {
  const internal = job.url ? toInternalPath(job.url) : null
  if (internal) return internal
  return job.jobId ? `/jobs/${encodeURIComponent(job.jobId)}` : null
}

// Digest có nhiều job: bấm vào thì mở danh sách job ngay trong thông báo thay vì điều hướng
export function getDigestJobs(notification: AppNotification): NotificationJobItem[] {
  if (notification.type !== 'JOB_MATCH_DIGEST') return []
  const jobs = notification.digest?.jobs ?? []
  return jobs.length > 1 ? jobs.filter((job) => getJobPath(job) !== null) : []
}

// Đích điều hướng khi bấm một thông báo; null nghĩa là thông báo tự mở rộng tại chỗ, không điều hướng
export function getNotificationTarget(notification: AppNotification): string | null {
  if (getDigestJobs(notification).length > 0) return null
  switch (notification.type) {
    case 'JOB_MATCH_DIGEST': {
      const jobs = notification.digest?.jobs ?? []
      const path = jobs.length === 1 ? getJobPath(jobs[0]) : null
      return path ?? NOTIFICATIONS_PATH
    }
    default:
      return NOTIFICATIONS_PATH
  }
}

const relativeFormatter = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })

// Thời gian tương đối tiếng Việt, ví dụ "5 phút trước"
export function formatRelativeTime(value: string, now: number = Date.now()): string {
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return ''
  const seconds = Math.round((time - now) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return 'Vừa xong'
  if (abs < 3600) return relativeFormatter.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relativeFormatter.format(Math.round(seconds / 3600), 'hour')
  if (abs < 86400 * 30) return relativeFormatter.format(Math.round(seconds / 86400), 'day')
  return new Date(time).toLocaleDateString('vi-VN')
}
