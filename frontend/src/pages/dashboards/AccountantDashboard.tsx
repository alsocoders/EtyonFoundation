import React from 'react'
import { useStore } from '@/services/store'
import { useDashboardSummary } from './useDashboardSummary'
import { StatCard } from '@/components/common/StatCard'
import { DashCard, DashChart, DashLink, DashRows } from './DashboardSection'
import { formatINR } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  CreditCard,
  Wallet,
  Landmark,
  Banknote,
  Receipt,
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

export const AccountantDashboard: React.FC = () => {
  const { currentUser } = useStore()
  const navigate = useNavigate()
  const { data, loading } = useDashboardSummary(currentUser?.branchId)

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
    todayCashCollection: 0,
    todayOnlineCollection: 0,
    pendingCashDeposit: 0,
    todayBankDeposits: 0,
    totalCentres: 0,
    totalGroups: 0,
  }

  const pipelineData = [
    { stage: 'To pay', count: summary.readyForDisbursementCount },
    { stage: 'Active', count: summary.activeLoansCount },
    { stage: 'Overdue', count: summary.overdueCount },
    { stage: 'Deposits', count: summary.todayBankDeposits > 0 ? 1 : 0 },
  ]

  const recentCols = data?.recentCollections || []
  const recentDisb = data?.recentDisbursements || []

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">Dashboard</h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{currentUser.branchName || 'Accounts'}</p>
        </div>
        <Button size="sm" onClick={() => navigate('/loans/applications?status=BM_APPROVED,READY_FOR_DISBURSEMENT')} className="h-8 bg-blue-600 text-xs text-white hover:bg-blue-700">
          To disburse ({summary.readyForDisbursementCount})
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard loading={loading} title="To disburse" value={summary.readyForDisbursementCount} subtitle="Approved" icon={CreditCard} onClick={() => navigate('/loans/applications?status=BM_APPROVED,READY_FOR_DISBURSEMENT')} />
        <StatCard loading={loading} color="emerald" title="Collections" value={formatINR(summary.todayCollection || summary.monthlyCollection)} subtitle="Today" icon={Wallet} onClick={() => navigate('/collections/today-due')} />
        <StatCard loading={loading} title="Cash" value={formatINR(summary.todayCashCollection)} subtitle="With field staff" icon={Banknote} onClick={() => navigate('/finance/cash-collection')} />
        <StatCard loading={loading} color="indigo" title="Bank deposit" value={formatINR(summary.todayBankDeposits)} subtitle="Today" icon={Landmark} onClick={() => navigate('/finance/bank-deposit')} />
        <StatCard loading={loading} color="emerald" title="To deposit" value={formatINR(summary.pendingCashDeposit)} subtitle="Cash not deposited" icon={Receipt} onClick={() => navigate('/finance/reconciliation')} />
        <StatCard loading={loading} title="Disbursed" value={formatINR(summary.totalDisbursed)} subtitle="Total paid out" icon={CreditCard} onClick={() => navigate('/loans/applications?status=DISBURSED')} />
        <StatCard loading={loading} color="indigo" title="Outstanding" value={formatINR(summary.outstandingAmount)} subtitle="Still to collect" icon={Wallet} onClick={() => navigate('/loans/active')} />
        <StatCard loading={loading} color="slate" title="Active loans" value={summary.activeLoansCount} subtitle={`${summary.overdueCount} overdue`} icon={CreditCard} onClick={() => navigate('/loans/active')} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <DashCard title="Accounts">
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

        <DashCard title="Cash">
          <div className="flex h-full flex-col justify-between gap-4">
            <div>
              {loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-24" />
                  <Skeleton className="h-3 w-36" />
                </div>
              ) : (
                <>
                  <p className="text-2xl font-semibold text-slate-900">{formatINR(summary.todayCashCollection)}</p>
                  <p className="mt-1 text-sm text-slate-500">Collected in cash today</p>
                  <p className="mt-1 text-xs text-slate-400">{formatINR(summary.pendingCashDeposit)} still to deposit</p>
                </>
              )}
            </div>
            <Button onClick={() => navigate('/finance/reconciliation')} className="h-8 bg-blue-600 text-xs text-white hover:bg-blue-700">
              Reconcile
            </Button>
          </div>
        </DashCard>

        <DashCard title="Tasks">
          <div className="-mx-2">
            <DashLink label={`${summary.readyForDisbursementCount} to disburse`} onClick={() => navigate('/loans/applications?status=BM_APPROVED,READY_FOR_DISBURSEMENT')} />
            <DashLink label="Bank deposit" onClick={() => navigate('/finance/bank-deposit')} />
            <DashLink label="Receipts" onClick={() => navigate('/finance/receipts')} />
          </div>
        </DashCard>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <DashCard
          title="Recent disbursements"
          extra={
            <Button variant="outline" size="sm" onClick={() => navigate('/loans/applications?status=DISBURSED')} className="h-7 gap-1 text-xs">
              All <ArrowUpRight className="size-3" />
            </Button>
          }
          bodyClassName="px-0 py-1"
        >
          <DashRows loading={loading}>{recentDisb.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">No disbursements</p>
          ) : (
            recentDisb.map((d: any) => (
              <div key={d._id || d.id || d.disbursementId} className="flex items-center justify-between gap-3 px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-900">{d.customerName}</p>
                  <p className="truncate text-xs text-slate-500">{d.utrNumber || d.bankName || '—'}</p>
                </div>
                <p className="shrink-0 text-sm font-medium text-slate-900">{formatINR(d.loanAmount)}</p>
              </div>
            ))
          )}</DashRows>
        </DashCard>

        <DashCard
          title="Recent collections"
          extra={
            <Button variant="outline" size="sm" onClick={() => navigate('/collections/history')} className="h-7 gap-1 text-xs">
              All <ArrowUpRight className="size-3" />
            </Button>
          }
          bodyClassName="px-0 py-1"
        >
          <DashRows loading={loading}>{recentCols.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">No collections</p>
          ) : (
            recentCols.map((c: any) => (
              <div key={c._id || c.id || c.collectionId} className="flex items-center justify-between gap-3 px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-900">{c.customerName}</p>
                  <p className="truncate text-xs text-slate-500">{c.receiptNumber} · {c.paymentMode}</p>
                </div>
                <p className="shrink-0 text-sm font-medium text-slate-900">{formatINR(c.amountReceived)}</p>
              </div>
            ))
          )}</DashRows>
        </DashCard>
      </div>
    </div>
  )
}

export default AccountantDashboard
