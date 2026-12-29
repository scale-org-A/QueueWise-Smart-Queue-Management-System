import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LogOut, LayoutDashboard, Ticket, List, Zap } from 'lucide-react'
import clsx from 'clsx'

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const handleLogout = () => { logout(); navigate('/login') }

  const navLinks = isAdmin
    ? [
        { to: '/admin',           icon: LayoutDashboard, label: 'Dashboard' },
        { to: '/queues',          icon: List,            label: 'Queues'    },
      ]
    : [
        { to: '/queues',          icon: List,            label: 'Queues'    },
        { to: '/my-tokens',       icon: Ticket,          label: 'My Tokens' },
      ]

  return (
    <header className="sticky top-0 z-50 bg-ink-900/80 backdrop-blur-md border-b border-ink-700">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-vivid flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <span className="font-display font-700 text-lg text-ink-50 group-hover:text-vivid transition-colors">
            QueueWise
          </span>
        </Link>

        {/* Nav links */}
        {user && (
          <nav className="hidden sm:flex items-center gap-1">
            {navLinks.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-display font-500 transition-all',
                  location.pathname.startsWith(to)
                    ? 'bg-ink-700 text-ink-50'
                    : 'text-ink-400 hover:text-ink-100 hover:bg-ink-800'
                )}
              >
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </nav>
        )}

        {/* User + logout */}
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-vivid/20 flex items-center justify-center">
                  <span className="text-xs font-display font-700 text-vivid">
                    {user.name[0].toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-ink-300">{user.name}</span>
                {isAdmin && (
                  <span className="badge bg-vivid/20 text-vivid text-[10px]">ADMIN</span>
                )}
              </div>
              <button onClick={handleLogout} className="btn-ghost py-1.5 px-3 text-xs">
                <LogOut size={14} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login"    className="btn-ghost py-1.5 px-3 text-xs">Login</Link>
              <Link to="/register" className="btn-primary py-1.5 px-3 text-xs">Register</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
