import React from 'react'
import { useStore } from '@/services/store'
import { useDashboardSummary } from './useDashboardSummary'
import { StatCard } from '@/components/common/StatCard'
import { DashCard, DashChart, DashLink, DashRows } from './DashboardSection'
import { formatINR } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Users,
  CreditCard,
  Wallet,
  AlertTriangle,
  FileText,
  MapPin,
  ArrowUpRight,
  ShieldCheck,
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

export const BranchManagerDashboard: React.FC = () => {
  const { currentUser } = useStore()
  const navigate = useNavigate()
  const { data, loading } = useDashboardSummary(currentUser?.branchId)
  const branchName = currentUser.branchName || 'Branch'

  const summary = data?.summary || {
    totalBranches: 1,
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
    { stage: 'Active', count: 0 },
    { stage: 'Overdue', count: 0 },
  ]

  const recentApps = data?.recentApplications || []
  const branchStaff = data?.teamMembers || []

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">Dashboard</h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{branchName}</p>
        </div>
        <Button size="sm" onClick={() => navigate('/loans/pending-approval')} className="h-8 bg-blue-600 text-xs text-white hover:bg-blue-700">
          Approvals ({summary.pendingApplicationsCount})
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard loading={loading} title="Approvals" value={summary.pendingApplicationsCount} subtitle="Waiting" icon={FileText} onClick={() => navigate('/loans/pending-approval')} />
        <StatCard loading={loading} title="Active loans" value={formatINR(summary.totalDisbursed)} subtitle={`${summary.activeLoansCount} running`} icon={CreditCard} onClick={() => navigate('/loans/active')} />
        <StatCard loading={loading} color="indigo" title="Customers" value={summary.totalCustomers} subtitle={`${summary.verifiedBorrowers} KYC done`} icon={Users} onClick={() => navigate('/customers')} />
        <StatCard loading={loading} color="emerald" title="Collections" value={formatINR(summary.todayCollection || summary.monthlyCollection)} subtitle="Today" icon={Wallet} onClick={() => navigate('/collections/today-due')} />
        <StatCard loading={loading} color="rose" title="Overdue" value={summary.overdueCount} subtitle={formatINR(summary.overdueAmount)} icon={AlertTriangle} onClick={() => navigate('/loans/overdue')} />
        <StatCard loading={loading} title="Centres" value={summary.totalCentres} subtitle="In this branch" icon={MapPin} onClick={() => navigate('/centres')} />
        <StatCard loading={loading} color="indigo" title="Groups" value={summary.totalGroups} subtitle="Under centres" icon={Users} onClick={() => navigate('/groups')} />
        <StatCard loading={loading} color="slate" title="Users" value={branchStaff.length} subtitle="In this branch" icon={ShieldCheck} onClick={() => navigate('/users')} />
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

        <DashCard title="Approvals">
          <div className="flex h-full flex-col justify-between gap-4">
            <div>
              {loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-40" />
                </div>
              ) : (
                <>
                  <p className="text-2xl font-semibold text-slate-900">{summary.pendingApplicationsCount}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {summary.pendingApplicationsCount > 0 ? 'Loans waiting for you' : 'Nothing waiting'}
                  </p>
                </>
              )}
            </div>
            <Button onClick={() => navigate('/loans/pending-approval')} className="h-8 bg-blue-600 text-xs text-white hover:bg-blue-700">
              Review
            </Button>
          </div>
        </DashCard>

        <DashCard title="Tasks">
          <div className="-mx-2">
            <DashLink label={`${summary.pendingApplicationsCount} to approve`} onClick={() => navigate('/loans/pending-approval')} />
            <DashLink label="Reconcile" onClick={() => navigate('/finance/reconciliation')} />
            <DashLink label="Centres" onClick={() => navigate('/centres')} />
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
                  <p className="truncate text-xs text-slate-500">{app.centreName || app.branchName}</p>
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
          <DashRows loading={loading}>{branchStaff.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">No staff</p>
          ) : (
            branchStaff.map((user: any) => (
              <div key={user._id || user.id || user.employeeId} className="flex items-center justify-between gap-3 px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-900">{user.name}</p>
                  <p className="truncate text-xs text-slate-500">{user.mobile}</p>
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

export default BranchManagerDashboard
