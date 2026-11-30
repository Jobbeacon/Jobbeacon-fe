import { Building2, MapPin, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatSalaryRange } from '../../../shared/utils/format'
import type { AgentJobCard } from '../types/career-chat.types'
import styles from './CareerChat.module.css'

// Thẻ việc làm agent tìm được, đánh số đúng thứ tự trong kết quả để người dùng hỏi "tin số N".
export function ChatJobCards({ jobs }: { jobs: AgentJobCard[] }) {
  return (
    <ol className={styles.jobCards} aria-label="Việc làm tìm được">
      {jobs.map((job, index) => (
        <li key={job.id}>
          <Link className={styles.jobCard} to={`/jobs/${encodeURIComponent(job.id)}`}>
            <span className={styles.jobCardIndex} aria-hidden="true">
              {index + 1}
            </span>
            <span className={styles.jobCardBody}>
              <strong className={styles.jobCardTitle}>{job.title}</strong>
              {job.company && (
                <span className={styles.jobCardMeta}>
                  <Building2 aria-hidden="true" />
                  {job.company}
                </span>
              )}
              <span className={styles.jobCardFacts}>
                <span className={styles.jobCardSalary}>
                  <Wallet aria-hidden="true" />
                  {formatSalaryRange(job.minSalary, job.maxSalary, job.currency)}
                </span>
                {job.location.length > 0 && (
                  <span className={styles.jobCardMeta}>
                    <MapPin aria-hidden="true" />
                    {job.location.join(', ')}
                  </span>
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
