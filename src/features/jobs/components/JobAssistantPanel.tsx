import { useState } from 'react'
import { Check, Copy, MessagesSquare, RefreshCw, Sparkles, WandSparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/hooks/useAuth'
import { getCvReview, getInterviewQuestions } from '../api/job-assistant.api'
import { useAssistantTool, useJobMatch, type AssistantError } from '../hooks/useJobAssistant'
import type { CvReview, InterviewQuestion, InterviewQuestions, JobMatch } from '../types/job-assistant.types'
import styles from './JobAssistantPanel.module.css'

type Tab = 'questions' | 'review'

const QUESTION_GROUPS: { type: InterviewQuestion['type']; label: string }[] = [
  { type: 'technical', label: 'Chuyên môn' },
  { type: 'behavioral', label: 'Hành vi' },
  { type: 'role', label: 'Về vị trí' },
]

function percent(share: number) {
  return `${Math.round(share * 100)}%`
}

/** 36 -> "3 năm", 14 -> "1 năm 2 tháng", 5 -> "5 tháng". */
function formatMonths(months: number) {
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years === 0) return `${rest} tháng`
  return rest === 0 ? `${years} năm` : `${years} năm ${rest} tháng`
}

function MatchSummary({ match }: { match: JobMatch }) {
  const scope = match.demandScope === 'category' ? 'tin cùng ngành' : 'tin tuyển dụng'
  return (
    <div className={styles.match}>
      <div className={styles.score} aria-label={match.score === null ? 'Chưa tính được' : `Phù hợp ${match.score}%`}>
        <strong>{match.score === null ? '—' : `${match.score}%`}</strong>
        <span>phù hợp</span>
      </div>
      <div className={styles.skillGroups}>
        {match.matchedSkills.length > 0 && (
          <div>
            <span className={styles.groupLabel}>Bạn đã có</span>
            <ul className={styles.chips}>
              {match.matchedSkills.map((skill) => (
                <li key={skill} className={styles.chipHave}>
                  <Check aria-hidden="true" /> {skill}
                </li>
              ))}
            </ul>
          </div>
        )}
        {match.relatedSkills.length > 0 && (
          <div>
            <span className={styles.groupLabel}>Gần đúng</span>
            <ul className={styles.chips}>
              {match.relatedSkills.map((skill) => (
                <li key={skill.required} className={styles.chipNear}>
                  {skill.required} <span>≈ bạn có {skill.have}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {match.missingSkills.length > 0 && (
          <div>
            <span className={styles.groupLabel}>Còn thiếu</span>
            <ul className={styles.chips}>
              {match.missingSkills.map((skill) => (
                <li key={skill.name} className={styles.chipMissing}>
                  {skill.name}
                  {skill.demandShare > 0 && (
                    <span>
                      {' '}
                      · {percent(skill.demandShare)} {scope} cần
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className={styles.experience}>
          Kinh nghiệm: bạn có {formatMonths(match.haveMonths)}
          {match.requiredMonths === null
            ? ', tin không ghi yêu cầu.'
            : `, tin yêu cầu ${formatMonths(match.requiredMonths)}.`}
        </p>
      </div>
    </div>
  )
}

function QuestionList({ data }: { data: InterviewQuestions }) {
  return (
    <div className={styles.result}>
      {QUESTION_GROUPS.map((group) => {
        const questions = data.questions.filter((question) => question.type === group.type)
        if (questions.length === 0) return null
        return (
          <section key={group.type}>
            <h4 className={styles.resultHeading}>{group.label}</h4>
            {questions.map((question, index) => (
              <details key={index} className={styles.question}>
                <summary>
                  {question.question}
                  {question.skill && <span className={styles.questionSkill}>{question.skill}</span>}
                </summary>
                {question.whatTheyLookFor && (
                  <p>
                    <strong>Nhà tuyển dụng muốn thấy:</strong> {question.whatTheyLookFor}
                  </p>
                )}
                {question.answerOutline && (
                  <p>
                    <strong>Gợi ý trả lời:</strong> {question.answerOutline}
                  </p>
                )}
                {question.basedOnCv && <blockquote>Từ CV của bạn: “{question.basedOnCv}”</blockquote>}
              </details>
            ))}
          </section>
        )
      })}
    </div>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={styles.copy}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? 'Đã chép' : 'Chép'}
    </button>
  )
}

function ReviewResult({ data }: { data: CvReview }) {
  return (
    <div className={styles.result}>
      {data.summary && <p className={styles.summary}>{data.summary}</p>}

      {data.strengths.length > 0 && (
        <section>
          <h4 className={styles.resultHeading}>Điểm mạnh nên làm nổi bật</h4>
          <ul className={styles.list}>
            {data.strengths.map((strength) => (
              <li key={strength.point}>
                {strength.point}
                <blockquote>“{strength.evidence}”</blockquote>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.gaps.length > 0 && (
        <section>
          <h4 className={styles.resultHeading}>Kỹ năng còn thiếu</h4>
          <ul className={styles.list}>
            {data.gaps.map((gap) => (
              <li key={gap.skill}>
                <strong>{gap.skill}</strong>
                {gap.demandShare > 0 && <span className={styles.muted}> · {percent(gap.demandShare)} tin tương tự cần</span>}
                <p>{gap.advice}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.rewrites.length > 0 && (
        <section>
          <h4 className={styles.resultHeading}>Gợi ý viết lại</h4>
          {data.rewrites.map((rewrite) => (
            <div key={rewrite.original} className={styles.rewrite}>
              <span className={styles.muted}>{rewrite.section === 'summary' ? 'Phần tóm tắt' : 'Phần kinh nghiệm'}</span>
              <p className={styles.before}>{rewrite.original}</p>
              <div className={styles.after}>
                <p>{rewrite.suggested}</p>
                <CopyButton text={rewrite.suggested} />
              </div>
              {rewrite.reason && <p className={styles.muted}>{rewrite.reason}</p>}
            </div>
          ))}
        </section>
      )}

      {data.keywords.length > 0 && (
        <section>
          <h4 className={styles.resultHeading}>Từ khoá nên có trong CV</h4>
          <ul className={styles.chips}>
            {data.keywords.map((keyword) => (
              <li key={keyword} className={styles.chipNeutral}>
                {keyword}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function ToolError({ error }: { error: AssistantError }) {
  return <p className={styles.error}>{error.message}</p>
}

/**
 * The AI assistant on a job page: how the user's CV fits (computed, no AI), then interview questions and CV advice
 * generated on demand by Gemini.
 */
export function JobAssistantPanel({ jobId }: { jobId: string }) {
  const { user, isInitializing } = useAuth()
  const signedIn = Boolean(user)
  const { match, error: matchError, isLoading: matchLoading } = useJobMatch(jobId, signedIn)
  const [tab, setTab] = useState<Tab>('questions')
  const questions = useAssistantTool(jobId, getInterviewQuestions)
  const review = useAssistantTool(jobId, getCvReview)
  const tool = tab === 'questions' ? questions : review

  if (isInitializing) return null

  return (
    <section className={styles.panel} aria-labelledby="job-assistant-title">
      <header className={styles.head}>
        <Sparkles aria-hidden="true" />
        <h2 id="job-assistant-title">Trợ lý AI cho việc làm này</h2>
      </header>

      {!signedIn ? (
        <p className={styles.cta}>
          <Link to="/login">Đăng nhập</Link> để xem CV của bạn phù hợp bao nhiêu và luyện câu hỏi phỏng vấn cho vị trí
          này.
        </p>
      ) : matchError?.kind === 'cv_required' ? (
        <p className={styles.cta}>
          <Link to="/ho-so">Tải CV lên</Link> để xem mức độ phù hợp, câu hỏi phỏng vấn và gợi ý sửa CV cho vị trí này.
        </p>
      ) : (
        <>
          {matchLoading && <p className={styles.muted}>Đang so CV của bạn với tin tuyển dụng...</p>}
          {matchError && <ToolError error={matchError} />}
          {match && <MatchSummary match={match} />}

          <div className={styles.tabs} role="tablist" aria-label="Công cụ trợ lý">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'questions'}
              className={tab === 'questions' ? styles.tabActive : styles.tab}
              onClick={() => setTab('questions')}
            >
              <MessagesSquare aria-hidden="true" /> Câu hỏi phỏng vấn
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'review'}
              className={tab === 'review' ? styles.tabActive : styles.tab}
              onClick={() => setTab('review')}
            >
              <WandSparkles aria-hidden="true" /> Gợi ý sửa CV
            </button>
          </div>

          <div role="tabpanel" className={styles.tabPanel}>
            {!tool.data && !tool.isLoading && (
              <button type="button" className={styles.generate} onClick={() => void tool.run(false)}>
                <Sparkles aria-hidden="true" />
                {tab === 'questions' ? 'Tạo bộ câu hỏi phỏng vấn' : 'Xem gợi ý sửa CV'}
              </button>
            )}
            {tool.isLoading && (
              <p className={styles.muted} aria-live="polite">
                Đang tạo, thường mất 5–10 giây...
              </p>
            )}
            {tool.error && <ToolError error={tool.error} />}

            {tab === 'questions' && questions.data && <QuestionList data={questions.data} />}
            {tab === 'review' && review.data && <ReviewResult data={review.data} />}

            {tool.data && !tool.isLoading && (
              <button type="button" className={styles.regenerate} onClick={() => void tool.run(true)}>
                <RefreshCw aria-hidden="true" /> Tạo lại
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
