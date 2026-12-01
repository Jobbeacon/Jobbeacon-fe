import { useEffect } from 'react'
import { ExternalLink, MapPin } from 'lucide-react'
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { L } from './map/leafletSetup'
import type { JobPlace } from '../types/job.types'
import {
  APPROXIMATE_LOCATION_NOTE,
  MAP_TILE_ATTRIBUTION,
  MAP_TILE_URL,
  VIETNAM_CENTER,
  VIETNAM_ZOOM,
  googleMapsUrl,
  placeLabel,
  zoomForPrecision,
} from '../utils/map'
import styles from './JobLocationMiniMap.module.css'

type JobLocationMiniMapProps = {
  places: JobPlace[]
}

// Đặt khung nhìn theo các ghim: 1 ghim → zoom theo độ chính xác, nhiều ghim → fitBounds.
function FitPlaces({ places }: JobLocationMiniMapProps) {
  const map = useMap()

  useEffect(() => {
    if (places.length === 0) return
    if (places.length === 1) {
      const [place] = places
      map.setView([place.lat, place.lon], zoomForPrecision(place.precision))
      return
    }
    const bounds = L.latLngBounds(places.map((place) => [place.lat, place.lon] as [number, number]))
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 })
  }, [map, places])

  return null
}

function precisionNote(place: JobPlace) {
  return place.precision === 'province' ? 'chỉ rõ đến tỉnh/thành' : 'vị trí gần đúng'
}

export default function JobLocationMiniMap({ places }: JobLocationMiniMapProps) {
  if (places.length === 0) return null

  return (
    <div className={styles.wrap}>
      <MapContainer
        className={styles.map}
        center={VIETNAM_CENTER}
        zoom={VIETNAM_ZOOM}
        scrollWheelZoom={false}
      >
        <TileLayer url={MAP_TILE_URL} attribution={MAP_TILE_ATTRIBUTION} />
        {places.map((place) => (
          <Marker key={place.key} position={[place.lat, place.lon]}>
            <Tooltip>{placeLabel(place)}</Tooltip>
          </Marker>
        ))}
        <FitPlaces places={places} />
      </MapContainer>

      <ul className={styles.places}>
        {places.map((place) => (
          <li key={place.key}>
            <MapPin aria-hidden="true" />
            <span className={styles.placeText}>
              {placeLabel(place)}
              <span className={styles.precision}> · {precisionNote(place)}</span>
            </span>
            <a
              className={styles.gmaps}
              href={googleMapsUrl(place.lat, place.lon)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Mở Google Maps <ExternalLink aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <p className={styles.note}>{APPROXIMATE_LOCATION_NOTE}, không phải địa chỉ chính xác.</p>
    </div>
  )
}
