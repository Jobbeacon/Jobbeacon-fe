import type { JobPlace, JobPlacePrecision } from '../types/job.types'

// Tile OpenStreetMap; attribution là bắt buộc theo điều khoản OSM.
export const MAP_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const MAP_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Khung nhìn mặc định: toàn Việt Nam.
export const VIETNAM_CENTER: [number, number] = [16.0, 106.0]
export const VIETNAM_ZOOM = 5

// Zoom khi chỉ có một ghim, tuỳ độ chính xác.
export const WARD_ZOOM = 14
export const PROVINCE_ZOOM = 10

export const APPROXIMATE_LOCATION_NOTE = 'Vị trí gần đúng theo phường/xã'
export const PROVINCE_ONLY_NOTE = 'Chỉ rõ đến tỉnh/thành'

export function precisionLabel(precision: JobPlacePrecision) {
  return precision === 'province' ? PROVINCE_ONLY_NOTE : APPROXIMATE_LOCATION_NOTE
}

export function zoomForPrecision(precision: JobPlacePrecision) {
  return precision === 'province' ? PROVINCE_ZOOM : WARD_ZOOM
}

export function googleMapsUrl(lat: number, lon: number) {
  return `https://www.google.com/maps?q=${lat},${lon}`
}

/** Tên hiển thị của một vị trí: "Hoàn Kiếm, Hà Nội" hoặc "Hồ Chí Minh". */
export function placeLabel(place: JobPlace) {
  return [place.wardName, place.provinceName].filter(Boolean).join(', ')
}
