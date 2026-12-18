import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { UserRole } from '@/types'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal'
import {
  Bell,
  Search,
  Building2,
  User as UserIcon,
  LogOut,
  Key,
  Shield,
  Menu,
  CheckCircle,
  ExternalLink,
} from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'

interface AppHeaderProps {
  onToggleMobileMenu?: () => void
}

export const AppHeader: React.FC<AppHeaderProps> = ({ onToggleMobileMenu }) => {
  const {
    currentUser,
    currentRole,
    switchRole,
    branches,
    currentBranchId,
    setCurrentBranchId,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useStore()

  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const unreadNotifs = notifications.filter((n) => !n.read)
  const currentBranch = branches.find((b) => b.id === currentBranchId) || branches[0]

  // Role display label
  const roleNameMap: Record<UserRole, { label: string; color: string }> = {
    SUPER_ADMIN: { label: 'Super Admin', color: 'bg-indigo-100 text-indigo-800' },
    BRANCH_MANAGER: { label: 'Branch Manager', color: 'bg-emerald-100 text-emerald-800' },
    ACCOUNTANT: { label: 'Accountant', color: 'bg-amber-100 text-amber-800' },
    FIELD_OFFICER: { label: 'Field Officer', color: 'bg-blue-100 text-blue-800' },
  }

  const handleRoleChange = (role: UserRole) => {
    switchRole(role)
    toast.info(`Switched view to ${roleNameMap[role].label}`)
    navigate('/')
  }

  const handleLogout = () => {
    toast.success('Logged out successfully')
    navigate('/login')
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 backdrop-blur-xs no-print">
        {/* Left: Mobile hamburger & Page Breadcrumb Title */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleMobileMenu}
            className="md:hidden text-slate-600"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="hidden sm:block">
            <h1 className="text-base font-bold text-slate-900 leading-tight">
              Etyon Foundation
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Loan & Microfinance Operations System
            </p>
          </div>
        </div>

        {/* Center: Global Search Trigger Button */}
        <div className="flex-1 max-w-md mx-4 hidden md:block">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-1.5 text-xs text-slate-400 hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span>Search customer, loan code, UTR, receipt...</span>
            </div>
            <kbd className="hidden lg:inline-block rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200">
              Ctrl+K
            </kbd>
          </button>
        </div>

        {/* Right Action Icons: Branch, Role Switcher, Notifications, Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mobile search button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen(true)}
            className="md:hidden text-slate-600"
          >
            <Search className="h-5 w-5" />
          </Button>

          {/* Current Branch Indicator (Super Admin can switch, others fixed) */}
          {currentRole === 'SUPER_ADMIN' ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden lg:flex items-center gap-1.5 h-8 text-xs font-medium">
                  <Building2 className="h-3.5 w-3.5 text-slate-500" />
                  <span className="truncate max-w-[140px]">{currentBranch.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-white">
                <DropdownMenuLabel>Select Branch Context</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {branches.map((b) => (
                  <DropdownMenuItem
                    key={b.id}
                    onClick={() => {
                      setCurrentBranchId(b.id)
                      toast.success(`Switched branch to ${b.name}`)
                    }}
                    className={b.id === currentBranchId ? 'bg-indigo-50 font-semibold text-indigo-700' : ''}
                  >
                    {b.name} ({b.code})
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700">
              <Building2 className="h-3.5 w-3.5 text-slate-500" />
              <span>{currentUser.branchName || 'No branch'}</span>
            </div>
          )}

          {/* Notification Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative text-slate-600 hover:text-slate-900">
                <Bell className="h-5 w-5" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadNotifs.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0 bg-white shadow-xl rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between p-3.5 border-b border-slate-100">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-slate-900">Notifications</span>
                  {unreadNotifs.length > 0 && (
                    <Badge variant="destructive" className="h-5 text-[10px] px-1.5">
                      {unreadNotifs.length} new
                    </Badge>
                  )}
                </div>
                {unreadNotifs.length > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[11px] text-indigo-600 hover:underline font-medium cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id)
                        if (n.link) navigate(n.link)
                      }}
                      className={`p-3 text-xs transition-colors cursor-pointer hover:bg-slate-50 ${
                        !n.read ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{n.createdAt}</span>
                      </div>
                      <p className="text-slate-600 mt-0.5 line-clamp-2">{n.description}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No new notifications
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 p-1.5 h-auto rounded-xl">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-semibold text-xs">
                  {currentUser.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-semibold text-slate-900 leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {currentUser.employeeId}
                  </div>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 bg-white">
              <DropdownMenuLabel>
                <div className="font-semibold text-xs">{currentUser.name}</div>
                <div className="text-[11px] text-slate-500 font-normal">{currentUser.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => toast.info(`Logged in as ${currentUser.name} (${currentUser.employeeId})`)}>
                <UserIcon className="mr-2 h-4 w-4 text-slate-500" />
                <span>My Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast.info('Password reset link sent to registered email')}>
                <Key className="mr-2 h-4 w-4 text-slate-500" />
                <span>Change Password</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-rose-600 focus:bg-rose-50 focus:text-rose-700">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <GlobalSearchModal open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  )
}
