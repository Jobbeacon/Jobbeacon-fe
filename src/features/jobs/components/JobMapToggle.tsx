import { List, Map as MapIcon } from 'lucide-react'
import styles from './JobMapToggle.module.css'

export type JobSearchView = 'list' | 'map'

/** Chuyển giữa chế độ danh sách và bản đồ ở trang tìm việc. */
export function JobMapToggle({
  view,
  onChange,
}: {
  view: JobSearchView
  onChange: (view: JobSearchView) => void
}) {
  return (
    <div className={styles.toggle} role="group" aria-label="Chế độ hiển thị">
      <button type="button" aria-pressed={view === 'list'} onClick={() => onChange('list')}>
        <List aria-hidden="true" />
        Danh sách
      </button>
      <button type="button" aria-pressed={view === 'map'} onClick={() => onChange('map')}>
        <MapIcon aria-hidden="true" />
        Bản đồ
      </button>
    </div>
  )
}
