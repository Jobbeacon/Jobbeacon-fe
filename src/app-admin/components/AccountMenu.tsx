import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LogOut } from 'lucide-react'
import { MonoMark, useToast } from '../../shared/components/admin'

type AccountMenuProps = {
  name: string
  email: string
  avatarUrl?: string | null
  onSignOut: () => Promise<void>
}

// Tài khoản ở góc phải trên: bấm avatar/tên mới mở menu có "Đăng xuất" (không để nút đăng xuất lộ sẵn dễ bấm nhầm).
export function AccountMenu({ name, email, avatarUrl, onSignOut }: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const signOut = () => {
    setOpen(false)
    onSignOut().catch(() => toast('Không thể đăng xuất. Vui lòng thử lại.'))
  }

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="account-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Tài khoản ${name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <MonoMark name={name} avatarUrl={avatarUrl} />
        <span className="topbar-who">
          <span className="who-name">{name}</span>
          {name !== email ? <span className="who-sub">{email}</span> : null}
        </span>
        <ChevronDown className="account-menu__chevron" aria-hidden="true" strokeWidth={1.8} />
      </button>

      {open ? (
        <div className="account-menu__panel" role="menu" aria-label="Tài khoản">
          <div className="account-menu__head">
            <span className="who-name" title={name}>
              {name}
            </span>
            <span className="who-sub" title={email}>
              {email}
            </span>
          </div>
          <button type="button" role="menuitem" className="account-menu__item account-menu__item--danger" onClick={signOut}>
            <LogOut aria-hidden="true" strokeWidth={1.8} />
            Đăng xuất
          </button>
        </div>
      ) : null}
    </div>
  )
}
