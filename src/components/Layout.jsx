import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  Bus,
  ClipboardCheck,
  Fuel,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'

const MENU = [
  { to: '/', label: 'Dashboard Utama', icon: LayoutDashboard, end: true },
  { to: '/damage-reports', label: 'Laporan Kerusakan (GPS)', icon: MapPinned },
  { to: '/workshop-approvals', label: 'Approval Bengkel', icon: Wrench },
  { to: '/ramp-check', label: 'Ramp Check P2H (Print)', icon: ClipboardCheck },
  { to: '/fuel-reports', label: 'Laporan BBM', icon: Fuel },
  { to: '/master-data', label: 'Master Armada & User', icon: Users },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  const sidebar = (
    <nav className="flex h-full flex-col bg-brand-900 text-white">
      <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4">
        <Bus size={24} />
        <div className="leading-tight">
          <p className="font-bold">UP Trandar</p>
          <p className="text-xs text-blue-200">Dishub Kota Denpasar</p>
        </div>
      </div>
      <ul className="flex-1 space-y-1 overflow-y-auto p-3">
        {MENU.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? 'bg-white/20 font-semibold' : 'text-blue-100 hover:bg-white/10'
                }`
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="border-t border-white/10 p-3">
        <p className="mb-2 truncate px-1 text-xs text-blue-200">Masuk sebagai {user?.name}</p>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-blue-100 hover:bg-white/10"
        >
          <LogOut size={16} /> Keluar
        </button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar desktop */}
      <aside className="hidden w-64 shrink-0 md:block">
        <div className="fixed inset-y-0 w-64">{sidebar}</div>
      </aside>

      {/* Sidebar mobile (drawer) */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">{sidebar}</div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <button onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <span className="font-semibold text-slate-800">Admin UP Trandar</span>
        </header>
        <main className="p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
