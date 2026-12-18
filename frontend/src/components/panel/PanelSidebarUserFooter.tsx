import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, UserRound, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/services/store'

export function PanelSidebarUserFooter() {
  const navigate = useNavigate()
  const { currentUser, logout } = useStore()

  const displayName = currentUser?.name || 'Staff User'
  const displayEmail = currentUser?.email || currentUser?.mobile || ''
  const displayRole = (currentUser?.role || 'Staff').replace(/_/g, ' ')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-slate-200 shadow-xs">
      <div className="flex items-center gap-2.5">
        <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-600 text-xs font-bold text-white ring-2 ring-blue-500/30">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-white leading-tight">{displayName}</p>
          <p className="truncate text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
            <span className="inline-block size-1.5 rounded-full bg-emerald-400" />
            <span className="capitalize">{displayRole.toLowerCase()}</span>
          </p>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        <Link
          to="/profile"
          className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 text-[11px] font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
        >
          <UserRound className="size-3" />
          Profile
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-rose-900/50 bg-rose-950/20 text-[11px] font-medium text-rose-300 hover:bg-rose-900/40 hover:text-rose-100 transition-colors cursor-pointer"
        >
          <LogOut className="size-3" />
          Log out
        </button>
      </div>
    </div>
  )
}

export default PanelSidebarUserFooter
