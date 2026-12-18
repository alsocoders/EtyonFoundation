import { UserRole } from '@/types'

/**
 * Route access by role (RoleGate).
 *
 * SUPER_ADMIN  — everything (branches, location master, settings, users, products, reports…)
 * BRANCH_MANAGER — own branch ops only; NO location master / branches / settings
 * ACCOUNTANT   — money + collections + reports (branch-scoped); NO centres/groups/products/users/location
 * FIELD_OFFICER — field ops only; NO reports / users / products / location / settings / branches
 */

const ALL = [/^\/.*/]

const BRANCH_MANAGER = [
  /^\/$/,
  /^\/customers(\/|$)/,
  /^\/centres(\/|$)/,
  /^\/groups(\/|$)/,
  /^\/products(\/|$)/,
  /^\/loans(\/|$)/,
  /^\/collections(\/|$)/,
  /^\/finance\/(cash-collection|reconciliation)(\/|$)/,
  /^\/reports(\/|$)/,
  /^\/users(\/|$)/,
  /^\/profile(\/|$)/,
  // intentionally NO: /locations, /branches, /settings
]

const ACCOUNTANT = [
  /^\/$/,
  /^\/customers(\/|$)/,
  /^\/loans(\/|$)/,
  /^\/collections(\/|$)/,
  /^\/finance(\/|$)/,
  /^\/reports(\/|$)/,
  /^\/profile(\/|$)/,
  // intentionally NO: /centres, /groups, /products, /users, /locations, /branches, /settings
]

const FIELD_OFFICER = [
  /^\/$/,
  /^\/customers(\/|$)/,
  /^\/centres(\/|$)/,
  /^\/groups(\/|$)/,
  /^\/loans\/(applications|details)(\/|$)/,
  /^\/collections(\/|$)/,
  /^\/finance\/(cash-collection|receipts)(\/|$)/,
  /^\/profile(\/|$)/,
  // intentionally NO: /reports, /products, /users, /locations, /branches, /settings
]

const RULES: Record<UserRole, RegExp[]> = {
  SUPER_ADMIN: ALL,
  BRANCH_MANAGER,
  ACCOUNTANT,
  FIELD_OFFICER,
}

export function canAccessPath(role: UserRole | undefined, pathname: string): boolean {
  const rules = RULES[role || 'FIELD_OFFICER'] || FIELD_OFFICER
  return rules.some((rule) => rule.test(pathname))
}

export interface WorkflowTab {
  href: string
  label: string
  roles: UserRole[]
}

const EVERYONE: UserRole[] = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'FIELD_OFFICER']
const OPS: UserRole[] = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'FIELD_OFFICER']
const OFFICE: UserRole[] = ['SUPER_ADMIN', 'BRANCH_MANAGER']
const MONEY: UserRole[] = ['SUPER_ADMIN', 'ACCOUNTANT']

export const WORKFLOW_TABS: Record<'customers' | 'loans' | 'collections' | 'accounts', WorkflowTab[]> = {
  customers: [
    { href: '/customers', label: 'All customers', roles: EVERYONE },
    { href: '/customers?kyc=PENDING', label: 'KYC pending', roles: EVERYONE },
    { href: '/customers?kyc=VERIFIED', label: 'KYC verified', roles: EVERYONE },
    { href: '/customers/new', label: 'Add customer', roles: OPS },
  ],
  loans: [
    { href: '/loans/applications', label: 'Applications', roles: [...OFFICE, 'FIELD_OFFICER'] },
    { href: '/loans/pending-approval', label: 'Approval', roles: OFFICE },
    { href: '/loans/ready-disbursement', label: 'Disburse', roles: MONEY },
    { href: '/loans/active', label: 'Active', roles: [...OFFICE, 'ACCOUNTANT'] },
    { href: '/loans/overdue', label: 'Overdue', roles: [...OFFICE, 'ACCOUNTANT'] },
    { href: '/loans/closed', label: 'Closed', roles: [...OFFICE, 'ACCOUNTANT'] },
  ],
  collections: [
    { href: '/collections/today-due', label: "Today's due", roles: EVERYONE },
    { href: '/collections/history', label: 'History & slips', roles: EVERYONE },
  ],
  accounts: [
    { href: '/finance/disbursement', label: 'Disbursement', roles: MONEY },
    { href: '/finance/cash-collection', label: 'Cash', roles: EVERYONE },
    { href: '/finance/bank-deposit', label: 'Bank deposit', roles: MONEY },
    { href: '/finance/online-payments', label: 'Online / UTR', roles: MONEY },
    { href: '/finance/reconciliation', label: 'Reconcile', roles: ['SUPER_ADMIN', 'ACCOUNTANT', 'BRANCH_MANAGER'] },
    { href: '/finance/receipts', label: 'Receipt slips', roles: [...MONEY, 'FIELD_OFFICER'] },
  ],
}
