import { Link } from 'react-router-dom'
import type { NotificationJobItem } from '../types/notification.types'
import { getJobPath } from './notification-links'
import styles from './Notifications.module.css'

type DigestJobListProps = {
  id: string
  jobs: NotificationJobItem[]
  onJobClick?: () => void
}

// Danh sách job của một thông báo "việc làm phù hợp", mỗi job dẫn tới trang chi tiết
export function DigestJobList({ id, jobs, onJobClick }: DigestJobListProps) {
  return (
    <ul id={id} className={styles.digestJobs}>
      {jobs.map((job) => {
        const path = getJobPath(job)
        if (!path) return null
        return (
          <li key={job.jobId}>
            <Link to={path} className={styles.digestJob} onClick={onJobClick}>
              <span className={styles.digestJobTitle}>{job.title?.trim() || 'Việc làm'}</span>
              {job.company ? <span className={styles.digestJobCompany}>{job.company}</span> : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
