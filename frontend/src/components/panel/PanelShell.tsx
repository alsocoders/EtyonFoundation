import React, { useState } from 'react'
import { Outlet, Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  Menu,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { PanelSidebarNav } from '@/components/panel/PanelSidebarNav'
import { PanelSidebarUserFooter } from '@/components/panel/PanelSidebarUserFooter'
import { PanelGlobalSearch } from '@/components/panel/PanelGlobalSearch'
import { PanelFooter } from '@/components/panel/PanelFooter'
import { useStore } from '@/services/store'
import { toast } from 'sonner'

export function PanelShell() {
  const navigate = useNavigate()
  const {
    currentUser,
    currentRole,
    switchRole,
    logout,
    backendStatus,
  } = useStore()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const displayName = currentUser?.name || 'Staff User'
  const displayEmail = currentUser?.email || currentUser?.mobile || ''
  const displayRole = (currentUser?.role || 'Staff').replace(/_/g, ' ')

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleLogout = () => {
    logout()
    toast.info('You have logged out of your session.')
    navigate('/login')
  }

  return (
    <div className="panel-app flex min-h-screen w-full bg-[#f4f6fa] text-foreground font-sans">
      {/* 1. DESKTOP SIDEBAR - Executive Obsidian Slate */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-slate-800 bg-[#0b1329] text-slate-200 shrink-0 h-screen sticky top-0 z-30 select-none">
        {/* Sidebar Brand Header */}
        <div className="border-b border-slate-800/80 px-4 py-3 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-slate-800/60"
          >
            <div className="flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-600 text-white">
              <Building2 className="size-5" />
            </div>
            <div className="grid flex-1 text-left leading-tight">
              <span className="truncate text-sm font-bold text-white tracking-tight">Etyon Foundation</span>
              <span className="truncate text-[11px] text-slate-400 font-medium">Microfinance Core</span>
            </div>
          </Link>

        </div>

        {/* Scrollable Navigation */}
        <div className="sidebar-scroll flex-1 overflow-y-auto px-3 py-3">
          <PanelSidebarNav />
        </div>

        {/* Sidebar User Footer */}
        <div className="mt-auto border-t border-slate-800/80 p-3 shrink-0">
          <PanelSidebarUserFooter />
        </div>
      </aside>

      {/* 2. MOBILE DRAWER SHEET */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-72 max-w-[85vw] border-r border-slate-800 bg-[#0b1329] text-slate-200 flex flex-col">
          <div className="border-b border-slate-800/80 px-4 py-3 shrink-0">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl p-1.5"
            >
              <div className="flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-600 text-white">
                <Building2 className="size-5" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-bold text-white tracking-tight">Etyon Foundation</span>
                <span className="truncate text-[11px] text-slate-400 font-medium">Microfinance Core</span>
              </div>
            </Link>

          </div>

          <div className="sidebar-scroll flex-1 overflow-y-auto px-3 py-3">
            <PanelSidebarNav onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>

          <div className="mt-auto border-t border-slate-800/80 p-3 shrink-0">
            <PanelSidebarUserFooter />
          </div>
        </SheetContent>
      </Sheet>

      {/* 3. MAIN INSET CONTAINER */}
      <div className="flex flex-1 flex-col min-w-0 min-h-screen bg-[#f4f6fa]">
        {/* Sticky Top Header - High End FinTech Parity */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 backdrop-blur-sm px-3 sm:px-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            {/* Mobile Sidebar Trigger */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(true)}
              className="size-8 p-0 rounded-lg lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="size-4 text-slate-700" />
            </Button>

            {/* Interactive Global Search Input (Ctrl K) */}
            <PanelGlobalSearch className="w-full max-w-md" />
          </div>

          {/* Right Header Actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            {/* User Profile Dropdown Menu - Current Authenticated Operator */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 py-1 outline-none transition-colors hover:bg-slate-100 border border-transparent hover:border-slate-200 cursor-pointer"
                >
                  <div className="flex size-7 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                    {initials}
                  </div>
                  <div className="hidden min-w-0 text-left sm:block">
                    <p className="truncate text-xs font-semibold leading-none text-slate-900">{displayName}</p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-500 font-medium">{displayRole}</p>
                  </div>
                  <ChevronDown className="size-3.5 text-slate-400 hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-1 border border-slate-200 rounded-lg bg-white">
                <div className="px-2.5 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{displayEmail}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {displayRole}
                    </span>
                    {currentUser?.branchName && (
                      <span className="text-[10px] text-slate-500 truncate">
                        • {currentUser.branchName}
                      </span>
                    )}
                  </div>
                </div>

                <DropdownMenuItem asChild className="cursor-pointer text-xs py-2 mt-1">
                  <Link to="/profile">Operator Profile</Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild className="cursor-pointer text-xs py-2">
                  <Link to="/audit-logs">Activity Audit Logs</Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-xs py-2 text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                >
                  <LogOut className="size-3.5 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Page Workspace - Optimized compact padding */}
        <main className="flex-1 p-2 sm:p-3 lg:p-3.5 min-w-0">
          <div className="w-full">
            <Outlet />
          </div>
        </main>

        {/* Shish Panel Footer */}
        <PanelFooter />
      </div>
    </div>
  )
}

export default PanelShell
