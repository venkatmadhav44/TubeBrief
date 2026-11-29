import { LogOut, Tv2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { showToast } from '../ui/Toast'

function getInitials(name = '') {
  return name.trim().split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() || '?'
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    showToast('Signed out successfully', 'success')
    navigate('/auth')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800" style={{ background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(16px)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #dc2626, #7c3aed)' }}>
            <Tv2 size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">
            <span className="gradient-text">Tube</span>
            <span className="text-zinc-100">Brief</span>
          </span>
        </div>

        {/* Right side */}
        {user && (
          <div className="flex items-center gap-3">
            {/* Avatar + name */}
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ background: 'linear-gradient(135deg, #dc2626, #7c3aed)' }}
                title={user.full_name}
              >
                {getInitials(user.full_name)}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-sm font-medium text-zinc-200 leading-none">{user.full_name}</p>
                <p className="text-xs text-zinc-500 leading-none mt-0.5">{user.email}</p>
              </div>
            </div>

            {/* Divider */}
            <div className="w-px h-5 bg-zinc-700" />

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-red-400
                transition-colors px-2 py-1.5 rounded-lg hover:bg-red-500/10"
              aria-label="Sign out"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
