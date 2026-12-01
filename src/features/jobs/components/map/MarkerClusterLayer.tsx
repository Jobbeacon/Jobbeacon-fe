import { useEffect, useLayoutEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import type { DivIcon, Marker, MarkerCluster, MarkerClusterGroup } from 'leaflet'
import { L } from './leafletSetup'
// Plugin gắn L.markerClusterGroup vào đối tượng Leaflet toàn cục; phải nạp sau leafletSetup.
import 'leaflet.markercluster'
import type { JobMapPoint } from '../../types/job.types'

type MarkerClusterLayerProps = {
  points: JobMapPoint[]
  /** Key ghim cần làm nổi (vd. key của job đang rê chuột trong danh sách). */
  highlightedKeys: string[]
  createPinIcon: (point: JobMapPoint, highlighted: boolean) => DivIcon
  /** Icon cụm: tổng số job của các ghim trong cụm. */
  createClusterIcon: (jobCount: number, highlighted: boolean) => DivIcon
  onPointClick: (point: JobMapPoint) => void
  /** Rê chuột vào ghim/cụm → danh sách key; rời ra → mảng rỗng. */
  onHoverKeys: (keys: string[]) => void
}

type Callbacks = Pick<
  MarkerClusterLayerProps,
  'createPinIcon' | 'createClusterIcon' | 'onPointClick' | 'onHoverKeys'
>

/** Lớp gộp ghim bằng leaflet.markercluster, tự quản lý qua `useMap()` (không dùng react-leaflet-cluster). */
export function MarkerClusterLayer({ points, highlightedKeys, ...callbacks }: MarkerClusterLayerProps) {
  const map = useMap()
  const groupRef = useRef<MarkerClusterGroup | null>(null)
  const markersRef = useRef(new Map<Marker, JobMapPoint>())
  const highlightRef = useRef(new Set<string>())
  const callbacksRef = useRef<Callbacks>(callbacks)

  // Luôn dùng callback mới nhất mà không phải dựng lại lớp ghim.
  useLayoutEffect(() => {
    callbacksRef.current = callbacks
  })

  useEffect(() => {
    const markers = markersRef.current
    const childPoints = (cluster: MarkerCluster) =>
      cluster
        .getAllChildMarkers()
        .map((marker) => markers.get(marker))
        .filter((point): point is JobMapPoint => Boolean(point))

    const group = L.markerClusterGroup({
      showCoverageOnHover: false,
      // Ghim tỉnh có thể trùng toạ độ ghim phường trung tâm: ở zoom tối đa bấm cụm sẽ tách ra.
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 48,
      iconCreateFunction: (cluster) => {
        const children = childPoints(cluster)
        const jobCount = children.reduce((sum, point) => sum + point.jobCount, 0)
        const highlighted = children.some((point) => highlightRef.current.has(point.key))
        return callbacksRef.current.createClusterIcon(jobCount, highlighted)
      },
    })
    group.on('clustermouseover', (event) => {
      const cluster = (event as unknown as { layer: MarkerCluster }).layer
      callbacksRef.current.onHoverKeys(childPoints(cluster).map((point) => point.key))
    })
    group.on('clustermouseout', () => callbacksRef.current.onHoverKeys([]))
    map.addLayer(group)
    groupRef.current = group

    return () => {
      map.removeLayer(group)
      groupRef.current = null
      markers.clear()
    }
  }, [map])

  useEffect(() => {
    const group = groupRef.current
    if (!group) return
    const markers = markersRef.current
    group.clearLayers()
    markers.clear()

    const layers = points.map((point) => {
      const highlighted = highlightRef.current.has(point.key)
      const marker = L.marker([point.lat, point.lon], {
        icon: callbacksRef.current.createPinIcon(point, highlighted),
        title: point.label,
        alt: point.label,
        keyboard: true,
        zIndexOffset: highlighted ? 1000 : 0,
      })
      marker.on('click', () => callbacksRef.current.onPointClick(point))
      marker.on('mouseover', () => callbacksRef.current.onHoverKeys([point.key]))
      marker.on('mouseout', () => callbacksRef.current.onHoverKeys([]))
      markers.set(marker, point)
      return marker
    })
    group.addLayers(layers)
  }, [points])

  const highlightKey = highlightedKeys.join('|')
  useEffect(() => {
    const next = new Set(highlightKey ? highlightKey.split('|') : [])
    const previous = highlightRef.current
    highlightRef.current = next

    // Chỉ vẽ lại ghim đổi trạng thái để không làm giật bản đồ.
    markersRef.current.forEach((point, marker) => {
      const highlighted = next.has(point.key)
      if (highlighted === previous.has(point.key)) return
      marker.setIcon(callbacksRef.current.createPinIcon(point, highlighted))
      marker.setZIndexOffset(highlighted ? 1000 : 0)
    })
    groupRef.current?.refreshClusters()
  }, [highlightKey])

  return null
}
