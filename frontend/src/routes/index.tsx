import React from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { DashboardDispatcher } from '@/pages/dashboards/DashboardDispatcher'
import { AllCustomers } from '@/pages/customers/AllCustomers'
import { AddCustomer } from '@/pages/customers/AddCustomer'
import { CustomerProfile } from '@/pages/customers/CustomerProfile'
import { CentresPage } from '@/pages/centres/CentresPage'
import { CentreDetailsPage } from '@/pages/centres/CentreDetailsPage'
import { GroupsPage } from '@/pages/centres/GroupsPage'
import { GroupDetailsPage } from '@/pages/centres/GroupDetailsPage'
import { LoanApplicationsPage } from '@/pages/loans/LoanApplicationsPage'
import { PendingApprovalPage } from '@/pages/loans/PendingApprovalPage'
import { ActiveLoansPage } from '@/pages/loans/ActiveLoansPage'
import { LoanDetailsPage } from '@/pages/loans/LoanDetailsPage'
import { OverdueLoansPage } from '@/pages/loans/OverdueLoansPage'
import { ClosedLoansPage } from '@/pages/loans/ClosedLoansPage'
import { TodaysDuePage } from '@/pages/collections/TodaysDuePage'
import { CollectionHistoryPage } from '@/pages/collections/CollectionHistoryPage'
import { CashCollectionPage } from '@/pages/finance/CashCollectionPage'
import { BankDepositPage } from '@/pages/finance/BankDepositPage'
import { OnlinePaymentsPage } from '@/pages/finance/OnlinePaymentsPage'
import { ReconciliationPage } from '@/pages/finance/ReconciliationPage'
import { ReceiptsPage } from '@/pages/finance/ReceiptsPage'
import { ReportsPage } from '@/pages/reports/ReportsPage'
import { UsersPage } from '@/pages/users/UsersPage'
import { UserDetailsPage } from '@/pages/users/UserDetailsPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { AuditLogsPage } from '@/pages/audit/AuditLogsPage'
import { BranchesPage } from '@/pages/branches/BranchesPage'
import { BranchDetailsPage } from '@/pages/branches/BranchDetailsPage'
import { LoanProductsPage } from '@/pages/products/LoanProductsPage'
import { ProductDetailsPage } from '@/pages/products/ProductDetailsPage'
import { StatesPage } from '@/pages/locations/StatesPage'
import { DistrictsPage } from '@/pages/locations/DistrictsPage'
import { BlocksPage } from '@/pages/locations/BlocksPage'
import { PanelShell } from '@/components/panel/PanelShell'
import { LoginPage } from '@/pages/auth/LoginPage'
import { useStore } from '@/services/store'
import { RoleGate } from '@/routes/RoleGate'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useStore()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useStore()
  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <RoleGate>
          <PanelShell />
        </RoleGate>
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <DashboardDispatcher />,
      },
      // Customer Routes
      {
        path: 'customers',
        element: <AllCustomers />,
      },
      {
        path: 'customers/new',
        element: <AddCustomer />,
      },
      {
        path: 'customers/profile/:id',
        element: <CustomerProfile />,
      },
      {
        path: 'customers/kyc-pending',
        element: <Navigate to="/customers?kyc=PENDING" replace />,
      },
      {
        path: 'customers/kyc-verified',
        element: <Navigate to="/customers?kyc=VERIFIED" replace />,
      },

      // Centres & Groups
      {
        path: 'centres',
        element: <CentresPage />,
      },
      {
        path: 'centres/:id',
        element: <CentreDetailsPage />,
      },
      {
        path: 'groups',
        element: <GroupsPage />,
      },
      {
        path: 'groups/members',
        element: <Navigate to="/customers" replace />,
      },
      {
        path: 'groups/:id',
        element: <GroupDetailsPage />,
      },

      // Product Master Routes
      {
        path: 'products/categories',
        element: <Navigate to="/products" replace />,
      },
      {
        path: 'products',
        element: <LoanProductsPage />,
      },
      {
        path: 'products/:id',
        element: <ProductDetailsPage />,
      },
      {
        path: 'locations/states',
        element: <StatesPage />,
      },
      {
        path: 'locations/districts',
        element: <DistrictsPage />,
      },
      {
        path: 'locations/blocks',
        element: <BlocksPage />,
      },

      // Loan Routes
      {
        path: 'loans/applications',
        element: <LoanApplicationsPage />,
      },
      {
        path: 'loans/pending-verification',
        element: <Navigate to="/loans/applications?status=APPLIED" replace />,
      },
      {
        path: 'loans/pending-approval',
        element: <PendingApprovalPage />,
      },
      {
        path: 'loans/approved',
        element: <Navigate to="/loans/applications?status=BM_APPROVED,READY_FOR_DISBURSEMENT" replace />,
      },
      {
        path: 'loans/ready-disbursement',
        element: <Navigate to="/loans/applications?status=BM_APPROVED,READY_FOR_DISBURSEMENT" replace />,
      },
      {
        path: 'loans/active',
        element: <ActiveLoansPage />,
      },
      {
        path: 'loans/details/:loanCode',
        element: <LoanDetailsPage />,
      },
      {
        path: 'loans/overdue',
        element: <OverdueLoansPage />,
      },
      {
        path: 'loans/closed',
        element: <ClosedLoansPage />,
      },

      // Collection Routes
      {
        path: 'collections/today-due',
        element: <TodaysDuePage />,
      },
      {
        path: 'collections/entry',
        element: <Navigate to="/collections/today-due" replace />,
      },
      {
        path: 'collections/history',
        element: <CollectionHistoryPage />,
      },
      {
        path: 'collections/pending',
        element: <Navigate to="/collections/today-due?status=DUE" replace />,
      },
      {
        path: 'collections/overdue',
        element: <Navigate to="/collections/today-due?status=OVERDUE" replace />,
      },

      // Finance Routes
      {
        path: 'finance/disbursement',
        element: <Navigate to="/loans/applications?status=BM_APPROVED,READY_FOR_DISBURSEMENT" replace />,
      },
      {
        path: 'finance/cash-collection',
        element: <CashCollectionPage />,
      },
      {
        path: 'finance/bank-deposit',
        element: <BankDepositPage />,
      },
      {
        path: 'finance/online-payments',
        element: <OnlinePaymentsPage />,
      },
      {
        path: 'finance/reconciliation',
        element: <ReconciliationPage />,
      },
      {
        path: 'finance/receipts',
        element: <ReceiptsPage />,
      },

      // Reports
      {
        path: 'reports',
        element: <ReportsPage />,
      },
      {
        path: 'reports/:type',
        element: <ReportsPage />,
      },

      // Branches
      {
        path: 'branches',
        element: <BranchesPage />,
      },
      {
        path: 'branches/:id',
        element: <BranchDetailsPage />,
      },

      // Users
      {
        path: 'users',
        element: <UsersPage />,
      },
      {
        path: 'users/new',
        element: <UsersPage />,
      },
      {
        path: 'users/:id',
        element: <UserDetailsPage />,
      },

      // Profile
      {
        path: 'profile',
        element: <ProfilePage />,
      },

      // Settings
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: 'settings/:tab',
        element: <SettingsPage />,
      },

      // Audit Logs
      {
        path: 'audit-logs',
        element: <AuditLogsPage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
