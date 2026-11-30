import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/router/route-paths'
import { LEGAL_UPDATED_AT } from '../utils/legal'
import styles from './LegalPage.module.css'

export type LegalSection = {
  id: string
  title: string
  body: ReactNode
}

type LegalPageProps = {
  title: string
  intro: ReactNode
  sections: LegalSection[]
}

export function LegalPage({ title, intro, sections }: LegalPageProps) {
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to="/">Trang chủ</Link> / <span>{title}</span>
        </nav>
        <h1>{title}</h1>
        <p className={styles.updated}>Cập nhật lần cuối: {LEGAL_UPDATED_AT}</p>
        <div className={styles.intro}>{intro}</div>
      </header>

      <div className={styles.layout}>
        <aside className={styles.toc} aria-label="Mục lục">
          <strong>Nội dung</strong>
          <ol>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ol>
          <div className={styles.related}>
            <Link to={ROUTE_PATHS.PRIVACY}>Chính sách bảo mật</Link>
            <Link to={ROUTE_PATHS.TERMS}>Điều khoản sử dụng</Link>
          </div>
        </aside>

        <article className={styles.article}>
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className={styles.section}>
              <h2>
                {index + 1}. {section.title}
              </h2>
              {section.body}
            </section>
          ))}
        </article>
      </div>
    </main>
  )
}
