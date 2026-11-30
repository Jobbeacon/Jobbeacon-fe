import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AlertCircle, ArrowUpRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { getUserSiteUrl } from '../../app/config/env'
import { getAuthErrorMessage, loginWithEmail, logout } from '../../features/auth/api/auth.api'
import { ApiError } from '../../shared/api/api-client'
import { useTheme } from '../../shared/components/admin'
import { brandLogo } from '../utils/brand-logo'
import { DENIED_MESSAGE, getMe, isActiveAdmin } from '../api/me.api'
import { useAdminAuthState } from '../session/use-auth-state'

type Verdict = { uid: string; admin: boolean; error?: string }

// Admin chỉ đăng nhập bằng email/mật khẩu (không có Google).
export function AdminLoginPage() {
  const { user } = useAdminAuthState()
  const { theme } = useTheme()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(searchParams.get('denied') ? DENIED_MESSAGE : '')
  const [submitting, setSubmitting] = useState(false)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const uid = user?.uid ?? null
  const userSiteUrl = getUserSiteUrl()

  // Đã đăng nhập Firebase → hỏi backend xem có phải admin không.
  useEffect(() => {
    if (!uid) {
      return
    }
    const controller = new AbortController()
    getMe(controller.signal)
      .then((me) => {
        if (controller.signal.aborted) return
        const admin = isActiveAdmin(me)
        setVerdict({ uid, admin })
        if (!admin) {
          setError(DENIED_MESSAGE)
          void logout().catch(() => undefined)
        }
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        const denied = reason instanceof ApiError && reason.status === 403
        const message = denied
          ? DENIED_MESSAGE
          : reason instanceof Error
            ? reason.message
            : 'Không thể kiểm tra quyền quản trị.'
        setVerdict({ uid, admin: false, error: message })
        setError(message)
        void logout().catch(() => undefined)
      })
    return () => controller.abort()
  }, [uid])

  const verifying = uid !== null && verdict?.uid !== uid
  const busy = submitting || verifying

  if (uid && verdict?.uid === uid && verdict.admin) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await loginWithEmail({ email, password })
    } catch (reason) {
      setError(getAuthErrorMessage(reason))
    } finally {
      setSubmitting(false)
    }
  }

  const buttonLabel = submitting ? 'Đang đăng nhập...' : verifying ? 'Đang xác minh quyền...' : 'Đăng nhập'

  return (
    <div className="gate">
      <main className="gate-card">
        <div className="gate-brand">
          <img className="gate-logo" src={brandLogo(theme)} alt="JobBeacon" />
          <span className="brand-tag">Admin</span>
        </div>

        <h1 className="gate-title">Đăng nhập quản trị</h1>
        <p className="gate-lead">Dành cho tài khoản quản trị viên của JobBeacon.</p>

        {error ? (
          <div className="gate-alert" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <form className="gate-form" onSubmit={(event) => void handleSubmit(event)}>
          <label className="field">
            <span>Email</span>
            <div className="input-wrap">
              <Mail className="input-icon" size={16} aria-hidden="true" />
              <input
                name="email"
                type="email"
                autoComplete="username"
                autoFocus
                required
                disabled={busy}
                placeholder="ten@jobbeacon.vn"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError('')
                }}
              />
            </div>
          </label>

          <label className="field">
            <span>Mật khẩu</span>
            <div className="input-wrap">
              <Lock className="input-icon" size={16} aria-hidden="true" />
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={busy}
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError('')
                }}
              />
              <button
                className="input-action"
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </label>

          <button className="btn gate-submit" type="submit" disabled={busy} aria-busy={submitting || verifying}>
            {submitting || verifying ? <span className="btn-spinner" aria-hidden="true" /> : null}
            {buttonLabel}
          </button>
        </form>

        {userSiteUrl ? (
          <p className="gate-foot">
            Bạn đang tìm việc?{' '}
            <a href={userSiteUrl}>
              Đến trang JobBeacon <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </p>
        ) : null}
      </main>
    </div>
  )
}
