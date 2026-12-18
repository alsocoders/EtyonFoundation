import React, { useEffect, useState, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  MapPin,
  FileText,
  Wallet,
  Landmark,
  Shield,
  Settings,
  ChevronRight,
  Clock,
  Banknote,
  Receipt,
  UserCheck,
  FolderTree,
  Building2,
  Package,
  MapPinned,
  FileBarChart,
} from 'lucide-react'
import { useStore } from '@/services/store'
import { cn } from '@/lib/utils'
import { UserRole } from '@/types'

export interface NavChildItem {
  id: string
  label: string
  href: string
  badge?: number | string
  badgeColor?: string
}

export interface NavItem {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  href?: string
  badge?: number | string
  badgeColor?: string
  children?: NavChildItem[]
  roles?: UserRole[]
}

export function PanelSidebarNav({
  onCloseMobile,
}: {
  onCloseMobile?: () => void
}) {
  const location = useLocation()
  const pathname = location.pathname

  const linkMatches = (href: string) => {
    if (!href || href === '/') return pathname === '/'
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  const childIsCurrent = (href: string, siblings: { href: string }[]) => {
    if (!linkMatches(href)) return false
    return !siblings.some((other) => other.href !== href && other.href.length > href.length && linkMatches(other.href))
  }
  const { customers, applications, currentUser } = useStore()
  const userRole = currentUser?.role || 'SUPER_ADMIN'

  // Live count badges
  const pendingKYCCount = useMemo(
    () => customers.filter((c) => c.kycStatus === 'PENDING').length,
    [customers]
  )
  const pendingApprovalsCount = useMemo(
    () => applications.filter((a) => a.status === 'APPLIED' || a.status === 'FO_VERIFIED').length,
    [applications]
  )
  const readyDisbursementCount = useMemo(
    () => applications.filter((a) => a.status === 'READY_FOR_DISBURSEMENT' || a.status === 'BM_APPROVED').length,
    [applications]
  )
  // Clean, flat menu item definitions tailored strictly by role (NO GROUP HEADERS)
  const allNavItems: NavItem[] = useMemo(() => {
    switch (userRole) {
      case 'BRANCH_MANAGER':
        return [
          {
            id: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/',
          },
          {
            id: 'centres-groups',
            label: 'Centres & Groups',
            icon: MapPin,
            children: [
              { id: 'centres-list', label: 'Centres', href: '/centres' },
              { id: 'groups-list', label: 'Groups', href: '/groups' },
            ],
          },
          {
            id: 'customers',
            label: 'Customers',
            icon: Users,
            href: '/customers',
            badge: pendingKYCCount > 0 ? pendingKYCCount : undefined,
            badgeColor: 'bg-amber-500 text-white',
          },
          {
            id: 'product-master',
            label: 'Products',
            icon: Package,
            href: '/products',
          },
          {
            id: 'loan-approvals',
            label: 'Loans',
            icon: FileText,
            href: '/loans/pending-approval',
            badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
            badgeColor: 'bg-blue-600 text-white',
          },
          {
            id: 'today-collections',
            label: 'Collections',
            icon: Wallet,
            href: '/collections/today-due',
          },
          {
            id: 'vault-reconciliation',
            label: 'Accounts',
            icon: Landmark,
            href: '/finance/reconciliation',
          },
          {
            id: 'reports',
            label: 'Reports',
            icon: FileBarChart,
            href: '/reports',
          },
          {
            id: 'branch-staff',
            label: 'Users',
            icon: Shield,
            href: '/users',
          },
        ]

      case 'ACCOUNTANT':
        return [
          {
            id: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/',
          },
          {
            id: 'loans',
            label: 'Loans',
            icon: FileText,
            href: '/loans/applications',
            badge: readyDisbursementCount > 0 ? readyDisbursementCount : undefined,
            badgeColor: 'bg-emerald-600 text-white',
          },
          {
            id: 'collections',
            label: 'Collections',
            icon: Wallet,
            href: '/collections/today-due',
          },
          {
            id: 'cash-vault',
            label: 'Cash',
            icon: Banknote,
            href: '/finance/cash-collection',
          },
          {
            id: 'bank-deposits',
            label: 'Bank deposit',
            icon: Landmark,
            href: '/finance/bank-deposit',
          },
          {
            id: 'reconciliation',
            label: 'Reconcile',
            icon: Receipt,
            href: '/finance/reconciliation',
          },
          {
            id: 'receipts',
            label: 'Receipts',
            icon: FileText,
            href: '/finance/receipts',
          },
          {
            id: 'customers',
            label: 'Customers',
            icon: Users,
            href: '/customers',
          },
          {
            id: 'reports',
            label: 'Reports',
            icon: FileBarChart,
            href: '/reports',
          },
        ]

      case 'FIELD_OFFICER':
        return [
          {
            id: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/',
          },
          {
            id: 'today-dues',
            label: "Today's due",
            icon: Wallet,
            href: '/collections/today-due',
          },
          {
            id: 'new-borrower',
            label: 'Add customer',
            icon: UserCheck,
            href: '/customers/new',
          },
          {
            id: 'centres-groups',
            label: 'Centres & Groups',
            icon: MapPin,
            children: [
              { id: 'my-centres', label: 'Centres', href: '/centres' },
              { id: 'my-groups', label: 'Groups', href: '/groups' },
            ],
          },
          {
            id: 'my-borrowers',
            label: 'Customers',
            icon: FolderTree,
            href: '/customers',
          },
          {
            id: 'loan-applications',
            label: 'Loans',
            icon: FileText,
            href: '/loans/applications',
          },
          {
            id: 'collection-history',
            label: 'History',
            icon: Clock,
            href: '/collections/history',
          },
          {
            id: 'cash-handover',
            label: 'Cash',
            icon: Banknote,
            href: '/finance/cash-collection',
          },
        ]

      case 'SUPER_ADMIN':
      default:
        return [
          {
            id: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: '/',
          },
          {
            id: 'customers',
            label: 'Customers',
            icon: Users,
            href: '/customers',
            badge: pendingKYCCount > 0 ? pendingKYCCount : undefined,
            badgeColor: 'bg-amber-500 text-white',
          },
          {
            id: 'centres-groups',
            label: 'Centres & Groups',
            icon: MapPin,
            children: [
              { id: 'centres-list', label: 'Centres', href: '/centres' },
              { id: 'groups-list', label: 'Groups', href: '/groups' },
            ],
          },
          {
            id: 'product-master',
            label: 'Products',
            icon: Package,
            href: '/products',
          },
          {
            id: 'loans',
            label: 'Loans',
            icon: FileText,
            href: '/loans/applications',
            badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
            badgeColor: 'bg-blue-600 text-white',
          },
          {
            id: 'collections',
            label: 'Collections',
            icon: Wallet,
            href: '/collections/today-due',
          },
          {
            id: 'reports',
            label: 'Reports',
            icon: FileBarChart,
            href: '/reports',
          },
          {
            id: 'location-master',
            label: 'Location',
            icon: MapPinned,
            children: [
              { id: 'states', label: 'States', href: '/locations/states' },
              { id: 'districts', label: 'Districts', href: '/locations/districts' },
              { id: 'blocks', label: 'Blocks', href: '/locations/blocks' },
            ],
          },
          {
            id: 'branches',
            label: 'Branches',
            icon: Building2,
            href: '/branches',
          },
          {
            id: 'users',
            label: 'Users',
            icon: Shield,
            href: '/users',
          },
          {
            id: 'settings',
            label: 'Settings',
            icon: Settings,
            href: '/settings',
          },
        ]
    }
  }, [userRole, pendingKYCCount, pendingApprovalsCount, readyDisbursementCount])

  // Track expanded parent items
  const [openParents, setOpenParents] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    allNavItems.forEach((item) => {
      if (item.children) {
        const isChildActive = item.children.some(
          (c) => pathname === c.href || (c.href !== '/' && pathname.startsWith(c.href))
        )
        if (isChildActive) initial[item.id] = true
      }
    })
    return initial
  })

  const toggleParent = (id: string) => {
    setOpenParents((prev) => (prev[id] ? {} : { [id]: true }))
  }

  useEffect(() => {
    const activeId = allNavItems.find((item) =>
      item.children?.some((child) => childIsCurrent(child.href, item.children || []))
    )?.id
    if (activeId) setOpenParents({ [activeId]: true })
  }, [pathname])

  return (
    <nav className="space-y-1">
      {allNavItems.map((item) => {
        const Icon = item.icon
        const hasChildren = Boolean(item.children && item.children.length > 0)
        const isOpen = openParents[item.id]
        const isDirectActive = item.href ? linkMatches(item.href) : false
        const isChildActive = item.children?.some((c) => childIsCurrent(c.href, item.children || []))
        const isActive = isDirectActive || isChildActive

        if (hasChildren && item.children) {
          return (
            <div key={item.id} className="space-y-0.5">
              <button
                type="button"
                data-sidebar="menu-button"
                data-active={isActive}
                onClick={() => toggleParent(item.id)}
                className={cn(
                  'flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer select-none',
                  isActive
                    ? 'bg-slate-800/90 text-white font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={cn('size-4 shrink-0', isActive ? 'text-blue-400' : 'text-slate-400')} />
                  <span className="truncate">{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none',
                        item.badgeColor || 'bg-blue-600 text-white'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight
                    className={cn(
                      'size-3.5 transition-transform duration-200',
                      isActive ? 'text-slate-200' : 'text-slate-400',
                      isOpen && 'rotate-90'
                    )}
                  />
                </div>
              </button>

              {/* Collapsible Submenu */}
              {isOpen && (
                <div className="ml-3.5 pl-2.5 border-l border-slate-800/80 space-y-1 pt-1 pb-1">
                  {item.children.map((child) => {
                    const childActive = childIsCurrent(child.href, item.children || [])

                    return (
                      <Link
                        key={child.id}
                        to={child.href}
                        onClick={onCloseMobile}
                        className={cn(
                          'flex h-8 items-center justify-between rounded-md px-2.5 text-xs font-medium transition-all',
                          childActive
                            ? 'bg-blue-600 text-white font-semibold shadow-xs shadow-blue-900/40'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                        )}
                      >
                        <span className="truncate">{child.label}</span>
                        {child.badge !== undefined && (
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none',
                              childActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-800 text-slate-300'
                            )}
                          >
                            {child.badge}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        }

        // Direct flat link
        return (
          <Link
            key={item.id}
            to={item.href || '#'}
            onClick={onCloseMobile}
            className={cn(
              'flex h-9 items-center justify-between rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer',
              isDirectActive
                ? 'bg-blue-600 text-white font-semibold shadow-xs shadow-blue-900/30'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={cn('size-4 shrink-0', isDirectActive ? 'text-white' : 'text-slate-400')}
              />
              <span className="truncate">{item.label}</span>
            </div>

            {item.badge !== undefined && (
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none',
                  item.badgeColor || (isDirectActive ? 'bg-white/20 text-white' : 'bg-blue-600 text-white')
                )}
              >
                {item.badge}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

export default PanelSidebarNav
