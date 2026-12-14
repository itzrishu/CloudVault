import {
  Clock3,
  Cloud,
  Folder,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Star,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/files', label: 'My Files', icon: HardDrive },
  { to: '/folders', label: 'Folders', icon: Folder },
  { to: '/recent', label: 'Recent Files', icon: Clock3 },
  { to: '/starred', label: 'Starred Files', icon: Star },
  { to: '/trash', label: 'Trash', icon: Trash2 },
]

export default function AppShell() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/auth')
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-hidden bg-[#111827] px-4 py-5 text-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-2">
          <NavLink to="/dashboard" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-indigo-950/40">
              <Cloud size={23} />
            </span>
            <span className="text-xl font-bold tracking-tight">CloudVault</span>
          </NavLink>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X />
          </button>
        </div>
        <p className="mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">Workspace</p>
        <nav className="mt-3 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                }`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-1">
          <NavLink
            to="/profile"
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <UserRound size={19} /> Profile
          </NavLink>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut size={19} /> Logout
          </button>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
              {(user?.name || user?.email || 'U')[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>
      {open && <button className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} />}
      <main className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-slate-200/70 bg-white/85 px-5 backdrop-blur-xl lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu />
          </button>
          <div className="relative max-w-xl flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              placeholder="Search CloudVault..."
              onKeyDown={(event) => {
                if (event.key === 'Enter' && event.currentTarget.value.trim()) {
                  navigate(`/files?q=${encodeURIComponent(event.currentTarget.value.trim())}`)
                }
              }}
            />
          </div>
        </header>
        <div className="mx-auto max-w-[1440px] p-5 lg:p-9">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
