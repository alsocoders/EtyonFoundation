import React from 'react'
import { useStore } from '@/services/store'
import { SuperAdminDashboard } from './SuperAdminDashboard'
import { BranchManagerDashboard } from './BranchManagerDashboard'
import { AccountantDashboard } from './AccountantDashboard'
import { FieldOfficerDashboard } from './FieldOfficerDashboard'

export const DashboardDispatcher: React.FC = () => {
  const { currentRole } = useStore()

  switch (currentRole) {
    case 'SUPER_ADMIN':
      return <SuperAdminDashboard />
    case 'BRANCH_MANAGER':
      return <BranchManagerDashboard />
    case 'ACCOUNTANT':
      return <AccountantDashboard />
    case 'FIELD_OFFICER':
      return <FieldOfficerDashboard />
    default:
      return <SuperAdminDashboard />
  }
}
