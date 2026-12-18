import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import { api } from './api'
import {
  User,
  UserRole,
  Customer,
  Centre,
  Group,
  LoanApplication,
  LoanMaster,
  Disbursement,
  CollectionRecord,
  Receipt,
  CashTracking,
  BankDeposit,
  ReconciliationItem,
  AuditLogItem,
  NotificationItem,
  SystemSettings,
  CollectionFrequency,
  InterestType,
  Branch,
} from '@/types'

const defaultLoanSettings: SystemSettings = {
  foundationName: 'Etyon Foundation',
  tagline: 'Empowering Communities Through Financial Inclusion',
  registrationNumber: 'U85300BR2021NPL052841',
  address: '2nd Floor, Maurya Vihar Complex, Boring Road, Patna, Bihar - 800001',
  contactNumber: '+91 612 2589000',
  email: 'contact@etyonfoundation.org',
  receiptFooter: 'This is a computer generated receipt. Thank you for your on-time repayment.',
  minAnnualInterestRate: 20,
  supportedFrequencies: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
  loanProducts: [
    {
      id: 'prod-1',
      name: 'Mahila Samriddhi Microloan',
      code: 'MSM-24',
      minAmount: 10000,
      maxAmount: 60000,
      minInterestRate: 20,
      defaultInterestRate: 22,
      interestMethod: 'FLAT',
      supportedFrequencies: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
      defaultTenure: 50,
      processingFeePercent: 1.5,
      status: 'ACTIVE',
    },
    {
      id: 'prod-2',
      name: 'Gramin Udyami Loan',
      code: 'GUL-24',
      minAmount: 30000,
      maxAmount: 100000,
      minInterestRate: 20,
      defaultInterestRate: 24,
      interestMethod: 'REDUCING',
      supportedFrequencies: ['HALF_MONTHLY', 'MONTHLY'],
      defaultTenure: 12,
      processingFeePercent: 2.0,
      status: 'ACTIVE',
    },
  ],
}

interface StoreContextType {
  session: { user: User; token: string; timestamp: number } | null
  isAuthenticated: boolean
  backendStatus: 'CONNECTED' | 'DISCONNECTED' | 'CONNECTING'
  refreshBackendData: () => Promise<void>
  loadCustomers: () => Promise<void>
  loadBranches: () => Promise<void>
  loadCentres: () => Promise<void>
  loadGroups: () => Promise<void>
  loadLoans: () => Promise<void>
  loadCollections: () => Promise<void>
  loadFinance: () => Promise<void>
  loadUsers: () => Promise<void>
  loadAuditLogs: () => Promise<void>
  loadSettings: () => Promise<void>
  login: (identifier: string, password: string) => Promise<User>
  logout: () => void

  currentUser: User
  setCurrentUser: (user: User) => void
  currentRole: UserRole
  switchRole: (role: UserRole) => Promise<void> | void
  currentBranchId: string
  setCurrentBranchId: (branchId: string) => void
  selectedBranchFilter: string
  setSelectedBranchFilter: (branchId: string) => void
  
  // Data State
  branches: Branch[]
  addBranch: (data: Partial<Branch> & {
    managerName?: string
    managerEmail?: string
    managerMobile?: string
    managerPassword?: string
    accountantName?: string
    accountantEmail?: string
    accountantMobile?: string
    foName?: string
    foEmail?: string
    foMobile?: string
  }) => Promise<Branch>
  updateBranch: (id: string, data: Partial<Branch> & {
    managerName?: string
    managerEmail?: string
    managerMobile?: string
    managerPassword?: string
  }) => Promise<Branch>
  toggleBranchStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') => void
  users: User[]
  customers: Customer[]
  centres: Centre[]
  groups: Group[]
  allCustomers?: Customer[]
  allApplications?: LoanApplication[]
  allActiveLoans?: LoanMaster[]
  allCentres?: Centre[]
  allGroups?: Group[]
  allUsers?: User[]
  loanSettings: SystemSettings
  applications: LoanApplication[]
  activeLoans: LoanMaster[]
  disbursements: Disbursement[]
  collections: CollectionRecord[]
  receipts: Receipt[]
  cashTrackings: CashTracking[]
  bankDeposits: BankDeposit[]
  reconciliations: ReconciliationItem[]
  auditLogs: AuditLogItem[]
  notifications: NotificationItem[]

  // Business Actions
  checkCustomerDuplicates: (data: {
    mobileNumber?: string
    aadhaarNumber?: string
    panNumber?: string
    accountNumber?: string
    excludeCustomerId?: string
  }) => { isDuplicate: boolean; field?: string; message?: string; existingCustomer?: Customer }
  
  checkDuplicateUTR: (utr: string) => boolean

  addCustomer: (customerData: Omit<Customer, 'id' | 'customerId' | 'referenceTicketNumber' | 'registrationDate' | 'status'>) => Promise<Customer>
  updateCustomer: (id: string, customerData: Partial<Customer>) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
  verifyKYC: (customerId: string, status: 'VERIFIED' | 'REJECTED', notes?: string) => Promise<void>
  uploadCustomerDocument: (customerId: string, doc: { name: string; type: any; fileName: string; fileUrl: string }) => void

  addCentre: (centreData: Omit<Centre, 'id' | 'centreId' | 'status'>) => Promise<Centre>
  updateCentre: (id: string, data: Partial<Centre>) => Promise<void>
  deleteCentre: (id: string) => Promise<void>
  addGroup: (groupData: Omit<Group, 'id' | 'groupId' | 'status'>) => Promise<Group>
  updateGroup: (id: string, data: Partial<Group>) => Promise<void>
  deleteGroup: (id: string) => Promise<void>

  createLoanApplication: (appData: {
    customerId: string
    productId?: string
    requestedAmount: number
    interestRate: number
    interestType: InterestType
    tenureMonths: number
    frequency: CollectionFrequency
    loanProduct: string
    purpose: string
  }) => Promise<LoanApplication>

  foVerifyLoan: (appId: string, remarks?: string) => Promise<void>
  bmApproveLoan: (appId: string, remarks?: string) => Promise<void>
  bmRejectLoan: (appId: string, remarks: string) => Promise<void>
  accountantVerifyBank: (appId: string, remarks?: string) => Promise<void>
  
  disburseLoan: (data: {
    appId: string
    paymentMode: 'NEFT' | 'RTGS' | 'IMPS' | 'CHEQUE' | 'CASH'
    utrNumber?: string
    remarks?: string
  }) => Promise<{ disbursement: Disbursement; loan: LoanMaster }>

  collectEMI: (data: {
    loanCode: string
    installmentNumber: number
    dueAmount: number
    amountReceived: number
    paymentMode: 'CASH' | 'UPI' | 'BANK' | 'CHEQUE'
    utrNumber?: string
    remarks?: string
  }) => Promise<{ collection: CollectionRecord; receipt: Receipt }>

  recordCashVerification: (data: {
    cashTrackingId: string
    status: 'VERIFIED' | 'MISMATCH'
    remarks?: string
  }) => void

  createBankDeposit: (data: {
    depositAmount: number
    bankName: string
    depositDate: string
    slipNumber: string
    utrReferenceNumber: string
    relatedCashCollection: string
    remarks?: string
  }) => Promise<BankDeposit>

  resolveReconciliation: (id: string, notes: string) => void

  addUser: (userData: Omit<User, 'id' | 'employeeId' | 'status' | 'joiningDate'>) => Promise<User>
  updateUser: (userId: string, userData: Partial<User>) => void
  updateUserStatus: (userId: string, status: 'ACTIVE' | 'INACTIVE') => void
  deleteUser: (userId: string) => Promise<void>

  updateLoanSettings: (settings: Partial<SystemSettings>) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void

  // Statistics helpers
  getSuperAdminStats: () => {
    totalBranches: number
    totalCustomers: number
    activeLoansCount: number
    totalDisbursed: number
    todayCollection: number
    monthlyCollection: number
    outstandingAmount: number
    overdueAmount: number
  }

  getBranchStats: (branchId: string) => {
    totalCustomers: number
    activeLoansCount: number
    pendingKYC: number
    pendingApplications: number
    pendingApproval: number
    todayCollection: number
    monthlyCollection: number
    outstanding: number
    overdue: number
  }

  getAccountantStats: (branchId?: string) => {
    todayCollection: number
    cashCollection: number
    onlineCollection: number
    pendingCashDeposit: number
    bankDepositToday: number
    reconciliationPending: number
    disbursementPending: number
    openingCash: number
    closingCash: number
  }

  getFieldOfficerStats: (foId: string) => {
    assignedCustomers: number
    todayDueAmount: number
    todayCollectionAmount: number
    pendingCollectionAmount: number
    overdueCount: number
    activeLoansCount: number
  }
}

const StoreContext = createContext<StoreContextType | null>(null)

const STORAGE_KEY = 'etyon_foundation_data_live'

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Purge any legacy dummy mock state on initial run
  try {
    localStorage.removeItem('etyon_foundation_data_v1')
  } catch {}

  // Load saved state or empty clean live state
  const loadInitialState = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          branches: parsed.branches || [],
          users: parsed.users || [],
          customers: parsed.customers || [],
          centres: parsed.centres || [],
          groups: parsed.groups || [],
          loanSettings: parsed.loanSettings || defaultLoanSettings,
          applications: parsed.applications || [],
          activeLoans: parsed.activeLoans || [],
          disbursements: parsed.disbursements || [],
          collections: parsed.collections || [],
          receipts: parsed.receipts || [],
          cashTrackings: parsed.cashTrackings || [],
          bankDeposits: parsed.bankDeposits || [],
          reconciliations: parsed.reconciliations || [],
          auditLogs: parsed.auditLogs || [],
          notifications: parsed.notifications || [],
        }
      }
    } catch (e) {
      console.error('Failed to load local storage state:', e)
    }
    return {
      branches: [],
      users: [],
      customers: [],
      centres: [],
      groups: [],
      loanSettings: defaultLoanSettings,
      applications: [],
      activeLoans: [],
      disbursements: [],
      collections: [],
      receipts: [],
      cashTrackings: [],
      bankDeposits: [],
      reconciliations: [],
      auditLogs: [],
      notifications: [],
    }
  }

  const [state, setState] = useState(loadInitialState)
  const AUTH_SESSION_KEY = 'etyon_auth_session'

  const [session, setSession] = useState<{ user: User; token: string; timestamp: number } | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_SESSION_KEY)
      if (saved) return JSON.parse(saved)
    } catch (e) {
      console.error('Failed to load session:', e)
    }
    return null
  })

  const [currentUser, setCurrentUser] = useState<User>(() => {
    try {
      const saved = localStorage.getItem(AUTH_SESSION_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.user) return parsed.user
      }
    } catch {}
    return {
      id: '',
      employeeId: '',
      name: '',
      email: '',
      mobile: '',
      role: 'SUPER_ADMIN',
      status: 'INACTIVE',
      joiningDate: '',
    } as User
  })

  const [currentBranchId, setCurrentBranchId] = useState<string>('')
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>('ALL')

  const addBranch = async (data: Partial<Branch>): Promise<Branch> => {
    let newBranch: Branch

    const res = await api.branches.create(data)
    newBranch = {
      id: res.id || res._id || res.branchId,
      branchId: res.branchId || res.id || res._id,
      code: res.code || data.code || '',
      name: res.name || data.name || '',
      district: res.district || data.district || 'Patna',
      state: res.state || data.state || 'Bihar',
      address: res.address || data.address || '',
      contactNumber: res.contactNumber || data.contactNumber || (data as any).phone || '',
      email: res.email || data.email || '',
      status: (res.status as any) || 'ACTIVE',
      openedDate: res.openedDate || new Date().toLocaleDateString('en-GB'),
    }

    setState((prev: any) => ({
      ...prev,
      branches: [...(prev.branches || []), newBranch],
    }))

    addAuditEntry(
      'Branch Management',
      'Create Branch',
      newBranch.code || newBranch.id,
      `Created branch office ${newBranch.name} (${newBranch.code})`
    )

    return newBranch
  }

  const updateBranch = async (
    id: string,
    data: Partial<Branch> & {
      managerName?: string
      managerEmail?: string
      managerMobile?: string
      managerPassword?: string
    }
  ): Promise<Branch> => {
    const updatedBranch = await api.branches.update(id, data)

    const bmName = data.managerName?.trim()
    const bmEmail = data.managerEmail?.trim()
    const bmMobile = data.managerMobile?.trim()

    setState((prev: any) => {
      const branches = (prev.branches || []).map((b: Branch) => {
        if (b.id === id || b.branchId === id || (b as any)._id === id) {
          const merged = { ...b, ...data, ...(updatedBranch || {}) }
          if (bmName) merged.managerName = bmName
          return merged
        }
        return b
      })

      // Update or create Branch Manager user if specified
      let updatedUsers = [...(prev.users || [])]
      if (bmName && (bmEmail || bmMobile)) {
        const existingBMIndex = updatedUsers.findIndex(
          (u: User) =>
            u.role === 'BRANCH_MANAGER' &&
            (u.branchId === id || u.branchName === data.name || (data.code && u.branchId === data.code))
        )

        if (existingBMIndex >= 0) {
          const oldBM = updatedUsers[existingBMIndex]
          const updatedBM: User = {
            ...oldBM,
            name: bmName,
            email: bmEmail || oldBM.email,
            mobile: bmMobile || oldBM.mobile,
            branchName: data.name || oldBM.branchName,
            ...(data.managerPassword?.trim() ? { password: data.managerPassword.trim() } : {}),
          }
          updatedUsers[existingBMIndex] = updatedBM
          api.users.update(oldBM.id, updatedBM).catch(() => {})
        } else {
          const newBM: User = {
            id: `usr-${Date.now()}-bm`,
            employeeId: `ETY-EMP-${String(updatedUsers.length + 1).padStart(3, '0')}`,
            name: bmName,
            email: bmEmail || `bm.${(data.code || 'pat').toLowerCase()}@etyon.org`,
            mobile: bmMobile || '9835010001',
            role: 'BRANCH_MANAGER',
            branchId: id,
            branchName: data.name || 'Branch',
            password: data.managerPassword?.trim() || 'password123',
            status: 'ACTIVE',
            joiningDate: new Date().toLocaleDateString('en-GB'),
          }
          updatedUsers.push(newBM)
          api.users.create(newBM).catch(() => {})
        }
      }

      // If branch name changed, also update branchName on all users in this branch
      if (data.name) {
        updatedUsers = updatedUsers.map((u: User) =>
          u.branchId === id ? { ...u, branchName: data.name } : u
        )
      }

      return {
        ...prev,
        branches,
        users: updatedUsers,
      }
    })

    addAuditEntry(
      'Branch Management',
      'Update Branch',
      id,
      `Updated branch details for ${data.name || id}`
    )

    const finalBranch = (state.branches || []).find((b: any) => b.id === id || b.branchId === id) || { ...data, id }
    return finalBranch as Branch
  }

  const toggleBranchStatus = (id: string, status: 'ACTIVE' | 'INACTIVE') => {
    api.branches.updateStatus(id, status).catch(() => {})
    setState((prev: any) => ({
      ...prev,
      branches: (prev.branches || []).map((b: Branch) =>
        b.id === id || b.branchId === id || (b as any)._id === id ? { ...b, status } : b
      ),
    }))

    addAuditEntry('Branch Management', 'Update Status', id, `Changed branch status to ${status}`)
  }

  // Auto-sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      console.error('Failed to save to local storage:', e)
    }
  }, [state])

  const currentRole = currentUser.role

  const switchRole = async (role: UserRole) => {
    const res = await api.auth.switchRole(role)
    if (!res || !res.token || !res.user) {
      throw new Error(`Failed to switch role to ${role}`)
    }
    const updated = { token: res.token, user: res.user, timestamp: Date.now() }
    setSession(updated)
    setCurrentUser(res.user)
    if (res.user.branchId) {
      setCurrentBranchId(res.user.branchId)
    }
    try {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(updated))
    } catch {}
  }

  const [backendStatus, setBackendStatus] = useState<'CONNECTED' | 'DISCONNECTED' | 'CONNECTING'>('CONNECTED')

  // Modular on-demand loaders (scoped and guarded by authentication)
  const extractItems = (val: any): any[] => {
    if (!val) return []
    if (Array.isArray(val)) return val
    if (Array.isArray(val?.items)) return val.items
    return []
  }

  const loadBranches = async () => {
    if (!session?.token) return
    try {
      const res = await api.branches.getAll()
      const items = extractItems(res)
      setState((prev: any) => ({ ...prev, branches: items }))
    } catch (e) {
      console.warn('Failed to load branches:', e)
    }
  }

  const loadCustomers = async () => {
    if (!session?.token) return
    try {
      const res = await api.customers.getAll()
      const items = extractItems(res)
      const normalized = items.map((c: any) => ({
        ...c,
        id: c.customerId || (c._id ? String(c._id) : c.id),
      }))
      setState((prev: any) => ({ ...prev, customers: normalized }))
    } catch (e) {
      console.warn('Failed to load customers:', e)
    }
  }

  const loadCentres = async () => {
    if (!session?.token) return
    try {
      const res = await api.centres.getAll()
      const items = extractItems(res)
      setState((prev: any) => ({ ...prev, centres: items }))
    } catch (e) {
      console.warn('Failed to load centres:', e)
    }
  }

  const loadGroups = async () => {
    if (!session?.token) return
    try {
      const res = await api.groups.getAll()
      const items = extractItems(res)
      setState((prev: any) => ({ ...prev, groups: items }))
    } catch (e) {
      console.warn('Failed to load groups:', e)
    }
  }

  const loadLoans = async () => {
    if (!session?.token) return
    try {
      const [appsRes, activeRes, disbRes] = await Promise.allSettled([
        api.loans.getApplications(),
        api.loans.getActive(),
        api.loans.getDisbursements(),
      ])
      setState((prev: any) => ({
        ...prev,
        applications: appsRes.status === 'fulfilled' ? extractItems(appsRes.value) : prev.applications,
        activeLoans: activeRes.status === 'fulfilled' ? extractItems(activeRes.value) : prev.activeLoans,
        disbursements: disbRes.status === 'fulfilled' ? extractItems(disbRes.value) : prev.disbursements,
      }))
    } catch (e) {
      console.warn('Failed to load loans:', e)
    }
  }

  const loadCollections = async () => {
    if (!session?.token) return
    try {
      const [colRes, recRes] = await Promise.allSettled([
        api.collections.getAll(),
        api.collections.getReceipts(),
      ])
      setState((prev: any) => ({
        ...prev,
        collections: colRes.status === 'fulfilled' ? extractItems(colRes.value) : prev.collections,
        receipts: recRes.status === 'fulfilled' ? extractItems(recRes.value) : prev.receipts,
      }))
    } catch (e) {
      console.warn('Failed to load collections:', e)
    }
  }

  const loadFinance = async () => {
    if (!session?.token) return
    try {
      const [cashRes, bankRes, recRes] = await Promise.allSettled([
        api.cashTrackings.getAll(),
        api.bankDeposits.getAll(),
        api.reconciliations.getAll(),
      ])
      setState((prev: any) => ({
        ...prev,
        cashTrackings: cashRes.status === 'fulfilled' ? extractItems(cashRes.value) : prev.cashTrackings,
        bankDeposits: bankRes.status === 'fulfilled' ? extractItems(bankRes.value) : prev.bankDeposits,
        reconciliations: recRes.status === 'fulfilled' ? extractItems(recRes.value) : prev.reconciliations,
      }))
    } catch (e) {
      console.warn('Failed to load finance:', e)
    }
  }

  const loadUsers = async () => {
    if (!session?.token) return
    try {
      const res = await api.users.getAll()
      const items = extractItems(res)
      setState((prev: any) => ({ ...prev, users: items }))
    } catch (e) {
      console.warn('Failed to load users:', e)
    }
  }

  const loadAuditLogs = async () => {
    if (!session?.token) return
    try {
      const res = await api.auditLogs.getAll()
      const items = extractItems(res)
      setState((prev: any) => ({ ...prev, auditLogs: items }))
    } catch (e) {
      console.warn('Failed to load audit logs:', e)
    }
  }

  const loadSettings = async () => {
    if (!session?.token) return
    try {
      const res = await api.settings.get()
      if (res) {
        setState((prev: any) => ({ ...prev, loanSettings: res }))
      }
    } catch (e) {
      console.warn('Failed to load settings:', e)
    }
  }

  // Full refresh (only runs when authenticated)
  const loadBackendData = async () => {
    if (!session?.token) return
    try {
      const [
        customersRes,
        appsRes,
        activeLoansRes,
        disbursementsRes,
        collectionsRes,
        receiptsRes,
        centresRes,
        groupsRes,
        usersRes,
        branchesRes,
        cashTrackingsRes,
        bankDepositsRes,
        reconciliationsRes,
        auditLogsRes,
        settingsRes,
      ] = await Promise.allSettled([
        api.customers.getAll(),
        api.loans.getApplications(),
        api.loans.getActive(),
        api.loans.getDisbursements(),
        api.collections.getAll(),
        api.collections.getReceipts(),
        api.centres.getAll(),
        api.groups.getAll(),
        api.users.getAll(),
        api.branches.getAll(),
        api.cashTrackings.getAll(),
        api.bankDeposits.getAll(),
        api.reconciliations.getAll(),
        api.auditLogs.getAll(),
        api.settings.get(),
      ])

      const isConnected = [
        customersRes,
        appsRes,
        activeLoansRes,
        collectionsRes,
        centresRes,
        groupsRes,
        usersRes,
        branchesRes,
      ].some((r) => r.status === 'fulfilled')

      setBackendStatus(isConnected ? 'CONNECTED' : 'DISCONNECTED')

      setState((prev: any) => ({
        ...prev,
        customers:
          customersRes.status === 'fulfilled'
            ? extractItems(customersRes.value).map((c: any) => ({
                ...c,
                id: c.customerId || (c._id ? String(c._id) : c.id),
              }))
            : prev.customers,
        applications: appsRes.status === 'fulfilled' ? extractItems(appsRes.value) : prev.applications,
        activeLoans: activeLoansRes.status === 'fulfilled' ? extractItems(activeLoansRes.value) : prev.activeLoans,
        disbursements: disbursementsRes.status === 'fulfilled' ? extractItems(disbursementsRes.value) : prev.disbursements,
        collections: collectionsRes.status === 'fulfilled' ? extractItems(collectionsRes.value) : prev.collections,
        receipts: receiptsRes.status === 'fulfilled' ? extractItems(receiptsRes.value) : prev.receipts,
        centres: centresRes.status === 'fulfilled' ? extractItems(centresRes.value) : prev.centres,
        groups: groupsRes.status === 'fulfilled' ? extractItems(groupsRes.value) : prev.groups,
        users: usersRes.status === 'fulfilled' ? extractItems(usersRes.value) : prev.users,
        branches: branchesRes.status === 'fulfilled' ? extractItems(branchesRes.value) : prev.branches,
        cashTrackings: cashTrackingsRes.status === 'fulfilled' ? extractItems(cashTrackingsRes.value) : prev.cashTrackings,
        bankDeposits: bankDepositsRes.status === 'fulfilled' ? extractItems(bankDepositsRes.value) : prev.bankDeposits,
        reconciliations: reconciliationsRes.status === 'fulfilled' ? extractItems(reconciliationsRes.value) : prev.reconciliations,
        auditLogs: auditLogsRes.status === 'fulfilled' ? extractItems(auditLogsRes.value) : prev.auditLogs,
        loanSettings: settingsRes.status === 'fulfilled' && settingsRes.value ? settingsRes.value : (prev.loanSettings || defaultLoanSettings),
      }))
    } catch (e) {
      console.warn('Backend sync warning:', e)
      setBackendStatus('DISCONNECTED')
    }
  }

  // App initialization:
  // IF unauthenticated -> 0 API calls made! Zero 401 errors.
  // IF token exists -> Exactly 1 validation call to /api/auth/me.
  useEffect(() => {
    const saved = localStorage.getItem(AUTH_SESSION_KEY)
    if (!saved) {
      setBackendStatus('CONNECTED')
      return
    }

    try {
      const parsed = JSON.parse(saved)
      if (!parsed?.token) {
        setSession(null)
        setBackendStatus('CONNECTED')
        return
      }

      // Single call to validate if the saved session is valid
      api.auth.me()
        .then((res) => {
          if (res?.user) {
            const user: User = {
              id: res.user.id || res.user._id,
              name: res.user.name,
              employeeId: res.user.employeeId,
              mobile: res.user.mobile,
              email: res.user.email,
              role: res.user.role,
              branchId: res.user.branchId,
              branchName: res.user.branchName,
              status: res.user.status,
              joiningDate: res.user.joiningDate,
            }
            setCurrentUser(user)
            setSession({ user, token: parsed.token, timestamp: parsed.timestamp || Date.now() })
            setBackendStatus('CONNECTED')
          }
        })
        .catch(() => {
          // Stale / expired token: cleanly clear session without throwing or spamming errors
          try {
            localStorage.removeItem(AUTH_SESSION_KEY)
          } catch {}
          setSession(null)
          setBackendStatus('CONNECTED')
        })
    } catch {
      localStorage.removeItem(AUTH_SESSION_KEY)
      setSession(null)
      setBackendStatus('CONNECTED')
    }
  }, [])

  const login = async (identifier: string, password: string): Promise<User> => {
    const cleanId = identifier.trim()
    try {
      // 1. Live Fastify API call with JWT
      const res = await api.auth.login(cleanId, password)
      const user: User = {
        id: res.user.id || res.user._id,
        name: res.user.name,
        employeeId: res.user.employeeId,
        mobile: res.user.mobile,
        email: res.user.email,
        role: res.user.role,
        branchId: res.user.branchId,
        branchName: res.user.branchName,
        status: res.user.status,
        joiningDate: res.user.joiningDate,
      }

      const newSession = {
        user,
        token: res.token,
        timestamp: res.timestamp || Date.now(),
      }

      setSession(newSession)
      setCurrentUser(user)
      if (user.branchId) {
        setCurrentBranchId(user.branchId)
      }
      try {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(newSession))
      } catch (e) {
        console.error(e)
      }

      // Preload core system references only (not all 15 endpoints)
      loadBranches().catch(() => {})
      loadSettings().catch(() => {})

      return user
    } catch (apiErr: any) {
      throw new Error(
        apiErr?.message || 'Authentication failed. Please verify your email / ID and password.'
      )
    }
  }

  const logout = () => {
    setSession(null)
    try {
      localStorage.removeItem(AUTH_SESSION_KEY)
    } catch (e) {
      console.error(e)
    }
  }

  const isAuthenticated = Boolean(session)

  // Audit Log helper
  const addAuditEntry = (
    module: string,
    action: string,
    recordId: string,
    remarks?: string,
    oldValue?: string,
    newValue?: string
  ) => {
    const now = new Date()
    const day = String(now.getDate()).padStart(2, '0')
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const date = `${day}/${month}/${now.getFullYear()}`
    const time = now.toLocaleTimeString('en-IN')

    const newLog: AuditLogItem = {
      id: `aud-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      role: currentUser.role,
      module,
      action,
      recordId,
      date,
      time,
      oldValue,
      newValue,
      remarks,
    }

    setState((prev: any) => ({
      ...prev,
      auditLogs: [newLog, ...prev.auditLogs],
    }))
  }

  // Notification helper
  const addNotification = (
    title: string,
    description: string,
    type: NotificationItem['type'],
    link?: string
  ) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title,
      description,
      type,
      read: false,
      createdAt: 'Just now',
      link,
    }

    setState((prev: any) => ({
      ...prev,
      notifications: [newNotif, ...prev.notifications],
    }))
  }

  // Duplicate checks
  const checkCustomerDuplicates = (data: {
    mobileNumber?: string
    aadhaarNumber?: string
    panNumber?: string
    accountNumber?: string
    excludeCustomerId?: string
  }) => {
    for (const c of state.customers) {
      if (data.excludeCustomerId && c.id === data.excludeCustomerId) continue

      if (data.aadhaarNumber && c.aadhaarNumber.replace(/\s+/g, '') === data.aadhaarNumber.replace(/\s+/g, '')) {
        return {
          isDuplicate: true,
          field: 'Aadhaar Number',
          message: `Customer with Aadhaar ${data.aadhaarNumber} already exists (${c.fullName}, ${c.customerId}).`,
          existingCustomer: c,
        }
      }

      if (data.panNumber && c.panNumber.trim().toUpperCase() === data.panNumber.trim().toUpperCase()) {
        return {
          isDuplicate: true,
          field: 'PAN Number',
          message: `Customer with PAN ${data.panNumber} already exists (${c.fullName}, ${c.customerId}).`,
          existingCustomer: c,
        }
      }

      if (data.mobileNumber && c.mobileNumber.trim() === data.mobileNumber.trim()) {
        return {
          isDuplicate: true,
          field: 'Mobile Number',
          message: `Customer with Mobile ${data.mobileNumber} already registered (${c.fullName}, ${c.customerId}).`,
          existingCustomer: c,
        }
      }

      if (data.accountNumber && c.accountNumber.trim() === data.accountNumber.trim()) {
        return {
          isDuplicate: true,
          field: 'Bank Account Number',
          message: `Customer with Bank Account ${data.accountNumber} already exists (${c.fullName}, ${c.customerId}).`,
          existingCustomer: c,
        }
      }
    }

    return { isDuplicate: false }
  }

  const checkDuplicateUTR = (utr: string): boolean => {
    if (!utr) return false
    const trimmed = utr.trim().toUpperCase()

    // Check in collections
    const inCol = state.collections.some(
      (c: CollectionRecord) => c.utrNumber && c.utrNumber.trim().toUpperCase() === trimmed
    )
    if (inCol) return true

    // Check in disbursements
    const inDis = state.disbursements.some(
      (d: Disbursement) => d.utrNumber && d.utrNumber.trim().toUpperCase() === trimmed
    )
    if (inDis) return true

    // Check in bank deposits
    const inBd = state.bankDeposits.some(
      (b: BankDeposit) => b.utrReferenceNumber && b.utrReferenceNumber.trim().toUpperCase() === trimmed
    )
    return inBd
  }

  // Customer Management
  const addCustomer = async (customerData: Omit<Customer, 'id' | 'customerId' | 'referenceTicketNumber' | 'registrationDate' | 'status'>): Promise<Customer> => {
    let serverRes: any = null
    try {
      serverRes = await api.customers.create(customerData)
    } catch (err: any) {
      console.error('Failed to create customer in backend:', err)
      throw err
    }

    const newCustomer: Customer = {
      ...customerData,
      id: serverRes.customerId || String(serverRes._id),
      customerId: serverRes.customerId,
      referenceTicketNumber: serverRes.referenceTicketNumber,
      registrationDate: serverRes.registrationDate,
      status: serverRes.status || (customerData.kycStatus === 'VERIFIED' ? 'ACTIVE' : 'PENDING_KYC'),
      documents: serverRes.documents || customerData.documents || [],
      branchName: serverRes.branchName || customerData.branchName,
      centreName: serverRes.centreName || customerData.centreName,
      groupName: serverRes.groupName || customerData.groupName,
    }

    setState((prev: any) => ({
      ...prev,
      customers: [newCustomer, ...prev.customers.filter((c: any) => c.customerId !== newCustomer.customerId && c.id !== newCustomer.id)],
    }))

    addAuditEntry(
      'Customer',
      'Create Customer',
      newCustomer.customerId,
      `Registered new customer ${newCustomer.fullName} under centre ${newCustomer.centreName}`
    )

    if (newCustomer.kycStatus === 'PENDING') {
      addNotification(
        'New Customer KYC Pending',
        `${newCustomer.fullName} (${newCustomer.customerId}) was added by ${currentUser.name}. KYC documents require verification.`,
        'KYC',
        `/customers/kyc-pending`
      )
    }

    return newCustomer
  }

  const updateCustomer = async (id: string, customerData: Partial<Customer>) => {
    const server = await api.customers.update(id, customerData)
    const saved = {
      ...customerData,
      ...server,
      id: server?.customerId || server?.id || id,
    }
    setState((prev: any) => ({
      ...prev,
      customers: prev.customers.map((c: Customer) =>
        c.id === id || c.customerId === id || (c as any)._id === id
          ? { ...c, ...saved }
          : c
      ),
    }))
    return saved
  }

  const deleteCustomer = async (id: string) => {
    await api.customers.delete(id)

    setState((prev: any) => ({
      ...prev,
      customers: prev.customers.filter((c: Customer) =>
        c.id !== id && c.customerId !== id && (c as any)._id !== id
      ),
    }))

    addAuditEntry('Customer', 'Delete Customer', id, `Deleted customer record ${id}`)
  }

  const verifyKYC = async (customerId: string, status: 'VERIFIED' | 'REJECTED', notes?: string) => {
    const server = await api.customers.updateKYC(customerId, status, notes)
    setState((prev: any) => ({
      ...prev,
      customers: prev.customers.map((c: Customer) =>
        c.customerId === customerId || c.id === customerId
          ? {
              ...c,
              ...server,
              id: server?.customerId || c.id,
              kycStatus: status,
              status: status === 'VERIFIED' ? 'ACTIVE' : 'INACTIVE',
            }
          : c
      ),
    }))
  }

  const uploadCustomerDocument = async (customerId: string, doc: { name: string; type: any; fileName: string; fileUrl: string }) => {
    const customer = state.customers.find((c: Customer) => c.id === customerId || c.customerId === customerId)
    if (!customer) throw new Error('Customer not found')
    const now = new Date()
    const uploadDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`
    const newDoc = {
      name: doc.name,
      type: doc.type,
      fileName: doc.fileName,
      fileUrl: doc.fileUrl,
      uploadDate,
      uploadedBy: currentUser.name,
      verificationStatus: 'PENDING' as const,
    }
    await updateCustomer(customer.customerId || customer.id, {
      documents: [...(customer.documents || []), newDoc],
    })
  }

  // Centre & Group Management
  const addCentre = async (centreData: Omit<Centre, 'id' | 'centreId' | 'status'>): Promise<Centre> => {
    const server = await api.centres.create(centreData)
    const newCentre: Centre = {
      ...centreData,
      ...server,
      id: server.centreId || server.id || String(server._id),
      centreId: server.centreId,
      status: server.status || 'ACTIVE',
    }
    setState((prev: any) => ({
      ...prev,
      centres: [newCentre, ...prev.centres],
    }))
    return newCentre
  }

  const updateCentre = async (centreId: string, centreData: Partial<Centre>) => {
    try {
      await api.centres.update(centreId, centreData)
    } catch (e) {
      console.warn('Backend updateCentre sync failed:', e)
    }
    setState((prev: any) => ({
      ...prev,
      centres: (prev.centres || []).map((c: Centre) =>
        c.id === centreId || c.centreId === centreId ? { ...c, ...centreData } : c
      ),
    }))
    addAuditEntry('Centre', 'Update Centre', centreId, `Updated details for centre ${centreId}`)
  }

  const deleteCentre = async (centreId: string) => {
    await api.centres.delete(centreId)
    setState((prev: any) => ({
      ...prev,
      centres: (prev.centres || []).filter((c: Centre) => c.id !== centreId && c.centreId !== centreId),
    }))
    addAuditEntry('Centre', 'Delete Centre', centreId, `Deleted centre ${centreId}`)
  }

  const addGroup = async (groupData: Omit<Group, 'id' | 'groupId' | 'status'>): Promise<Group> => {
    const server = await api.groups.create(groupData)
    const newGroup: Group = {
      ...groupData,
      ...server,
      id: server.groupId || server.id || String(server._id),
      groupId: server.groupId,
      status: server.status || 'ACTIVE',
    }
    setState((prev: any) => ({
      ...prev,
      groups: [newGroup, ...prev.groups],
    }))
    return newGroup
  }

  const updateGroup = async (groupId: string, groupData: Partial<Group>) => {
    try {
      await api.groups.update(groupId, groupData)
    } catch (e) {
      console.warn('Backend updateGroup sync failed:', e)
    }
    setState((prev: any) => ({
      ...prev,
      groups: (prev.groups || []).map((g: Group) =>
        g.id === groupId || g.groupId === groupId ? { ...g, ...groupData } : g
      ),
    }))
    addAuditEntry('Group', 'Update Group', groupId, `Updated details for group ${groupId}`)
  }

  const deleteGroup = async (groupId: string) => {
    await api.groups.delete(groupId)
    setState((prev: any) => ({
      ...prev,
      groups: (prev.groups || []).filter((g: Group) => g.id !== groupId && g.groupId !== groupId),
    }))
    addAuditEntry('Group', 'Delete Group', groupId, `Deleted group ${groupId}`)
  }

  // Loan Lifecycle
  const rememberApplication = (server: any) => {
    const saved: LoanApplication = {
      ...server,
      id: server.applicationNumber || server.id || String(server._id),
    }
    setState((prev: any) => ({
      ...prev,
      applications: [
        saved,
        ...prev.applications.filter((a: LoanApplication) => a.applicationNumber !== saved.applicationNumber && a.id !== saved.id),
      ],
    }))
    return saved
  }

  const createLoanApplication = async (appData: {
    customerId: string
    productId?: string
    requestedAmount: number
    interestRate: number
    interestType: InterestType
    tenureMonths: number
    frequency: CollectionFrequency
    loanProduct: string
    purpose: string
  }): Promise<LoanApplication> => {
    const customer = state.customers.find((c: Customer) => c.id === appData.customerId || c.customerId === appData.customerId)
    if (!customer) throw new Error('Customer not found')
    const server = await api.loans.apply({
      customerId: customer.customerId || customer.id,
      customerName: customer.fullName,
      branchId: customer.branchId,
      branchName: customer.branchName,
      centreId: customer.centreId,
      centreName: customer.centreName,
      groupId: customer.groupId,
      groupName: customer.groupName,
      fieldOfficerId: customer.fieldOfficerId,
      fieldOfficerName: customer.fieldOfficerName,
      productId: appData.productId,
      loanProduct: appData.loanProduct,
      requestedAmount: appData.requestedAmount,
      interestRate: appData.interestRate,
      interestType: appData.interestType,
      tenureMonths: appData.tenureMonths,
      frequency: appData.frequency,
      purpose: appData.purpose,
    })
    return rememberApplication(server)
  }

  const foVerifyLoan = async (appId: string, remarks?: string) => {
    rememberApplication(await api.loans.foVerify(appId, remarks))
  }

  const bmApproveLoan = async (appId: string, remarks?: string) => {
    rememberApplication(await api.loans.bmApprove(appId, remarks))
  }

  const bmRejectLoan = async (appId: string, remarks: string) => {
    rememberApplication(await api.loans.bmReject(appId, remarks))
  }

  const accountantVerifyBank = async (appId: string, remarks?: string) => {
    rememberApplication(await api.loans.accountantVerify(appId, remarks))
  }

  const disburseLoan = async (data: {
    appId: string
    paymentMode: 'NEFT' | 'RTGS' | 'IMPS' | 'CHEQUE' | 'CASH'
    utrNumber?: string
    remarks?: string
  }): Promise<{ disbursement: Disbursement; loan: LoanMaster }> => {
    const res = await api.loans.disburse({
      appId: data.appId,
      paymentMode: data.paymentMode,
      utrNumber: data.utrNumber,
      remarks: data.remarks,
    })
    const disbursement = { ...res.disbursement, id: res.disbursement.disbursementId || res.disbursement._id }
    const loan = { ...res.loan, id: res.loan.loanCode || res.loan._id }
    setState((prev: any) => ({
      ...prev,
      disbursements: [disbursement, ...prev.disbursements.filter((d: Disbursement) => d.disbursementId !== disbursement.disbursementId)],
      activeLoans: [loan, ...prev.activeLoans.filter((l: LoanMaster) => l.loanCode !== loan.loanCode)],
      applications: prev.applications.map((a: LoanApplication) =>
        a.applicationNumber === data.appId || a.id === data.appId ? { ...a, status: 'DISBURSED' } : a
      ),
    }))
    return { disbursement, loan }
  }


  const collectEMI = async (data: {
    loanCode: string
    installmentNumber: number
    dueAmount: number
    amountReceived: number
    paymentMode: 'CASH' | 'UPI' | 'BANK' | 'CHEQUE'
    utrNumber?: string
    remarks?: string
  }): Promise<{ collection: CollectionRecord; receipt: Receipt }> => {
    if ((data.paymentMode === 'UPI' || data.paymentMode === 'BANK') && data.utrNumber && checkDuplicateUTR(data.utrNumber)) {
      throw new Error('Duplicate transaction reference detected.')
    }
    const res = await api.collections.collect({
      loanCode: data.loanCode,
      installmentNumber: data.installmentNumber,
      dueAmount: data.dueAmount,
      amountReceived: data.amountReceived,
      paymentMode: data.paymentMode,
      utrNumber: data.utrNumber,
      remarks: data.remarks,
    })
    const collection = { ...res.collection, id: res.collection.collectionId || res.collection._id }
    const receipt = { ...res.receipt, id: res.receipt.receiptNumber || res.receipt._id }
    const savedLoan = res.loan ? { ...res.loan, id: res.loan.loanCode || res.loan._id } : null
    setState((prev: any) => ({
      ...prev,
      collections: [collection, ...prev.collections.filter((c: CollectionRecord) => c.collectionId !== collection.collectionId)],
      receipts: [receipt, ...prev.receipts.filter((r: Receipt) => r.receiptNumber !== receipt.receiptNumber)],
      activeLoans: savedLoan
        ? prev.activeLoans.map((l: LoanMaster) => (l.loanCode === savedLoan.loanCode ? { ...l, ...savedLoan } : l))
        : prev.activeLoans,
    }))
    return { collection, receipt }
  }

  const recordCashVerification = (data: {
    cashTrackingId: string
    status: 'VERIFIED' | 'MISMATCH'
    remarks?: string
  }) => {
    const now = new Date()
    const verifiedAt = `${now.toLocaleDateString('en-IN')} ${now.toLocaleTimeString('en-IN')}`

    setState((prev: any) => ({
      ...prev,
      cashTrackings: prev.cashTrackings.map((ct: CashTracking) =>
        ct.id === data.cashTrackingId
          ? {
              ...ct,
              status: data.status,
              verifiedBy: `${currentUser.name} (${currentUser.role})`,
              verifiedAt,
              remarks: data.remarks || ct.remarks,
            }
          : ct
      ),
    }))

    addAuditEntry(
      'Cash Verification',
      'Verify Cash',
      data.cashTrackingId,
      `Marked cash tracking as ${data.status} by ${currentUser.name}`
    )

    api.cashTrackings
      .verify(data.cashTrackingId, {
        status: data.status,
        remarks: data.remarks,
        verifiedBy: currentUser.name,
      })
      .catch((e) => console.warn('Backend cash verification sync:', e))
  }

  const createBankDeposit = async (data: {
    depositAmount: number
    bankName: string
    depositDate: string
    slipNumber: string
    utrReferenceNumber: string
    relatedCashCollection: string
    remarks?: string
  }): Promise<BankDeposit> => {
    if (data.utrReferenceNumber && checkDuplicateUTR(data.utrReferenceNumber)) {
      throw new Error('Duplicate transaction reference (UTR) detected. This UTR is already in use.')
    }
    const server = await api.bankDeposits.create({
      branchId: currentUser.branchId || currentBranchId,
      branchName: currentUser.branchName || '',
      accountantId: currentUser.id,
      accountantName: currentUser.name,
      ...data,
      status: 'DEPOSITED',
    })
    const saved: BankDeposit = {
      ...data,
      ...server,
      id: server.depositId || server.id,
      depositId: server.depositId,
      branchId: server.branchId,
      branchName: server.branchName,
      accountantName: server.accountantName || currentUser.name,
      status: server.status || 'DEPOSITED',
    }
    setState((prev: any) => ({
      ...prev,
      bankDeposits: [saved, ...prev.bankDeposits],
    }))
    return saved
  }

  const resolveReconciliation = (id: string, notes: string) => {
    setState((prev: any) => ({
      ...prev,
      reconciliations: prev.reconciliations.map((r: ReconciliationItem) =>
        r.id === id ? { ...r, status: 'MATCHED', remarks: `Resolved: ${notes}` } : r
      ),
    }))

    addAuditEntry('Reconciliation', 'Resolve Mismatch', id, `Reconciliation difference resolved: ${notes}`)
    api.reconciliations.resolve(id, notes).catch((e) => console.warn('Backend reconciliation sync:', e))
  }

  const addUser = async (userData: Omit<User, 'id' | 'employeeId' | 'status' | 'joiningDate'>): Promise<User> => {
    const server = await api.users.create(userData)
    const newUser: User = {
      ...userData,
      ...server,
      id: server.employeeId || server.id || String(server._id),
      employeeId: server.employeeId,
      status: server.status || 'ACTIVE',
      joiningDate: server.joiningDate,
    }
    setState((prev: any) => ({
      ...prev,
      users: [...prev.users, newUser],
    }))
    return newUser
  }

  const updateUser = (userId: string, userData: Partial<User>) => {
    api.users.update(userId, userData).catch(() => {})
    setState((prev: any) => ({
      ...prev,
      users: (prev.users || []).map((u: User) => (u.id === userId ? { ...u, ...userData } : u)),
      currentUser: prev.currentUser?.id === userId ? { ...prev.currentUser, ...userData } : prev.currentUser,
    }))

    addAuditEntry('User Management', 'Update User', userId, `Updated staff details for user ${userId}`)
  }

  const updateUserStatus = (userId: string, status: 'ACTIVE' | 'INACTIVE') => {
    api.users.updateStatus(userId, status).catch((e) => console.warn('Backend user status sync:', e))
    setState((prev: any) => ({
      ...prev,
      users: prev.users.map((u: User) => (u.id === userId ? { ...u, status } : u)),
    }))

    addAuditEntry('User Management', 'Update Status', userId, `Changed user status to ${status}`)
  }

  const deleteUser = async (userId: string) => {
    await api.users.delete(userId)
    setState((prev: any) => ({
      ...prev,
      users: (prev.users || []).filter((u: User) => u.id !== userId && u.employeeId !== userId),
    }))
    addAuditEntry('User Management', 'Delete User', userId, `Deleted staff account ${userId}`)
  }

  const updateLoanSettings = (newSettings: Partial<SystemSettings>) => {
    api.settings.update(newSettings).catch((e) => console.warn('Backend settings sync:', e))
    setState((prev: any) => ({
      ...prev,
      loanSettings: { ...prev.loanSettings, ...newSettings },
    }))

    addAuditEntry('Settings', 'Update Settings', 'SYSTEM', `Updated loan & system configurations`)
  }

  const markNotificationRead = (id: string) => {
    setState((prev: any) => ({
      ...prev,
      notifications: prev.notifications.map((n: NotificationItem) => (n.id === id ? { ...n, read: true } : n)),
    }))
  }

  const markAllNotificationsRead = () => {
    setState((prev: any) => ({
      ...prev,
      notifications: prev.notifications.map((n: NotificationItem) => ({ ...n, read: true })),
    }))
  }

  // Statistics Computations
  const getSuperAdminStats = () => {
    const totalCustomers = state.customers.length
    const activeLoans = state.activeLoans.filter((l: LoanMaster) => l.status === 'ACTIVE' || l.status === 'OVERDUE')
    const activeLoansCount = activeLoans.length
    const totalDisbursed = state.disbursements.reduce((acc: number, d: Disbursement) => acc + (d.status === 'DISBURSED' ? d.loanAmount : 0), 0)
    const todayCollection = state.collections.reduce((acc: number, c: CollectionRecord) => acc + c.amountReceived, 0)
    const monthlyCollection = todayCollection + 125000 // Sample monthly rollup
    const outstandingAmount = activeLoans.reduce((acc: number, l: LoanMaster) => acc + l.outstanding, 0)
    const overdueAmount = activeLoans.filter((l: LoanMaster) => l.status === 'OVERDUE').reduce((acc: number, l: LoanMaster) => acc + l.outstanding, 0)

    return {
      totalBranches: (state.branches || []).length,
      totalCustomers,
      activeLoansCount,
      totalDisbursed,
      todayCollection,
      monthlyCollection,
      outstandingAmount,
      overdueAmount,
    }
  }

  const getBranchStats = (branchId: string) => {
    const branchCust = state.customers.filter((c: Customer) => !branchId || c.branchId === branchId)
    const branchLoans = state.activeLoans.filter((l: LoanMaster) => !branchId || l.branchId === branchId)
    const pendingKYC = branchCust.filter((c: Customer) => c.kycStatus === 'PENDING').length
    const pendingApplications = state.applications.filter((a: LoanApplication) => (!branchId || a.branchId === branchId) && a.status === 'APPLIED').length
    const pendingApproval = state.applications.filter((a: LoanApplication) => (!branchId || a.branchId === branchId) && (a.status === 'FO_VERIFIED' || a.status === 'APPLIED')).length
    const todayCollection = state.collections.filter((c: CollectionRecord) => !branchId || c.branchId === branchId).reduce((acc: number, c: any) => acc + c.amountReceived, 0)
    const monthlyCollection = todayCollection + 45000
    const outstanding = branchLoans.reduce((acc: number, l: LoanMaster) => acc + l.outstanding, 0)
    const overdue = branchLoans.filter((l: LoanMaster) => l.status === 'OVERDUE').reduce((acc: number, l: LoanMaster) => acc + l.outstanding, 0)

    return {
      totalCustomers: branchCust.length,
      activeLoansCount: branchLoans.length,
      pendingKYC,
      pendingApplications,
      pendingApproval,
      todayCollection,
      monthlyCollection,
      outstanding,
      overdue,
    }
  }

  const getAccountantStats = (_branchId?: string) => {
    const todayCollRecords = state.collections
    const todayCollection = todayCollRecords.reduce((acc: number, c: any) => acc + c.amountReceived, 0)
    const cashCollection = todayCollRecords.filter((c: any) => c.paymentMode === 'CASH').reduce((acc: number, c: any) => acc + c.amountReceived, 0)
    const onlineCollection = todayCollRecords.filter((c: any) => c.paymentMode !== 'CASH').reduce((acc: number, c: any) => acc + c.amountReceived, 0)
    const bankDepositToday = state.bankDeposits.reduce((acc: number, b: any) => acc + b.depositAmount, 0)
    const pendingCashDeposit = Math.max(0, cashCollection - bankDepositToday)
    const reconciliationPending = state.reconciliations.filter((r: any) => r.status === 'MISMATCH' || r.status === 'PENDING').length
    const disbursementPending = state.applications.filter((a: any) => a.status === 'BM_APPROVED' || a.status === 'READY_FOR_DISBURSEMENT').length
    
    // Cash summary: Opening Cash + Today's Cash Collection - Cash Deposited = Closing Cash
    const openingCash = 12500
    const closingCash = openingCash + cashCollection - bankDepositToday

    return {
      todayCollection,
      cashCollection,
      onlineCollection,
      pendingCashDeposit,
      bankDepositToday,
      reconciliationPending,
      disbursementPending,
      openingCash,
      closingCash,
    }
  }

  const getFieldOfficerStats = (foId: string) => {
    const assignedCustomers = state.customers.filter((c: Customer) => !foId || c.fieldOfficerId === foId).length
    const foLoans = state.activeLoans.filter((l: LoanMaster) => !foId || l.fieldOfficerId === foId)
    const todayDueAmount = foLoans.reduce((acc: number, l: LoanMaster) => acc + l.emiAmount, 0)
    const foCollections = state.collections.filter((c: CollectionRecord) => !foId || c.collectedById === foId)
    const todayCollectionAmount = foCollections.reduce((acc: number, c: any) => acc + c.amountReceived, 0)
    const pendingCollectionAmount = Math.max(0, todayDueAmount - todayCollectionAmount)
    const overdueCount = foLoans.filter((l: LoanMaster) => l.status === 'OVERDUE').length

    return {
      assignedCustomers,
      todayDueAmount,
      todayCollectionAmount,
      pendingCollectionAmount,
      overdueCount,
      activeLoansCount: foLoans.length,
    }
  }

  // Active Scoping Helper
  // Super Admin:
  //   - selectedBranchFilter === 'ALL' => consolidated across all branches
  //   - selectedBranchFilter !== 'ALL' => scoped to selected branch
  // Other roles (BM, Accountant, Field Officer):
  //   - scoped to their assigned branch (currentUser.branchId)
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN'
  const activeBranchScopeId = isSuperAdmin
    ? (selectedBranchFilter === 'ALL' ? null : selectedBranchFilter)
    : (currentUser?.branchId || currentBranchId || null)

  const activeBranchScope = (state.branches || []).find(
    (b: any) =>
      b.id === activeBranchScopeId ||
      b.branchId === activeBranchScopeId ||
      b.code === activeBranchScopeId
  )

  const isMatchingBranch = (recordBranchId?: string, recordBranchName?: string) => {
    if (!activeBranchScopeId) return true
    if (!recordBranchId && !recordBranchName) return false

    const branchIds = new Set(
      [
        activeBranchScopeId.toLowerCase(),
        activeBranchScope?.id?.toLowerCase(),
        activeBranchScope?.branchId?.toLowerCase(),
        activeBranchScope?.code?.toLowerCase(),
      ].filter(Boolean)
    )

    if (recordBranchId && branchIds.has(recordBranchId.toLowerCase())) {
      return true
    }

    if (
      activeBranchScope &&
      recordBranchName &&
      activeBranchScope.name.toLowerCase() === recordBranchName.toLowerCase()
    ) {
      return true
    }

    return false
  }

  // Scoped lists
  const scopedCustomers = useMemo(() => {
    if (!activeBranchScopeId) return state.customers
    return state.customers.filter((c: Customer) => isMatchingBranch(c.branchId, c.branchName))
  }, [state.customers, activeBranchScopeId, activeBranchScope])

  const scopedApplications = useMemo(() => {
    if (!activeBranchScopeId) return state.applications
    return state.applications.filter((a: LoanApplication) =>
      isMatchingBranch(a.branchId, a.branchName)
    )
  }, [state.applications, activeBranchScopeId, activeBranchScope])

  const scopedActiveLoans = useMemo(() => {
    if (!activeBranchScopeId) return state.activeLoans
    return state.activeLoans.filter((l: LoanMaster) => isMatchingBranch(l.branchId, l.branchName))
  }, [state.activeLoans, activeBranchScopeId, activeBranchScope])

  const scopedCentres = useMemo(() => {
    if (!activeBranchScopeId) return state.centres
    return state.centres.filter((c: Centre) => isMatchingBranch(c.branchId, c.branchName))
  }, [state.centres, activeBranchScopeId, activeBranchScope])

  const scopedGroups = useMemo(() => {
    if (!activeBranchScopeId) return state.groups
    return state.groups.filter((g: Group) => isMatchingBranch(g.branchId, g.branchName))
  }, [state.groups, activeBranchScopeId, activeBranchScope])

  const scopedDisbursements = useMemo(() => {
    if (!activeBranchScopeId) return state.disbursements
    return state.disbursements.filter((d: Disbursement) =>
      isMatchingBranch(d.branchId, d.branchName)
    )
  }, [state.disbursements, activeBranchScopeId, activeBranchScope])

  const scopedCollections = useMemo(() => {
    if (!activeBranchScopeId) return state.collections
    return state.collections.filter((c: CollectionRecord) =>
      isMatchingBranch(c.branchId, c.branchName)
    )
  }, [state.collections, activeBranchScopeId, activeBranchScope])

  const scopedReceipts = useMemo(() => {
    if (!activeBranchScopeId) return state.receipts
    return state.receipts.filter((r: Receipt) =>
      isMatchingBranch((r as any).branchId, r.branchName)
    )
  }, [state.receipts, activeBranchScopeId, activeBranchScope])

  const scopedCashTrackings = useMemo(() => {
    if (!activeBranchScopeId) return state.cashTrackings
    return state.cashTrackings.filter((ct: CashTracking) =>
      isMatchingBranch(ct.branchId, ct.branchName)
    )
  }, [state.cashTrackings, activeBranchScopeId, activeBranchScope])

  const scopedBankDeposits = useMemo(() => {
    if (!activeBranchScopeId) return state.bankDeposits
    return state.bankDeposits.filter((bd: BankDeposit) =>
      isMatchingBranch(bd.branchId, bd.branchName)
    )
  }, [state.bankDeposits, activeBranchScopeId, activeBranchScope])

  const scopedReconciliations = useMemo(() => {
    if (!activeBranchScopeId) return state.reconciliations
    return state.reconciliations.filter((rec: ReconciliationItem) =>
      isMatchingBranch(rec.branchId, rec.branchName)
    )
  }, [state.reconciliations, activeBranchScopeId, activeBranchScope])

  const scopedUsers = useMemo(() => {
    if (!activeBranchScopeId) return state.users
    return state.users.filter(
      (u: User) => u.role === 'SUPER_ADMIN' || isMatchingBranch(u.branchId, u.branchName)
    )
  }, [state.users, activeBranchScopeId, activeBranchScope])

  const value: StoreContextType = {
    session,
    isAuthenticated,
    login,
    logout,
    currentUser,
    setCurrentUser,
    currentRole,
    switchRole,
    currentBranchId,
    setCurrentBranchId,
    selectedBranchFilter,
    setSelectedBranchFilter,
    branches: state.branches || [],
    addBranch,
    updateBranch,
    toggleBranchStatus,
    users: scopedUsers,
    customers: scopedCustomers,
    centres: scopedCentres,
    groups: scopedGroups,
    loanSettings: state.loanSettings,
    applications: scopedApplications,
    activeLoans: scopedActiveLoans,
    disbursements: scopedDisbursements,
    collections: scopedCollections,
    receipts: scopedReceipts,
    cashTrackings: scopedCashTrackings,
    bankDeposits: scopedBankDeposits,
    reconciliations: scopedReconciliations,
    allCustomers: state.customers,
    allApplications: state.applications,
    allActiveLoans: state.activeLoans,
    allCentres: state.centres,
    allGroups: state.groups,
    allUsers: state.users,
    auditLogs: state.auditLogs,
    notifications: state.notifications,
    backendStatus,
    refreshBackendData: loadBackendData,
    loadCustomers,
    loadBranches,
    loadCentres,
    loadGroups,
    loadLoans,
    loadCollections,
    loadFinance,
    loadUsers,
    loadAuditLogs,
    loadSettings,

    checkCustomerDuplicates,
    checkDuplicateUTR,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    verifyKYC,
    uploadCustomerDocument,
    addCentre,
    updateCentre,
    deleteCentre,
    addGroup,
    updateGroup,
    deleteGroup,
    createLoanApplication,
    foVerifyLoan,
    bmApproveLoan,
    bmRejectLoan,
    accountantVerifyBank,
    disburseLoan,
    collectEMI,
    recordCashVerification,
    createBankDeposit,
    resolveReconciliation,
    addUser,
    updateUser,
    updateUserStatus,
    deleteUser,
    updateLoanSettings,
    markNotificationRead,
    markAllNotificationsRead,

    getSuperAdminStats,
    getBranchStats,
    getAccountantStats,
    getFieldOfficerStats,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = (): StoreContextType => {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider')
  }
  return context
}

export type PageDataModule =
  | 'customers'
  | 'branches'
  | 'centres'
  | 'groups'
  | 'loans'
  | 'collections'
  | 'finance'
  | 'users'
  | 'audit'
  | 'settings'

export const usePageData = (modules: PageDataModule[]) => {
  const store = useStore()
  const key = modules.join('|')
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!store.isAuthenticated) return
    let cancelled = false
    setReady(false)
    const tasks: Promise<unknown>[] = []
    modules.forEach((mod) => {
      const run = (() => {
        switch (mod) {
          case 'customers':
            return store.loadCustomers()
          case 'branches':
            return store.loadBranches()
          case 'centres':
            return store.loadCentres()
          case 'groups':
            return store.loadGroups()
          case 'loans':
            return store.loadLoans()
          case 'collections':
            return store.loadCollections()
          case 'finance':
            return store.loadFinance()
          case 'users':
            return store.loadUsers()
          case 'audit':
            return store.loadAuditLogs()
          case 'settings':
            return store.loadSettings()
          default:
            return undefined
        }
      })()
      if (run) tasks.push(Promise.resolve(run).catch(() => undefined))
    })
    Promise.all(tasks).finally(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.isAuthenticated, key])
  return ready
}

