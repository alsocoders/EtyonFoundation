const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api'

class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`
  
  // Retrieve token from session storage if present
  let token: string | null = null
  try {
    const raw = localStorage.getItem('etyon_auth_session')
    if (raw) {
      const parsed = JSON.parse(raw)
      token = parsed?.token || null
    }
  } catch {}

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }

  // Fastify rejects empty bodies when Content-Type is application/json (DELETE/GET).
  const hasBody = options.body !== undefined && options.body !== null && options.body !== ''
  if (hasBody && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  let data: any = null
  const text = await response.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      try {
        localStorage.removeItem('etyon_auth_session')
      } catch {}
    }
    const message = data?.message || data?.error || `Request failed with status ${response.status}`
    throw new ApiError(message, response.status)
  }

  return data as T
}

function buildQuery(params?: Record<string, any>): string {
  if (!params) return ''
  const clean: Record<string, string> = {}
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      clean[key] = String(val)
    }
  })
  const str = new URLSearchParams(clean).toString()
  return str ? `?${str}` : ''
}

export const api = {
  health: () => request<any>('/health'),

  // Auth
  auth: {
    login: (identifier: string, password: string) =>
      request<{ token: string; user: any; timestamp: number }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      }),
    me: () => request<{ user: any }>('/auth/me'),
    changePassword: (data: { currentPassword: string; newPassword: string }) =>
      request<{ success: boolean; message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    switchRole: (role: string) =>
      request<{ success: boolean; token: string; user: any }>('/auth/switch-role', {
        method: 'POST',
        body: JSON.stringify({ role }),
      }),
  },

  // Users / Staff
  users: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/users${buildQuery(params)}`),
    getById: (id: string) => request<any>(`/users/${id}`),
    create: (data: any) =>
      request<any>('/users', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') =>
      request<any>(`/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    update: (id: string, data: any) =>
      request<any>(`/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<any>(`/users/${id}`, {
        method: 'DELETE',
      }),
  },

  // Branches
  branches: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/branches${buildQuery(params)}`),
    getById: (id: string) => request<any>(`/branches/${id}`),
    create: (data: any) =>
      request<any>('/branches', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      request<any>(`/branches/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') =>
      request<any>(`/branches/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  // Centres
  centres: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/centres${buildQuery(params)}`),
    getById: (id: string) => request<any>(`/centres/${id}`),
    create: (data: any) =>
      request<any>('/centres', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      request<any>(`/centres/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<any>(`/centres/${id}`, {
        method: 'DELETE',
      }),
  },

  // Groups
  groups: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/groups${buildQuery(params)}`),
    getById: (id: string) => request<any>(`/groups/${id}`),
    create: (data: any) =>
      request<any>('/groups', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      request<any>(`/groups/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<any>(`/groups/${id}`, {
        method: 'DELETE',
      }),
  },

  // Customers
  customers: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/customers${buildQuery(params)}`),
    getById: (id: string) => request<any>(`/customers/${id}`),
    create: (data: any) =>
      request<any>('/customers', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateKYC: (id: string, status: string, remarks?: string) =>
      request<any>(`/customers/${id}/kyc`, {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks }),
      }),
    update: (id: string, data: any) =>
      request<any>(`/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<any>(`/customers/${id}`, {
        method: 'DELETE',
      }),
  },

  // Loans
  loans: {
    getApplications: (params?: Record<string, any>) =>
      request<any>(`/loans/applications${buildQuery(params)}`),
    apply: (data: any) =>
      request<any>('/loans/applications', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    foVerify: (id: string, remarks?: string) =>
      request<any>(`/loans/applications/${id}/fo-verify`, {
        method: 'PATCH',
        body: JSON.stringify({ remarks }),
      }),
    bmApprove: (id: string, remarks?: string) =>
      request<any>(`/loans/applications/${id}/bm-approve`, {
        method: 'PATCH',
        body: JSON.stringify({ remarks }),
      }),
    bmReject: (id: string, remarks: string) =>
      request<any>(`/loans/applications/${id}/bm-reject`, {
        method: 'PATCH',
        body: JSON.stringify({ remarks }),
      }),
    accountantVerify: (id: string, remarks?: string) =>
      request<any>(`/loans/applications/${id}/accountant-verify`, {
        method: 'PATCH',
        body: JSON.stringify({ remarks }),
      }),
    disburse: (data: { appId: string; paymentMode: string; utrNumber?: string; remarks?: string }) =>
      request<{ disbursement: any; loan: any }>('/loans/disburse', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getActive: (params?: Record<string, any>) =>
      request<any>(`/loans/active${buildQuery(params)}`),
    getLoanById: (id: string) => request<any>(`/loans/active/${id}`),
    assignFieldOfficer: (id: string, fieldOfficerId: string) =>
      request<any>(`/loans/${id}/assign-fo`, {
        method: 'PATCH',
        body: JSON.stringify({ fieldOfficerId }),
      }),
    getDisbursements: (params?: Record<string, any>) =>
      request<any>(`/loans/disbursements${buildQuery(params)}`),
  },

  // Collections
  collections: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/collections${buildQuery(params)}`),
    getTodaysDue: (params?: Record<string, any>) =>
      request<any>(`/collections/today-due${buildQuery(params)}`),
    collect: (data: any) =>
      request<{ collection: any; receipt: any; loan: any }>('/collections', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getReceipts: (params?: Record<string, any>) =>
      request<any>(`/receipts${buildQuery(params)}`),
  },

  // Cash Tracking & Vault
  cashTrackings: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/cash-trackings${buildQuery(params)}`),
    verify: (id: string, data: { status: string; verifiedBy?: string; remarks?: string; cashSubmitted?: number }) =>
      request<any>(`/cash-trackings/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  // Bank Deposits
  bankDeposits: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/bank-deposits${buildQuery(params)}`),
    create: (data: any) =>
      request<any>('/bank-deposits', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // Reconciliations
  reconciliations: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/reconciliations${buildQuery(params)}`),
    generate: (data: { branchId?: string; branchName?: string; date?: string }) =>
      request<any>('/reconciliations/generate', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    resolve: (id: string, notes: string) =>
      request<any>(`/reconciliations/${id}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
      }),
  },

  // Audit Logs
  auditLogs: {
    getAll: (params?: Record<string, any>) =>
      request<any>(`/audit-logs${buildQuery(params)}`),
  },

  locations: {
    getStates: (params?: Record<string, any>) =>
      request<any>(`/locations/states${buildQuery(params)}`),
    createState: (data: { name: string }) =>
      request<any>('/locations/states', { method: 'POST', body: JSON.stringify(data) }),
    updateState: (id: string, data: { name: string }) =>
      request<any>(`/locations/states/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteState: (id: string) =>
      request<any>(`/locations/states/${id}`, { method: 'DELETE' }),
    getDistricts: (params?: Record<string, any>) =>
      request<any>(`/locations/districts${buildQuery(params)}`),
    createDistrict: (data: { name: string; stateId: string }) =>
      request<any>('/locations/districts', { method: 'POST', body: JSON.stringify(data) }),
    updateDistrict: (id: string, data: { name: string; stateId?: string }) =>
      request<any>(`/locations/districts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteDistrict: (id: string) =>
      request<any>(`/locations/districts/${id}`, { method: 'DELETE' }),
    getBlocks: (params?: Record<string, any>) =>
      request<any>(`/locations/blocks${buildQuery(params)}`),
    createBlock: (data: { name: string; stateId?: string; districtId: string; pincode?: string }) =>
      request<any>('/locations/blocks', { method: 'POST', body: JSON.stringify(data) }),
    updateBlock: (id: string, data: { name: string; districtId?: string; pincode?: string }) =>
      request<any>(`/locations/blocks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteBlock: (id: string) =>
      request<any>(`/locations/blocks/${id}`, { method: 'DELETE' }),
  },

  // Product Master
  products: {
    getCategories: (params?: Record<string, any>) =>
      request<any>(`/products/categories${buildQuery(params)}`),
    createCategory: (data: any) =>
      request<any>('/products/categories', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateCategory: (id: string, data: any) =>
      request<any>(`/products/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    deleteCategory: (id: string) =>
      request<any>(`/products/categories/${id}`, {
        method: 'DELETE',
      }),
    getAll: (params?: Record<string, any>) =>
      request<any>(`/products${buildQuery(params)}`),
    getById: (id: string) => request<any>(`/products/${id}`),
    create: (data: any) =>
      request<any>('/products', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      request<any>(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<any>(`/products/${id}`, {
        method: 'DELETE',
      }),
  },

  payments: {
    getCollectInfo: () =>
      request<{
        foundationName: string
        upiId: string
        merchantName: string
        accountName: string
        accountNumber: string
        ifsc: string
      }>('/payments/collect-info'),
    qrUrl: (amount: number, note: string) => {
      const q = new URLSearchParams({
        amount: String(amount || 0),
        note,
      })
      return `${API_BASE_URL}/payments/qr?${q.toString()}`
    },
  },

  // System Settings
  settings: {
    get: () => request<any>('/settings'),
    update: (data: any) =>
      request<any>('/settings', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  // Dedicated Role-Based Dashboard with Aggregation Pipelines
  dashboard: {
    getSummary: (params?: { branchId?: string }) => {
      const q = new URLSearchParams(params as any).toString()
      return request<any>(`/dashboard/summary${q ? `?${q}` : ''}`)
    },
  },

  // Aggregated Stats
  stats: {
    getSuperAdmin: () => request<any>('/stats/super-admin'),
    getBranch: (branchId: string) => request<any>(`/stats/branch/${branchId}`),
    getAccountant: (branchId: string) => request<any>(`/stats/accountant/${branchId}`),
    getFieldOfficer: (foId: string) => request<any>(`/stats/field-officer/${foId}`),
  },

  reports: {
    getAnalytics: (params?: Record<string, any>) =>
      request<{
        summary: Record<string, any>
        charts: {
          byBranch: { name: string; loans: number; disbursed: number; outstanding: number }[]
          byProduct: { name: string; loans: number; amount: number; outstanding: number }[]
          collectionTrend: { date: string; amount: number; cash: number; upi: number; bank: number }[]
          paymentModeBreakdown: { mode: string; amount: number; count: number }[]
        }
      }>(`/reports/analytics${buildQuery(params)}`),
  },

  // File & Document Upload
  upload: {
    file: async (
      file: File,
      category?: string
    ): Promise<{
      success: boolean
      fileUrl: string
      fullUrl: string
      fileName: string
      size: string
    }> => {
      const formData = new FormData()
      formData.append('file', file)
      if (category) formData.append('category', category)

      const token = localStorage.getItem('etyon_auth_session')
        ? JSON.parse(localStorage.getItem('etyon_auth_session') || '{}')?.token
        : null

      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'File upload failed' }))
        throw new Error(err.message || 'File upload failed')
      }
      return res.json()
    },
    list: async (): Promise<any[]> => {
      const res = await fetch(`${API_BASE_URL}/upload`).catch(() => null)
      if (!res || !res.ok) return []
      const json = await res.json()
      return json.files || []
    },
    delete: async (name: string): Promise<any> => {
      const token = localStorage.getItem('etyon_auth_session')
        ? JSON.parse(localStorage.getItem('etyon_auth_session') || '{}')?.token
        : null

      const res = await fetch(`${API_BASE_URL}/upload/${encodeURIComponent(name)}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).catch(() => null)
      if (!res || !res.ok) return null
      return res.json()
    },
  },
}
