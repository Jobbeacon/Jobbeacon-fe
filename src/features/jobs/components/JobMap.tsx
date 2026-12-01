import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import { MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { LatLngBounds, LatLngBoundsExpression } from 'leaflet'
import { Link } from 'react-router-dom'
import { formatSalaryRange } from '../../../shared/utils/format'
import { searchJobs } from '../api/jobs.api'
import type { JobMapPoint, JobSearchParams, JobSearchResult } from '../types/job.types'
import {
  APPROXIMATE_LOCATION_NOTE,
  MAP_TILE_ATTRIBUTION,
  MAP_TILE_URL,
  PROVINCE_ONLY_NOTE,
  VIETNAM_CENTER,
  VIETNAM_ZOOM,
  WARD_ZOOM,
} from '../utils/map'
import { L } from './map/leafletSetup'
import { MarkerClusterLayer } from './map/MarkerClusterLayer'
import styles from './JobMap.module.css'

const POPUP_JOB_LIMIT = 10
const BBOX_DECIMALS = 4

type JobMapProps = {
  points: JobMapPoint[]
  /** Key của truy vấn sinh ra `points`; đổi key (không có bbox) → fit lại theo ghim. */
  dataKey: string | null
  /** Bộ lọc hiện tại, dùng cho danh sách job trong popup. */
  filters: JobSearchParams
  /** bbox trên URL (`minLon,minLat,maxLon,maxLat`), rỗng nếu không có. */
  bbox: string
  isLoading: boolean
  highlightedKeys: string[]
  onHoverKeys: (keys: string[]) => void
  onSearchArea: (bbox: string) => void
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

// Làm tròn ra ngoài (min xuống, max lên) để khung gửi đi luôn phủ đủ vùng đang nhìn.
function toBBoxParam(bounds: LatLngBounds) {
  const factor = 10 ** BBOX_DECIMALS
  const down = (value: number) => Math.floor(value * factor) / factor
  const up = (value: number) => Math.ceil(value * factor) / factor
  return [
    clamp(down(bounds.getWest()), -180, 180),
    clamp(down(bounds.getSouth()), -90, 90),
    clamp(up(bounds.getEast()), -180, 180),
    clamp(up(bounds.getNorth()), -90, 90),
  ].join(',')
}

function parseBBox(bbox: string): LatLngBoundsExpression | null {
  const values = bbox.split(',').map(Number)
  if (values.length !== 4 || values.some((value) => !Number.isFinite(value))) return null
  const [minLon, minLat, maxLon, maxLat] = values
  if (minLon > maxLon || minLat > maxLat) return null
  return [
    [minLat, minLon],
    [maxLat, maxLon],
  ]
}

function createPinIcon(point: JobMapPoint, highlighted: boolean) {
  const classes = [styles.pin, point.precision === 'province' ? styles.pinProvince : '', highlighted ? styles.pinActive : '']
  return L.divIcon({
    className: classes.filter(Boolean).join(' '),
    html: `<span>${point.jobCount}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  })
}

function createClusterIcon(jobCount: number, highlighted: boolean) {
  const size = jobCount >= 100 ? 48 : jobCount >= 10 ? 42 : 36
  return L.divIcon({
    className: [styles.cluster, highlighted ? styles.pinActive : ''].filter(Boolean).join(' '),
    html: `<span>${jobCount}</span>`,
    iconSize: [size, size],
  })
}

/** Fit khung nhìn theo ghim mỗi khi kết quả đổi (trừ khi user đã chọn vùng bằng bbox) và theo dõi thao tác kéo/zoom. */
function MapViewController({
  points,
  dataKey,
  bbox,
  onUserMoveChange,
}: {
  points: JobMapPoint[]
  dataKey: string | null
  bbox: string
  onUserMoveChange: (moved: boolean) => void
}) {
  const map = useMap()
  const fittedKeyRef = useRef<string | null>(null)
  const programmaticMoveRef = useRef(false)

  // Chỉ tính thao tác của user: kéo (dragend) hoặc zoom không do fitBounds của ta.
  // moveend do popup autoPan/invalidateSize không làm hiện nút "Tìm trong khu vực này".
  useMapEvents({
    dragend: () => onUserMoveChange(true),
    zoomend: () => {
      if (!programmaticMoveRef.current) onUserMoveChange(true)
    },
    moveend: () => {
      if (programmaticMoveRef.current) {
        programmaticMoveRef.current = false
        onUserMoveChange(false)
      }
    },
  })

  useEffect(() => {
    if (!dataKey || fittedKeyRef.current === dataKey) return
    fittedKeyRef.current = dataKey
    if (bbox || points.length === 0) return
    const bounds = L.latLngBounds(points.map((point) => [point.lat, point.lon] as [number, number]))
    programmaticMoveRef.current = true
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: WARD_ZOOM - 1 })
  }, [map, dataKey, points, bbox])

  return null
}

/** Nút nổi "Tìm trong khu vực này"; chặn click/kéo lan xuống bản đồ. */
function SearchAreaButton({ onSearch }: { onSearch: (bbox: string) => void }) {
  const map = useMap()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    L.DomEvent.disableClickPropagation(ref.current)
    L.DomEvent.disableScrollPropagation(ref.current)
  }, [])

  return (
    <div className={styles.areaSearch} ref={ref}>
      <button type="button" onClick={() => onSearch(toBBoxParam(map.getBounds()))}>
        <Search aria-hidden="true" />
        Tìm trong khu vực này
      </button>
    </div>
  )
}

type PopupState = {
  requestKey: string | null
  result: JobSearchResult | null
  error: boolean
}

/** Popup của một ghim: tối đa 10 job tại ghim, theo bộ lọc hiện tại. */
function PointPopup({
  point,
  filters,
  onClose,
}: {
  point: JobMapPoint
  filters: JobSearchParams
  onClose: () => void
}) {
  const requestKey = JSON.stringify({ ...filters, bbox: '', place: point.key, page: 1, size: POPUP_JOB_LIMIT })
  const [state, setState] = useState<PopupState>({ requestKey: null, result: null, error: false })

  useEffect(() => {
    const controller = new AbortController()
    void searchJobs(JSON.parse(requestKey) as JobSearchParams, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setState({ requestKey, result, error: false })
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ requestKey, result: null, error: true })
      })
    return () => controller.abort()
  }, [requestKey])

  const isCurrent = state.requestKey === requestKey
  const result = isCurrent ? state.result : null
  const total = result?.total ?? point.jobCount

  return (
    <Popup
      position={[point.lat, point.lon]}
      offset={[0, -12]}
      minWidth={260}
      maxWidth={320}
      eventHandlers={{ remove: onClose }}
    >
      <div className={styles.popup}>
        <p className={styles.popupTitle}>{point.label || 'Vị trí'}</p>
        <p className={styles.popupMeta}>
          {total.toLocaleString('vi-VN')} việc làm
          {point.precision === 'province' ? ` · ${PROVINCE_ONLY_NOTE.toLowerCase()}` : ''}
        </p>
        {!isCurrent ? (
          <p className={styles.popupStatus}>
            <LoaderCircle aria-hidden="true" className={styles.spin} /> Đang tải…
          </p>
        ) : state.error ? (
          <p className={styles.popupStatus}>Không tải được danh sách việc làm.</p>
        ) : result && result.jobs.length > 0 ? (
          <ul className={styles.popupList}>
            {result.jobs.map((job) => (
              <li key={job.id}>
                <Link className={styles.popupJob} to={`/jobs/${job.id}`} title={job.title}>
                  {job.title}
                </Link>
                <span>{job.companyName}</span>
                <span className={styles.popupSalary}>
                  {formatSalaryRange(job.minSalary, job.maxSalary, job.currency)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.popupStatus}>Không có việc làm phù hợp bộ lọc.</p>
        )}
        {result && result.total > result.jobs.length ? (
          <p className={styles.popupMore}>
            Hiển thị {result.jobs.length}/{result.total.toLocaleString('vi-VN')} việc làm
          </p>
        ) : null}
      </div>
    </Popup>
  )
}

export default function JobMap({
  points,
  dataKey,
  filters,
  bbox,
  isLoading,
  highlightedKeys,
  onHoverKeys,
  onSearchArea,
}: JobMapProps) {
  const [initialBounds] = useState(() => parseBBox(bbox))
  const [userMoved, setUserMoved] = useState(false)
  // Ghim gắn với dataKey để popup tự đóng khi kết quả đổi.
  const [selected, setSelected] = useState<{ point: JobMapPoint; dataKey: string | null } | null>(null)
  const selectedPoint = selected && selected.dataKey === dataKey ? selected.point : null

  return (
    <div className={styles.wrap}>
      <MapContainer
        className={styles.map}
        {...(initialBounds ? { bounds: initialBounds } : { center: VIETNAM_CENTER, zoom: VIETNAM_ZOOM })}
        scrollWheelZoom
      >
        <TileLayer url={MAP_TILE_URL} attribution={MAP_TILE_ATTRIBUTION} />
        <MapViewController points={points} dataKey={dataKey} bbox={bbox} onUserMoveChange={setUserMoved} />
        <MarkerClusterLayer
          points={points}
          highlightedKeys={highlightedKeys}
          createPinIcon={createPinIcon}
          createClusterIcon={createClusterIcon}
          onPointClick={(point) => setSelected({ point, dataKey })}
          onHoverKeys={onHoverKeys}
        />
        {selectedPoint ? (
          <PointPopup
            key={selectedPoint.key}
            point={selectedPoint}
            filters={filters}
            onClose={() =>
              setSelected((current) => (current?.point.key === selectedPoint.key ? null : current))
            }
          />
        ) : null}
        {userMoved ? (
          <SearchAreaButton
            onSearch={(nextBbox) => {
              setUserMoved(false)
              onSearchArea(nextBbox)
            }}
          />
        ) : null}
      </MapContainer>
      <p className={styles.note}>{APPROXIMATE_LOCATION_NOTE}</p>
      {isLoading ? (
        <p className={styles.loading} role="status">
          <LoaderCircle aria-hidden="true" className={styles.spin} /> Đang tải bản đồ…
        </p>
      ) : null}
    </div>
  )
}
