import React from 'react'
import { useStore } from '@/services/store'
import { useDashboardSummary } from './useDashboardSummary'
import { StatCard } from '@/components/common/StatCard'
import { DashCard, DashChart, DashLink, DashRows } from './DashboardSection'
import { formatINR } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Building2,
  Users,
  CreditCard,
  Wallet,
  AlertTriangle,
  FileText,
  Shield,
  MapPin,
  Plus,
  ArrowUpRight,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useNavigate } from 'react-router-dom'

export const SuperAdminDashboard: React.FC = () => {
  const { selectedBranchFilter, branches } = useStore()
  const navigate = useNavigate()
  const { data, loading } = useDashboardSummary(selectedBranchFilter)

  const isBranchFiltered = selectedBranchFilter !== 'ALL'
  const currentFilteredBranch = branches.find(
    (b: any) => b.id === selectedBranchFilter || b._id === selectedBranchFilter || b.branchId === selectedBranchFilter
  )

  const summary = data?.summary || {
    totalBranches: branches.length,
    totalCustomers: 0,
    verifiedBorrowers: 0,
    pendingKYC: 0,
    activeLoansCount: 0,
    totalDisbursed: 0,
    todayCollection: 0,
    monthlyCollection: 0,
    outstandingAmount: 0,
    overdueCount: 0,
    overdueAmount: 0,
    pendingApplicationsCount: 0,
    readyForDisbursementCount: 0,
    totalCentres: 0,
    totalGroups: 0,
  }

  const pipelineData = data?.pipelineData || [
    { stage: 'Applied', count: 0 },
    { stage: 'Verified', count: 0 },
    { stage: 'Approved', count: 0 },
    { stage: 'Disbursed', count: 0 },
    { stage: 'Overdue', count: 0 },
  ]

  const recentApps = data?.recentApplications || []
  const pendingApps = data?.pendingApplications?.length
    ? data.pendingApplications
    : recentApps.filter((app: any) => app.status === 'APPLIED' || app.status === 'FO_VERIFIED')
  const teamMembers = data?.teamMembers || []
  const branchLabel = isBranchFiltered && currentFilteredBranch ? currentFilteredBranch.name : 'All branches'

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">Dashboard</h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{branchLabel}</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => navigate('/branches')} className="h-8 gap-1.5 border-slate-200 bg-white px-3 text-xs text-slate-700">
            <Building2 className="size-3.5 text-slate-600" strokeWidth={2.25} />
            Branches
          </Button>
          <Button size="sm" onClick={() => navigate('/users')} className="h-8 gap-1.5 bg-blue-600 px-3 text-xs text-white hover:bg-blue-700">
            <Plus className="size-3.5" strokeWidth={2.25} />
            Add staff
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard loading={loading} title="Applications" value={summary.pendingApplicationsCount} subtitle={`${summary.activeLoansCount} active loans`} icon={FileText} onClick={() => navigate('/loans/applications')} />
        <StatCard loading={loading} title="Disbursed" value={formatINR(summary.totalDisbursed)} subtitle={`${summary.activeLoansCount} running`} icon={CreditCard} onClick={() => navigate('/loans/active')} />
        <StatCard loading={loading} color="indigo" title="Customers" value={summary.totalCustomers} subtitle={`${summary.verifiedBorrowers} KYC done`} icon={Users} onClick={() => navigate('/customers')} />
        <StatCard loading={loading} color="emerald" title="Collections" value={formatINR(summary.todayCollection || summary.monthlyCollection)} subtitle="Today" icon={Wallet} onClick={() => navigate('/collections/today-due')} />
        <StatCard loading={loading} color="rose" title="Overdue" value={summary.overdueCount} subtitle={formatINR(summary.overdueAmount)} icon={AlertTriangle} onClick={() => navigate('/loans/overdue')} />
        <StatCard loading={loading} title="Branches" value={summary.totalBranches} subtitle={branchLabel} icon={Building2} onClick={() => navigate('/branches')} />
        <StatCard loading={loading} color="slate" title="Users" value={teamMembers.length} subtitle="Active" icon={Shield} onClick={() => navigate('/users')} />
        <StatCard loading={loading} color="indigo" title="Centres" value={summary.totalCentres} subtitle={`${summary.totalGroups} groups`} icon={MapPin} onClick={() => navigate('/centres')} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <DashCard title="Loans">
          <DashChart loading={loading}>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </DashChart>
        </DashCard>

        <DashCard
          title="Pending"
          extra={
            <Button variant="outline" size="sm" onClick={() => navigate('/loans/pending-approval')} className="h-7 gap-1 border-slate-200 bg-white px-2.5 text-xs text-slate-700">
              All <ArrowUpRight className="size-3" />
            </Button>
          }
          bodyClassName="px-0 py-1"
        >
          <DashRows loading={loading}>{pendingApps.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">Nothing waiting</p>
          ) : (
            pendingApps.map((app: any) => (
              <button
                key={app._id || app.applicationNumber}
                type="button"
                onClick={() => navigate(`/loans/details/${app.applicationNumber}`)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-900">{app.customerName}</p>
                  <p className="truncate text-xs text-slate-500">{app.branchName}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium text-slate-900">{formatINR(app.requestedAmount)}</p>
                  <p className="text-xs text-slate-500">{(app.status || 'Applied').replace(/_/g, ' ')}</p>
                </div>
              </button>
            ))
          )}</DashRows>
        </DashCard>

        <DashCard title="Tasks">
          <div className="-mx-2">
            <DashLink label={`${summary.pendingApplicationsCount} applications`} onClick={() => navigate('/loans/applications')} />
            <DashLink label={`${summary.pendingKYC} KYC pending`} onClick={() => navigate('/customers/kyc-pending')} />
            <DashLink label="Reconcile" onClick={() => navigate('/finance/reconciliation')} />
          </div>
        </DashCard>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <DashCard
          title="Recent loans"
          extra={
            <Button variant="outline" size="sm" onClick={() => navigate('/loans/applications')} className="h-7 gap-1 text-xs">
              All <ArrowUpRight className="size-3" />
            </Button>
          }
          bodyClassName="px-0 py-1"
        >
          <DashRows loading={loading}>{recentApps.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">No applications</p>
          ) : (
            recentApps.map((app: any) => (
              <div key={app._id || app.applicationNumber} className="flex items-center justify-between gap-3 px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-900">{app.customerName}</p>
                  <p className="truncate text-xs text-slate-500">{app.branchName}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium text-slate-900">{formatINR(app.requestedAmount)}</p>
                  <p className="text-xs text-slate-500">{(app.status || 'Applied').replace(/_/g, ' ')}</p>
                </div>
              </div>
            ))
          )}</DashRows>
        </DashCard>

        <DashCard
          title="Users"
          extra={
            <Button variant="outline" size="sm" onClick={() => navigate('/users')} className="h-7 gap-1 text-xs">
              All <ArrowUpRight className="size-3" />
            </Button>
          }
          bodyClassName="px-0 py-1"
        >
          <DashRows loading={loading}>{teamMembers.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">No staff</p>
          ) : (
            teamMembers.map((user: any) => (
              <div key={user._id || user.id || user.employeeId} className="flex items-center justify-between gap-3 px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-900">{user.name}</p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">{(user.role || 'Staff').replace(/_/g, ' ')}</span>
              </div>
            ))
          )}</DashRows>
        </DashCard>
      </div>
    </div>
  )
}

export default SuperAdminDashboard
