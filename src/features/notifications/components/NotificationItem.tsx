import { useState } from 'react'
import type { AppNotification } from '../types/notification.types'
import { DigestJobList } from './DigestJobList'
import { formatRelativeTime, getDigestJobs } from './notification-links'
import styles from './Notifications.module.css'

type NotificationItemProps = {
  notification: AppNotification
  onSelect: (notification: AppNotification) => void
  // Gọi khi người dùng bấm một job trong danh sách mở rộng (vd. để đóng dropdown)
  onJobClick?: () => void
}

function getFallbackTitle(notification: AppNotification): string {
  switch (notification.type) {
    case 'JOB_MATCH_DIGEST':
      return 'Việc làm phù hợp với bạn'
    case 'WELCOME':
      return 'Chào mừng bạn đến với JobBeacon'
    default:
      return 'Thông báo mới'
  }
}

export function NotificationItem({ notification, onSelect, onJobClick }: NotificationItemProps) {
  const [expanded, setExpanded] = useState(false)
  const title = notification.title?.trim() || getFallbackTitle(notification)
  const body = notification.body?.trim()
  const digestJobs = getDigestJobs(notification)
  const expandable = digestJobs.length > 0
  const jobListId = `notification-jobs-${notification.id}`

  const handleClick = () => {
    if (expandable) setExpanded((value) => !value)
    onSelect(notification)
  }

  return (
    <div className={notification.read ? undefined : styles.itemUnread}>
      <button
        type="button"
        className={styles.item}
        onClick={handleClick}
        aria-expanded={expandable ? expanded : undefined}
        aria-controls={expandable && expanded ? jobListId : undefined}
      >
        <span className={styles.itemContent}>
          <span className={styles.itemTitle}>{title}</span>
          {body && !expanded ? <span className={styles.itemBody}>{body}</span> : null}
          <time className={styles.itemTime} dateTime={notification.createdAt}>
            {formatRelativeTime(notification.createdAt)}
          </time>
        </span>
        {notification.read ? null : (
          <span className={styles.unreadDot}>
            <span className={styles.srOnly}>Chưa đọc</span>
          </span>
        )}
      </button>
      {expandable && expanded ? <DigestJobList id={jobListId} jobs={digestJobs} onJobClick={onJobClick} /> : null}
    </div>
  )
}
