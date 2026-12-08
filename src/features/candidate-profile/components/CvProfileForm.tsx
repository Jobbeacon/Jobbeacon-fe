import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import type { CvActionError } from '../hooks/useCvProfile'
import type { CvProfile, CvProfileUpdate } from '../types/candidate-profile.types'
import controls from './form-controls.module.css'
import styles from './CvProfileForm.module.css'

const MAX_EXPERIENCES = 20
const MAX_EDUCATIONS = 10

type Experience = CvProfileUpdate['experiences'][number] & { key: number }
type Education = CvProfileUpdate['educations'][number] & { key: number }

type CvProfileFormProps = {
  profile: CvProfile | null
  isSaving: boolean
  onSave: (update: CvProfileUpdate) => Promise<CvActionError | null>
  onCancel: () => void
}

let nextKey = 0
const newKey = () => ++nextKey

function emptyExperience(): Experience {
  return { key: newKey(), title: '', company: '', startDate: '', endDate: '', current: false, description: '' }
}

function emptyEducation(): Education {
  return { key: newKey(), school: '', degree: '', major: '', startDate: '', endDate: '' }
}

/** Stored dates are "YYYY-MM": a month input takes them as they are, a year input keeps the year. */
const year = (value: string | null) => (value ? value.slice(0, 4) : '')

function move<T>(items: T[], index: number, offset: number) {
  const target = index + offset
  if (target < 0 || target >= items.length) return items
  const next = [...items]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

/** Hồ sơ tự nhập, hoặc sửa thông tin đã trích từ CV. Kỹ năng sửa ở phần riêng bên dưới. */
export function CvProfileForm({ profile, isSaving, onSave, onCancel }: CvProfileFormProps) {
  const id = useId()
  const [currentTitle, setCurrentTitle] = useState(profile?.currentTitle ?? '')
  const [summary, setSummary] = useState(profile?.summary ?? '')
  const total = profile?.totalMonthsExperience ?? null
  const [years, setYears] = useState(total === null ? '' : String(Math.floor(total / 12)))
  const [months, setMonths] = useState(total === null ? '' : String(total % 12))
  const [experiences, setExperiences] = useState<Experience[]>(
    (profile?.experiences ?? []).map((item) => ({
      key: newKey(),
      title: item.title ?? '',
      company: item.company ?? '',
      startDate: item.startDate ?? '',
      endDate: item.endDate ?? '',
      current: item.current,
      description: item.description ?? '',
    })),
  )
  const [educations, setEducations] = useState<Education[]>(
    (profile?.educations ?? []).map((item) => ({
      key: newKey(),
      school: item.school ?? '',
      degree: item.degree ?? '',
      major: item.major ?? '',
      startDate: year(item.startDate),
      endDate: year(item.endDate),
    })),
  )
  const [error, setError] = useState<string | null>(null)

  const updateExperience = (key: number, changes: Partial<Experience>) =>
    setExperiences((items) => items.map((item) => (item.key === key ? { ...item, ...changes } : item)))
  const updateEducation = (key: number, changes: Partial<Education>) =>
    setEducations((items) => items.map((item) => (item.key === key ? { ...item, ...changes } : item)))

  const invalidPeriod = (item: Experience) =>
    !item.current && item.startDate !== '' && item.endDate !== '' && item.endDate < item.startDate

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (experiences.some(invalidPeriod)) {
      setError('Thời gian kết thúc phải sau thời gian bắt đầu.')
      return
    }
    setError(null)
    const totalMonths =
      years.trim() === '' && months.trim() === '' ? null : Number(years || 0) * 12 + Number(months || 0)
    const result = await onSave({
      currentTitle,
      summary,
      totalMonthsExperience: totalMonths,
      experiences: experiences.map((item) => ({
        title: item.title,
        company: item.company,
        startDate: item.startDate,
        endDate: item.endDate,
        current: item.current,
        description: item.description,
      })),
      educations: educations.map((item) => ({
        school: item.school,
        degree: item.degree,
        major: item.major,
        startDate: item.startDate,
        endDate: item.endDate,
      })),
    })
    if (result) setError(result.message)
  }

  return (
    <form className={controls.stack} onSubmit={(event) => void submit(event)} noValidate>
      <div className={controls.row}>
        <label className={controls.field}>
          <span className={controls.label}>Vị trí hiện tại</span>
          <input
            className={controls.control}
            value={currentTitle}
            onChange={(event) => setCurrentTitle(event.target.value)}
            maxLength={255}
            placeholder="VD: Data Analyst"
          />
        </label>
        <div className={controls.field} role="group" aria-labelledby={`${id}-total`}>
          <span id={`${id}-total`} className={controls.label}>
            Tổng kinh nghiệm
          </span>
          <div className={styles.duration}>
            <input
              type="number"
              min={0}
              max={60}
              inputMode="numeric"
              value={years}
              onChange={(event) => setYears(event.target.value)}
              aria-label="Số năm kinh nghiệm"
            />
            <span>năm</span>
            <input
              type="number"
              min={0}
              max={11}
              inputMode="numeric"
              value={months}
              onChange={(event) => setMonths(event.target.value)}
              aria-label="Số tháng kinh nghiệm"
            />
            <span>tháng</span>
          </div>
          <p className={controls.hint}>Để trống để hệ thống tự tính từ các mục kinh nghiệm.</p>
        </div>
      </div>

      <label className={controls.field}>
        <span className={controls.label}>Tóm tắt</span>
        <textarea
          className={controls.control}
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          maxLength={3000}
          rows={4}
          placeholder="Vài câu giới thiệu về bạn: lĩnh vực, thế mạnh, mục tiêu."
        />
      </label>

      <section className={styles.group} aria-labelledby={`${id}-experiences`}>
        <h4 id={`${id}-experiences`}>Kinh nghiệm làm việc</h4>
        {experiences.length === 0 ? <p className={controls.hint}>Chưa có mục nào.</p> : null}
        {experiences.map((item, index) => (
          <div key={item.key} className={styles.item}>
            <div className={styles.itemHead}>
              <strong>Kinh nghiệm {index + 1}</strong>
              <div className={styles.itemActions}>
                <button
                  type="button"
                  onClick={() => setExperiences((items) => move(items, index, -1))}
                  disabled={index === 0}
                  aria-label="Đưa lên trên"
                >
                  <ArrowUp aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setExperiences((items) => move(items, index, 1))}
                  disabled={index === experiences.length - 1}
                  aria-label="Đưa xuống dưới"
                >
                  <ArrowDown aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setExperiences((items) => items.filter((other) => other.key !== item.key))}
                  aria-label={`Xóa kinh nghiệm ${index + 1}`}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className={controls.row}>
              <label className={controls.field}>
                <span className={controls.label}>Công ty</span>
                <input
                  className={controls.control}
                  value={item.company}
                  onChange={(event) => updateExperience(item.key, { company: event.target.value })}
                  maxLength={255}
                />
              </label>
              <label className={controls.field}>
                <span className={controls.label}>Chức danh (không bắt buộc)</span>
                <input
                  className={controls.control}
                  value={item.title}
                  onChange={(event) => updateExperience(item.key, { title: event.target.value })}
                  maxLength={255}
                />
              </label>
            </div>
            <div className={controls.row}>
              <label className={controls.field}>
                <span className={controls.label}>Từ tháng</span>
                <input
                  className={controls.control}
                  type="month"
                  value={item.startDate}
                  onChange={(event) => updateExperience(item.key, { startDate: event.target.value })}
                />
              </label>
              <label className={controls.field}>
                <span className={controls.label}>Đến tháng</span>
                <input
                  className={controls.control}
                  type="month"
                  value={item.current ? '' : item.endDate}
                  disabled={item.current}
                  aria-invalid={invalidPeriod(item)}
                  onChange={(event) => updateExperience(item.key, { endDate: event.target.value })}
                />
              </label>
            </div>
            <label className={controls.check}>
              <input
                type="checkbox"
                checked={item.current}
                onChange={(event) => updateExperience(item.key, { current: event.target.checked })}
              />
              Tôi đang làm việc ở đây
            </label>
            <label className={controls.field}>
              <span className={controls.label}>Mô tả công việc</span>
              <textarea
                className={controls.control}
                value={item.description}
                onChange={(event) => updateExperience(item.key, { description: event.target.value })}
                maxLength={4000}
                rows={3}
                placeholder="Việc bạn làm, công cụ đã dùng, kết quả đạt được."
              />
            </label>
          </div>
        ))}
        <button
          type="button"
          className={styles.add}
          onClick={() => setExperiences((items) => [...items, emptyExperience()])}
          disabled={experiences.length >= MAX_EXPERIENCES}
        >
          <Plus aria-hidden="true" /> Thêm kinh nghiệm
        </button>
      </section>

      <section className={styles.group} aria-labelledby={`${id}-educations`}>
        <h4 id={`${id}-educations`}>Học vấn</h4>
        {educations.length === 0 ? <p className={controls.hint}>Chưa có mục nào.</p> : null}
        {educations.map((item, index) => (
          <div key={item.key} className={styles.item}>
            <div className={styles.itemHead}>
              <strong>Học vấn {index + 1}</strong>
              <div className={styles.itemActions}>
                <button
                  type="button"
                  onClick={() => setEducations((items) => items.filter((other) => other.key !== item.key))}
                  aria-label={`Xóa học vấn ${index + 1}`}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            </div>
            <label className={controls.field}>
              <span className={controls.label}>Trường</span>
              <input
                className={controls.control}
                value={item.school}
                onChange={(event) => updateEducation(item.key, { school: event.target.value })}
                maxLength={255}
              />
            </label>
            <div className={controls.row}>
              <label className={controls.field}>
                <span className={controls.label}>Bằng cấp</span>
                <input
                  className={controls.control}
                  value={item.degree}
                  onChange={(event) => updateEducation(item.key, { degree: event.target.value })}
                  maxLength={255}
                  placeholder="VD: Cử nhân, Kỹ sư"
                />
              </label>
              <label className={controls.field}>
                <span className={controls.label}>Chuyên ngành</span>
                <input
                  className={controls.control}
                  value={item.major}
                  onChange={(event) => updateEducation(item.key, { major: event.target.value })}
                  maxLength={255}
                />
              </label>
            </div>
            <div className={controls.row}>
              <label className={controls.field}>
                <span className={controls.label}>Năm bắt đầu</span>
                <input
                  className={controls.control}
                  type="number"
                  min={1950}
                  max={2100}
                  inputMode="numeric"
                  value={item.startDate}
                  onChange={(event) => updateEducation(item.key, { startDate: event.target.value })}
                />
              </label>
              <label className={controls.field}>
                <span className={controls.label}>Năm tốt nghiệp</span>
                <input
                  className={controls.control}
                  type="number"
                  min={1950}
                  max={2100}
                  inputMode="numeric"
                  value={item.endDate}
                  onChange={(event) => updateEducation(item.key, { endDate: event.target.value })}
                />
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={styles.add}
          onClick={() => setEducations((items) => [...items, emptyEducation()])}
          disabled={educations.length >= MAX_EDUCATIONS}
        >
          <Plus aria-hidden="true" /> Thêm học vấn
        </button>
      </section>

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      <div className={controls.actions}>
        <button type="submit" className={controls.primary} disabled={isSaving}>
          {isSaving ? 'Đang lưu...' : 'Lưu hồ sơ'}
        </button>
        <button type="button" className={controls.ghost} onClick={onCancel} disabled={isSaving}>
          Hủy
        </button>
      </div>
    </form>
  )
}
