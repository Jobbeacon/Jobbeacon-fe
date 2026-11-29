import { EMPLOYMENT_LABEL, fmtNumber, sourceLabel } from '../../../shared/utils/admin-format'

export const OUTCOME_LABEL: Record<string, string> = {
  ok: 'Thành công',
  fallback: 'Không trả lời được',
  error: 'Lỗi',
  cancelled: 'Người dùng dừng',
  busy: 'Đang bận',
  discarded: 'Phiên bị xoá',
  limited: 'Hết lượt trong ngày',
}

// Outcome xấu tô màu cảnh báo.
export const BAD_OUTCOMES = new Set(['fallback', 'error'])

export const TOOL_LABEL: Record<string, string> = {
  search_jobs: 'Tìm việc',
  get_job_detail: 'Xem chi tiết tin',
}

const POSTED_LABEL: Record<string, string> = { '24h': '24 giờ', '7d': '7 ngày', '30d': '30 ngày' }

export function outcomeLabel(outcome: string) {
  return OUTCOME_LABEL[outcome] ?? outcome
}

export function toolLabel(name: string) {
  return TOOL_LABEL[name] ?? name
}

export function percent(part: number, total: number) {
  if (!total) return '0%'
  const value = (part / total) * 100
  return `${value < 10 && value > 0 ? value.toFixed(1).replace('.', ',') : Math.round(value)}%`
}

// 1234 ms → "1,2 s"; dưới 1 giây giữ ms.
export function duration(ms: number | null | undefined) {
  if (ms === null || ms === undefined) return '—'
  if (ms < 1000) return `${fmtNumber(Math.round(ms))} ms`
  return `${(ms / 1000).toFixed(1).replace('.', ',')} s`
}

// 1_250_000 → "1,3 tr"; 12_500 → "12,5 N".
export function compact(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')} tr`
  if (value >= 10_000) return `${(value / 1000).toFixed(1).replace('.', ',')} N`
  return fmtNumber(value)
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

function salary(value: unknown) {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) return null
  const million = amount / 1_000_000
  return `${Number.isInteger(million) ? million : million.toFixed(1).replace('.', ',')} triệu`
}

// Mô tả bộ lọc search_jobs cho người đọc: "Từ khoá: Java · Hà Nội · Lương từ 20 triệu".
export function describeFilters(filters: Record<string, unknown>) {
  const parts: string[] = []
  const keywords = list(filters.keywords)
  if (keywords.length) parts.push(`“${keywords.join(', ')}”`)
  const skills = list(filters.skills)
  if (skills.length) parts.push(`Kỹ năng: ${skills.join(', ')}`)
  const provinces = list(filters.province)
  if (provinces.length) parts.push(provinces.join(', '))
  const categories = list(filters.categories)
  if (categories.length) parts.push(`Ngành: ${categories.join(', ')}`)
  const types = list(filters.employmentTypes)
  if (types.length) parts.push(types.map((type) => EMPLOYMENT_LABEL[type] ?? type).join(', '))
  const min = salary(filters.minSalary)
  const max = salary(filters.maxSalary)
  if (min && max) parts.push(`Lương ${min} – ${max}`)
  else if (min) parts.push(`Lương từ ${min}`)
  else if (max) parts.push(`Lương đến ${max}`)
  const posted = list(filters.postedWithin)[0]
  if (posted) parts.push(`Đăng trong ${POSTED_LABEL[posted] ?? posted}`)
  const sources = list(filters.sources)
  if (sources.length) parts.push(`Nguồn: ${sources.map(sourceLabel).join(', ')}`)
  return parts.length ? parts.join(' · ') : 'Không có bộ lọc'
}

// "2026-11-29" → "29/11".
export function dayLabel(iso: string) {
  const [, month, day] = iso.split('-')
  return month && day ? `${day}/${month}` : iso
}
