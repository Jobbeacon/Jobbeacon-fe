import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { FileText, PencilLine, ShieldCheck, Trash2, TriangleAlert, Upload, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/router/route-paths'
import { ErrorState } from '../../../shared/components/common/ErrorState'
import { LoadingState } from '../../../shared/components/common/LoadingState'
import { ConfirmModal } from '../../../shared/components/ui/Modal'
import type { CvActionError } from '../hooks/useCvProfile'
import type { CvProfile, CvProfileUpdate, SkillSearchItem } from '../types/candidate-profile.types'
import { CvProfileForm } from './CvProfileForm'
import { SkillSearch } from './SkillSearch'
import { hasCvConsent, saveCvConsent } from '../utils/cv-consent'
import styles from './CvProfileSection.module.css'

const MAX_CV_SIZE = 10 * 1024 * 1024

type CvProfileSectionProps = {
  profile: CvProfile | null
  isLoading: boolean
  error: string | null
  isUploading: boolean
  isDeleting: boolean
  isSaving: boolean
  onRetry: () => void
  onUpload: (file: File) => Promise<CvActionError | null>
  onSave: (update: CvProfileUpdate) => Promise<CvActionError | null>
  onDelete: () => Promise<CvActionError | null>
  onAddSkill: (skill: SkillSearchItem) => Promise<CvActionError | null>
  onRemoveSkill: (skillId: string) => Promise<CvActionError | null>
}

function validateCvFile(file: File) {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) return 'Chỉ hỗ trợ file PDF.'
  if (file.size > MAX_CV_SIZE) return 'File CV tối đa 10MB.'
  return null
}

function formatMonth(value: string | null) {
  if (!value) return null
  const [year, month] = value.split('-')
  return month ? `${month}/${year}` : year
}

function formatPeriod(start: string | null, end: string | null, current = false) {
  const from = formatMonth(start)
  const to = current ? 'Hiện tại' : formatMonth(end)
  if (!from && !to) return null
  return `${from ?? '?'} – ${to ?? '?'}`
}

/** Học vấn chỉ ghi năm: "2017 – 2021". */
function formatYears(start: string | null, end: string | null) {
  const from = start?.slice(0, 4)
  const to = end?.slice(0, 4)
  if (!from && !to) return null
  return `${from ?? '?'} – ${to ?? '?'}`
}

function formatExperience(months: number | null) {
  if (months === null || months <= 0) return null
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years ? `${years} năm` : null, rest ? `${rest} tháng` : null].filter(Boolean).join(' ')
}

export function CvProfileSection({
  profile,
  isLoading,
  error,
  isUploading,
  isDeleting,
  isSaving,
  onRetry,
  onUpload,
  onSave,
  onDelete,
  onAddSkill,
  onRemoveSkill,
}: CvProfileSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [actionError, setActionError] = useState<CvActionError | null>(null)
  const [lastFile, setLastFile] = useState<File | null>(null)
  const [confirming, setConfirming] = useState<'consent' | 'upload' | 'delete' | null>(null)
  const [editing, setEditing] = useState(false)

  const upload = async (file: File) => {
    setActionError(null)
    setLastFile(file)
    const result = await onUpload(file)
    setActionError(result)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const invalid = validateCvFile(file)
    if (invalid) {
      setActionError({ message: invalid, retryable: false })
      return
    }
    void upload(file)
  }

  // Upload CV thay vị trí, tóm tắt, kinh nghiệm, học vấn và kỹ năng của CV cũ; kỹ năng tự thêm được giữ.
  const needsUploadWarning = Boolean(profile?.hasCv)

  const openFilePicker = () => inputRef.current?.click()

  // Lần đầu tải CV trên trình duyệt này: hỏi đồng ý cho AI phân tích CV. Thay CV cũ thì hộp thoại thay thế
  // nhắc lại điều này nên không hỏi riêng.
  const pickFile = () => {
    if (needsUploadWarning) setConfirming('upload')
    else if (!hasCvConsent()) setConfirming('consent')
    else openFilePicker()
  }

  const confirmUpload = () => {
    saveCvConsent()
    setConfirming(null)
    // Vẫn trong sự kiện click của user nên trình duyệt cho mở hộp chọn file.
    openFilePicker()
  }

  const saveProfile = async (update: CvProfileUpdate) => {
    setActionError(null)
    setLastFile(null)
    const result = await onSave(update)
    if (!result) setEditing(false)
    return result
  }

  const confirmDelete = async () => {
    setActionError(null)
    setLastFile(null)
    const result = await onDelete()
    setConfirming(null)
    setActionError(result)
  }

  const handleAddSkill = async (skill: SkillSearchItem) => {
    setActionError(null)
    setLastFile(null)
    setActionError(await onAddSkill(skill))
  }

  const handleRemoveSkill = async (skillId: string) => {
    setActionError(null)
    setLastFile(null)
    setActionError(await onRemoveSkill(skillId))
  }

  const busy = isUploading || isDeleting || isSaving
  const hasCv = profile?.hasCv ?? false
  const skills = profile?.skills ?? []
  const experience = formatExperience(profile?.totalMonthsExperience ?? null)

  return (
    <section className={styles.card} aria-labelledby="cv-profile-title">
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h2 id="cv-profile-title">CV & kỹ năng</h2>
          <p>Tải CV (PDF) để hệ thống tự trích xuất, hoặc tự nhập kinh nghiệm, học vấn và kỹ năng.</p>
        </div>
        {hasCv && !isUploading && !editing ? (
          <div className={styles.headerActions}>
            <button type="button" className={styles.secondary} onClick={() => setEditing(true)} disabled={busy}>
              <PencilLine aria-hidden="true" /> Chỉnh sửa
            </button>
            <button type="button" className={styles.secondary} onClick={pickFile} disabled={busy}>
              <Upload aria-hidden="true" /> Tải CV khác
            </button>
            <button type="button" className={styles.danger} onClick={() => setConfirming('delete')} disabled={busy}>
              <Trash2 aria-hidden="true" /> {isDeleting ? 'Đang xóa...' : 'Xóa CV'}
            </button>
          </div>
        ) : null}
      </div>

      <ConfirmModal
        open={confirming === 'consent'}
        title="Cho phép AI đọc CV?"
        description={
          <>
            <p>
              CV sẽ được AI phân tích để trích xuất vị trí, kinh nghiệm, học vấn và kỹ năng.
            </p>
            <p>
              JobBeacon không lưu file PDF và không lưu số điện thoại, email, địa chỉ trong CV. Xem{' '}
              <Link to={ROUTE_PATHS.PRIVACY} target="_blank" rel="noreferrer">
                Chính sách bảo mật
              </Link>
              .
            </p>
          </>
        }
        confirmLabel="Đồng ý và chọn file"
        icon={<ShieldCheck />}
        onConfirm={confirmUpload}
        onCancel={() => setConfirming(null)}
      />

      <ConfirmModal
        open={confirming === 'upload'}
        title="Thay hồ sơ hiện tại?"
        description={
          <>
            <p>
              Vị trí, tóm tắt, kinh nghiệm và học vấn hiện tại (kể cả phần bạn đã sửa hoặc tự nhập) sẽ được thay bằng
              thông tin trích từ CV mới.
            </p>
            <p>Các kỹ năng bạn tự thêm vẫn được giữ.</p>
            <p>CV mới cũng được AI phân tích; file PDF không được lưu.</p>
          </>
        }
        confirmLabel="Chọn file CV"
        icon={<TriangleAlert />}
        onConfirm={confirmUpload}
        onCancel={() => setConfirming(null)}
      />

      <ConfirmModal
        open={confirming === 'delete'}
        title="Xóa CV?"
        description={
          <>
            <p>Hồ sơ (kể cả phần tự nhập) và toàn bộ kỹ năng, kể cả kỹ năng tự thêm, sẽ bị xóa.</p>
            <p>Sở thích tìm việc vẫn được giữ nguyên.</p>
          </>
        }
        confirmLabel="Xóa CV"
        tone="danger"
        icon={<Trash2 />}
        isBusy={isDeleting}
        busyLabel="Đang xóa…"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setConfirming(null)}
      />

      <input
        ref={inputRef}
        className={styles.hiddenInput}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        tabIndex={-1}
        aria-hidden="true"
      />

      {actionError ? (
        <div className={styles.actionError} role="alert">
          <span>{actionError.message}</span>
          {actionError.retryable && lastFile ? (
            <button type="button" onClick={() => void upload(lastFile)} disabled={busy}>
              Thử lại
            </button>
          ) : null}
        </div>
      ) : null}

      {isLoading ? <LoadingState label="Đang tải CV..." /> : null}
      {!isLoading && error ? <ErrorState message={error} onRetry={onRetry} /> : null}

      {isUploading ? (
        <LoadingState label="Đang phân tích CV, có thể mất tới 40 giây..." />
      ) : !isLoading && !error ? (
        <div className={styles.body}>
          {editing ? (
            <CvProfileForm
              profile={profile}
              isSaving={isSaving}
              onSave={saveProfile}
              onCancel={() => setEditing(false)}
            />
          ) : null}

          {!hasCv && !editing ? (
            <>
              <button type="button" className={styles.dropzone} onClick={pickFile} disabled={busy}>
                <FileText aria-hidden="true" />
                <strong>{profile ? 'Chưa có CV · Chọn file CV' : 'Chọn file CV'}</strong>
                <span>PDF, tối đa 10MB, không đặt mật khẩu</span>
              </button>
              <p className={styles.aiNote}>
                CV sẽ được AI phân tích để trích xuất thông tin; JobBeacon không lưu file PDF.{' '}
                <Link to={ROUTE_PATHS.PRIVACY}>Chính sách bảo mật</Link>
              </p>
              <button type="button" className={styles.manualEntry} onClick={() => setEditing(true)} disabled={busy}>
                <PencilLine aria-hidden="true" /> Không có file CV? Tự nhập hồ sơ
              </button>
            </>
          ) : null}

          {!editing && hasCv && profile && (profile.currentTitle || experience) ? (
            <p className={styles.meta}>
              {profile.currentTitle ? <strong>{profile.currentTitle}</strong> : null}
              {profile.currentTitle && experience ? ' · ' : null}
              {experience ? `${experience} kinh nghiệm` : null}
            </p>
          ) : null}
          {!editing && hasCv && profile?.summary ? <p className={styles.summary}>{profile.summary}</p> : null}

          {/* Kỹ năng sửa ngay ở đây, không qua form: ẩn khi đang sửa hồ sơ cho khỏi lẫn với nút Lưu. */}
          {!editing ? (
            <>
              <h3>Kỹ năng</h3>
              {skills.length > 0 ? (
                <ul className={styles.skills}>
                  {skills.map((skill) => (
                    <li
                      key={skill.skillId}
                      className={styles.skill}
                      title={skill.manual ? 'Bạn tự thêm: được giữ khi tải CV mới' : 'Trích từ CV'}
                    >
                      {skill.name}
                      <button
                        type="button"
                        onClick={() => void handleRemoveSkill(skill.skillId)}
                        aria-label={`Xóa kỹ năng ${skill.name}`}
                      >
                        <X aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.empty}>Chưa có kỹ năng nào.</p>
              )}
              <SkillSearch
                existingSkillIds={new Set(skills.map((skill) => skill.skillId))}
                onSelect={(skill) => void handleAddSkill(skill)}
                disabled={busy}
              />
            </>
          ) : null}

          {!editing && hasCv && profile && profile.experiences.length > 0 ? (
            <>
              <h3>Kinh nghiệm</h3>
              <ul className={styles.timeline}>
                {profile.experiences.map((item, index) => (
                  <li key={`${item.company}-${item.title}-${index}`}>
                    {/* Chỉ công ty + thời gian: chức danh từng nơi thường không có, mô tả quá dài để đọc ở đây
                        (vẫn được lưu, dùng cho gợi ý việc làm và sửa trong form). */}
                    <strong>{item.company || item.title || 'Công ty chưa rõ'}</strong>
                    {formatPeriod(item.startDate, item.endDate, item.current) ? (
                      <small>{formatPeriod(item.startDate, item.endDate, item.current)}</small>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {!editing && hasCv && profile && profile.educations.length > 0 ? (
            <>
              <h3>Học vấn</h3>
              <ul className={styles.timeline}>
                {profile.educations.map((item, index) => (
                  <li key={`${item.school}-${index}`}>
                    <strong>{item.school || 'Trường chưa rõ'}</strong>
                    {item.degree || item.major ? (
                      <span> · {[item.degree, item.major].filter(Boolean).join(', ')}</span>
                    ) : null}
                    {formatYears(item.startDate, item.endDate) ? (
                      <small>{formatYears(item.startDate, item.endDate)}</small>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
