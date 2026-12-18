import { useState, useEffect, useCallback } from 'react'
import { api } from '@/services/api'

export interface DashboardSummaryData {
  role: string
  branchId: string
  user: {
    id?: string
    name?: string
    employeeId?: string
    role?: string
    branchId?: string
    branchName?: string
  }
  summary: {
    totalBranches: number
    totalCustomers: number
    verifiedBorrowers: number
    pendingKYC: number
    activeLoansCount: number
    totalDisbursed: number
    todayCollection: number
    monthlyCollection: number
    outstandingAmount: number
    overdueCount: number
    overdueAmount: number
    pendingApplicationsCount: number
    readyForDisbursementCount: number
    todayCashCollection: number
    todayOnlineCollection: number
    pendingCashDeposit: number
    todayBankDeposits: number
    totalCentres: number
    totalGroups: number
  }
  pipelineData: Array<{ stage: string; count: number }>
  recentApplications: any[]
  pendingApplications: any[]
  recentCollections: any[]
  recentDisbursements: any[]
  overdueLoans: any[]
  teamMembers: any[]
}

export function useDashboardSummary(branchId?: string) {
  const [data, setData] = useState<DashboardSummaryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(() => {
    setLoading(true)
    api.dashboard
      .getSummary(branchId && branchId !== 'ALL' ? { branchId } : undefined)
      .then(async (res: DashboardSummaryData) => {
        if (!res.pendingApplications) {
          try {
            const apps = await api.loans.getApplications({ limit: 50 })
            const items = apps?.items || []
            res.pendingApplications = items
              .filter((item: any) => item.status === 'APPLIED' || item.status === 'FO_VERIFIED')
              .slice(0, 5)
          } catch {
            res.pendingApplications = []
          }
        }
        setData(res)
        setError(null)
      })
      .catch((err: any) => {
        setError(err.message || 'Failed to load dashboard data')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [branchId])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, loading, error, reload }
}
