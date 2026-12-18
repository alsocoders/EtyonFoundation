import React, { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useStore } from '@/services/store'
import { UserRole } from '@/types'
import {
  LayoutDashboard,
  Users,
  Building,
  CreditCard,
  HandCoins,
  Landmark,
  FileBarChart,
  UserCog,
  Settings,
  ShieldCheck,
  ChevronDown,
  Building2,
  CalendarCheck,
  FileCheck,
  AlertTriangle,
  Receipt as ReceiptIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  title: string
  href?: string
  icon: React.ElementType
  badge?: number
  roles: UserRole[]
  children?: {
    title: string
    href: string
    badge?: number
    roles: UserRole[]
  }[]
}

export const AppSidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const { currentRole, applications, customers, collections } = useStore()
  const location = useLocation()

  // Dynamic badges
  const pendingApprovalsCount = applications.filter((a) => a.status === 'APPLIED' || a.status === 'FO_VERIFIED').length
  const pendingKYCCount = customers.filter((c) => c.kycStatus === 'PENDING').length
  const readyDisbursementCount = applications.filter((a) => a.status === 'READY_FOR_DISBURSEMENT' || a.status === 'BM_APPROVED').length

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    Customers: true,
    Loans: true,
    Collections: true,
    Finance: true,
  })

  const toggleSection = (title: string) => {
    setExpandedSections((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  const navItems: NavItem[] = [
    {
      title: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FIELD_OFFICER'],
    },
    {
      title: 'Customers',
      icon: Users,
      badge: pendingKYCCount > 0 ? pendingKYCCount : undefined,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'],
      children: [
        { title: 'All Customers', href: '/customers', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Add Customer', href: '/customers/new', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'KYC Pending', href: '/customers/kyc-pending', badge: pendingKYCCount, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'KYC Verified', href: '/customers/kyc-verified', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
      ],
    },
    {
      title: 'Centres & Groups',
      icon: Building,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'],
      children: [
        { title: 'Centres', href: '/centres', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Groups', href: '/groups', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Group Members', href: '/groups/members', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
      ],
    },
    {
      title: 'Loans',
      icon: CreditCard,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'],
      children: [
        { title: 'Loan Applications', href: '/loans/applications', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Pending Verification', href: '/loans/pending-verification', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Pending Approval', href: '/loans/pending-approval', badge: pendingApprovalsCount, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Approved Loans', href: '/loans/approved', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Ready for Disbursement', href: '/loans/ready-disbursement', badge: readyDisbursementCount, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Active Loans', href: '/loans/active', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Overdue Loans', href: '/loans/overdue', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Closed Loans', href: '/loans/closed', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
      ],
    },
    {
      title: 'Collections',
      icon: HandCoins,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'],
      children: [
        { title: "Today's Due", href: '/collections/today-due', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Collection Entry', href: '/collections/entry', roles: ['SUPER_ADMIN', 'FIELD_OFFICER'] },
        { title: 'Collection History', href: '/collections/history', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Pending Collection', href: '/collections/pending', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
        { title: 'Overdue Collection', href: '/collections/overdue', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER'] },
      ],
    },
    {
      title: 'Finance',
      icon: Landmark,
      badge: readyDisbursementCount > 0 ? readyDisbursementCount : undefined,
      roles: ['SUPER_ADMIN', 'ACCOUNTANT'],
      children: [
        { title: 'Disbursement', href: '/finance/disbursement', badge: readyDisbursementCount, roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Cash Collection', href: '/finance/cash-collection', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Bank Deposit', href: '/finance/bank-deposit', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Online Payments', href: '/finance/online-payments', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Reconciliation', href: '/finance/reconciliation', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Receipts', href: '/finance/receipts', roles: ['SUPER_ADMIN', 'ACCOUNTANT', 'FIELD_OFFICER'] },
      ],
    },
    {
      title: 'Reports',
      icon: FileBarChart,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT'],
      children: [
        { title: 'Customer Report', href: '/reports/customers', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'KYC Report', href: '/reports/kyc', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Loan Report', href: '/reports/loans', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Disbursement Report', href: '/reports/disbursements', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Collection Report', href: '/reports/collections', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT'] },
        { title: 'Cash Report', href: '/reports/cash', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Bank Deposit Report', href: '/reports/bank-deposits', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Online Payment Report', href: '/reports/online-payments', roles: ['SUPER_ADMIN', 'ACCOUNTANT'] },
        { title: 'Overdue Report', href: '/reports/overdue', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Outstanding Report', href: '/reports/outstanding', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Field Officer Report', href: '/reports/field-officers', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Branch Performance', href: '/reports/branches', roles: ['SUPER_ADMIN'] },
        { title: 'Audit Report', href: '/reports/audit', roles: ['SUPER_ADMIN'] },
      ],
    },
    {
      title: 'Branches',
      href: '/branches',
      icon: Building2,
      roles: ['SUPER_ADMIN'],
    },
    {
      title: 'Staff & Users',
      icon: UserCog,
      roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'],
      children: [
        { title: 'All Staff', href: '/users', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
        { title: 'Add Staff Member', href: '/users/new', roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
      ],
    },
    {
      title: 'Settings',
      icon: Settings,
      roles: ['SUPER_ADMIN'],
      children: [
        { title: 'Branch Settings', href: '/settings/branches', roles: ['SUPER_ADMIN'] },
        { title: 'Loan Settings', href: '/settings/loans', roles: ['SUPER_ADMIN'] },
        { title: 'Collection Settings', href: '/settings/collections', roles: ['SUPER_ADMIN'] },
        { title: 'General Settings', href: '/settings/general', roles: ['SUPER_ADMIN'] },
      ],
    },
    {
      title: 'Audit Log',
      href: '/audit-logs',
      icon: ShieldCheck,
      roles: ['SUPER_ADMIN'],
    },
  ]

  // Filter items by current role
  const visibleItems = navItems.filter((item) => item.roles.includes(currentRole))

  return (
    <aside className="w-64 bg-white border-r border-slate-200/90 flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-slate-200/80 gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <span className="font-bold text-slate-900 text-sm tracking-tight block">
            Etyon Foundation
          </span>
          <span className="text-[10px] uppercase font-semibold tracking-wider text-indigo-600 block">
            Microfinance Panel
          </span>
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const hasChildren = item.children && item.children.length > 0
          const isExpanded = expandedSections[item.title]

          if (!hasChildren && item.href) {
            return (
              <NavLink
                key={item.title}
                to={item.href}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )
                }
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>{item.title}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            )
          }

          // With Submenu
          const visibleChildren = (item.children || []).filter((child) =>
            child.roles.includes(currentRole)
          )
          if (visibleChildren.length === 0) return null

          const isChildActive = visibleChildren.some((c) => location.pathname === c.href)

          return (
            <div key={item.title} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleSection(item.title)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer',
                  isChildActive
                    ? 'text-indigo-900 bg-slate-50 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>{item.title}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-slate-400 transition-transform duration-200',
                      isExpanded && 'rotate-180'
                    )}
                  />
                </div>
              </button>

              {isExpanded && (
                <div className="pl-6 pr-1 space-y-0.5 border-l border-slate-100 ml-4 py-1">
                  {visibleChildren.map((child) => (
                    <NavLink
                      key={child.href}
                      to={child.href}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                          isActive
                            ? 'bg-indigo-50 text-indigo-700 font-semibold'
                            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                        )
                      }
                    >
                      <span className="truncate">{child.title}</span>
                      {child.badge !== undefined && child.badge > 0 && (
                        <span className="flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                          {child.badge}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Role Footer Card */}
      <div className="p-3 border-t border-slate-200/80 bg-slate-50/60">
        <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Active Role
          </div>
          <div className="text-xs font-bold text-slate-900 mt-0.5">
            {currentRole.replace(/_/g, ' ')}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {currentRole === 'SUPER_ADMIN' ? 'All Branches' : 'Patna Main Branch'}
          </div>
        </div>
      </div>
    </aside>
  )
}
