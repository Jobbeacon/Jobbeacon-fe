import { Activity, Bot, BriefcaseBusiness, Building2, Layers, LayoutGrid, Moon, Sun, Tag, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { NotificationsProvider } from '../../features/notifications/store/NotificationsProvider'
import { useTheme } from '../../shared/components/admin'
import { AccountMenu } from '../components/AccountMenu'
import { AlertBell } from '../components/AlertBell'
import { useAdminSession } from '../session/admin-session'
import { brandLogo } from '../utils/brand-logo'

const NAV_ITEMS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Tổng quan', icon: LayoutGrid },
  { to: '/jobs', label: 'Việc làm', icon: BriefcaseBusiness },
  { to: '/companies', label: 'Công ty', icon: Building2 },
  { to: '/users', label: 'Người dùng', icon: Users },
  { to: '/categories', label: 'Danh mục ngành', icon: Layers },
  { to: '/skills', label: 'Kỹ năng', icon: Tag },
  { to: '/agent-stats', label: 'Thống kê Agent', icon: Bot },
  { to: '/monitoring', label: 'Giám sát hệ thống', icon: Activity },
]

export function AdminLayout() {
  const { me, signOut } = useAdminSession()
  const name = me.displayName?.trim() || me.email
  const { theme, setTheme } = useTheme()

  return (
    // Cảnh báo hệ thống (ADMIN_ALERT) đến qua notification-service, realtime bằng SSE.
    <NotificationsProvider>
      <div className="shell">
        <aside className="sidebar">
          <Link className="sidebar-brand" to="/" aria-label="JobBeacon">
            <img className="brand-logo" src={brandLogo(theme)} alt="JobBeacon" />
            <span className="brand-tag">Admin</span>
          </Link>
          <nav className="sidebar-nav">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              // NavLink tự gắn aria-current="page" khi đang ở trang đó.
              <NavLink key={to} to={to} end={to === '/'}>
                <Icon aria-hidden="true" strokeWidth={1.8} />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="main">
          {/* Góc phải trên: cảnh báo hệ thống, đổi giao diện, tài khoản. */}
          <header className="topbar">
            <AlertBell />
            <button
              type="button"
              className="theme-toggle"
              title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun aria-hidden="true" strokeWidth={1.8} /> : <Moon aria-hidden="true" strokeWidth={1.8} />}
            </button>
            <span className="topbar-sep" aria-hidden="true" />
            <AccountMenu name={name} email={me.email} avatarUrl={me.avatarUrl} onSignOut={signOut} />
          </header>
          <Outlet />
        </div>
      </div>
    </NotificationsProvider>
  )
}
