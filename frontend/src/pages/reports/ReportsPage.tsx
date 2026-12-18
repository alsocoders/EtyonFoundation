import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import { StatCard } from '@/components/common'
import { formatINR } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import {
  CreditCard,
  Wallet,
  AlertTriangle,
  Banknote,
  Landmark,
  Smartphone,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Users,
  Percent,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts'

const MODE_COLORS: Record<string, string> = {
  CASH: '#059669',
  UPI: '#4f46e5',
  BANK: '#0284c7',
  CHEQUE: '#d97706',
  OTHER: '#64748b',
}

type Analytics = Awaited<ReturnType<typeof api.reports.getAnalytics>>

function FilterSelect({
  label,
  value,
  onChange,
  options,
  disabled,
  allLabel,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  disabled?: boolean
  allLabel: string
}) {
  return (
    <div className="space-y-1 min-w-0">
      <Label className="text-[11px] font-semibold text-slate-600">{label}</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className="bg-white text-xs h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-white max-h-64">
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ChartCard({
  title,
  subtitle,
  loading,
  empty,
  children,
}: {
  title: string
  subtitle?: string
  loading: boolean
  empty?: boolean
  children: React.ReactNode
}) {
  return (
    <Card className="border-slate-200 shadow-none">
      <CardContent className="p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle ? <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p> : null}
        </div>
        <div className="h-64">
          {loading ? (
            <div className="h-full animate-pulse rounded-lg bg-slate-100" />
          ) : empty ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 rounded-lg border border-dashed border-slate-200">
              No data for current filters
            </div>
          ) : (
            children
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export const ReportsPage: React.FC = () => {
  usePageData(['branches'])
  const { branches, currentUser } = useStore()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState<Analytics | null>(null)

  const [branchId, setBranchId] = useState('all')
  const [centreId, setCentreId] = useState('all')
  const [groupId, setGroupId] = useState('all')
  const [loanProduct, setLoanProduct] = useState('all')
  const [stateId, setStateId] = useState('all')
  const [districtId, setDistrictId] = useState('all')
  const [blockId, setBlockId] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const [centres, setCentres] = useState<{ value: string; label: string }[]>([])
  const [groups, setGroups] = useState<{ value: string; label: string }[]>([])
  const [products, setProducts] = useState<{ value: string; label: string }[]>([])
  const [states, setStates] = useState<{ value: string; label: string }[]>([])
  const [districts, setDistricts] = useState<{ value: string; label: string }[]>([])
  const [blocks, setBlocks] = useState<{ value: string; label: string }[]>([])

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN'
  const scopedBranchId = isSuperAdmin ? (branchId !== 'all' ? branchId : '') : currentUser?.branchId || ''

  useEffect(() => {
    api.products
      .getAll({ limit: 200, status: 'ACTIVE' })
      .then((res) => {
        const items = res?.items || (Array.isArray(res) ? res : [])
        setProducts(items.map((p: any) => ({ value: p.name, label: `${p.name} (${p.code})` })))
      })
      .catch(() => setProducts([]))
    api.locations
      .getStates({ limit: 200 })
      .then((res) => {
        const items = res?.items || (Array.isArray(res) ? res : [])
        setStates(items.map((s: any) => ({ value: s.stateId || s.id, label: s.name })))
      })
      .catch(() => setStates([]))
  }, [])

  useEffect(() => {
    if (!scopedBranchId) {
      setCentres([])
      setCentreId('all')
      return
    }
    api.centres
      .getAll({ branchId: scopedBranchId, limit: 200 })
      .then((res) => {
        const items = res?.items || (Array.isArray(res) ? res : [])
        setCentres(items.map((c: any) => ({ value: c.centreId || c.id, label: c.name })))
      })
      .catch(() => setCentres([]))
    setCentreId('all')
    setGroupId('all')
  }, [scopedBranchId])

  useEffect(() => {
    if (centreId === 'all') {
      setGroups([])
      setGroupId('all')
      return
    }
    api.groups
      .getAll({ centreId, limit: 200 })
      .then((res) => {
        const items = res?.items || (Array.isArray(res) ? res : [])
        setGroups(items.map((g: any) => ({ value: g.groupId || g.id, label: g.name })))
      })
      .catch(() => setGroups([]))
    setGroupId('all')
  }, [centreId])

  useEffect(() => {
    if (stateId === 'all') {
      setDistricts([])
      setDistrictId('all')
      return
    }
    api.locations
      .getDistricts({ stateId, limit: 200 })
      .then((res) => {
        const items = res?.items || (Array.isArray(res) ? res : [])
        setDistricts(items.map((d: any) => ({ value: d.districtId || d.id, label: d.name })))
      })
      .catch(() => setDistricts([]))
    setDistrictId('all')
    setBlockId('all')
  }, [stateId])

  useEffect(() => {
    if (districtId === 'all') {
      setBlocks([])
      setBlockId('all')
      return
    }
    api.locations
      .getBlocks({ districtId, limit: 200 })
      .then((res) => {
        const items = res?.items || (Array.isArray(res) ? res : [])
        setBlocks(items.map((b: any) => ({ value: b.blockId || b.id, label: b.name })))
      })
      .catch(() => setBlocks([]))
    setBlockId('all')
  }, [districtId])

  const queryParams = useMemo(() => {
    const p: Record<string, string> = {}
    if (branchId !== 'all') p.branchId = branchId
    if (centreId !== 'all') p.centreId = centreId
    if (groupId !== 'all') p.groupId = groupId
    if (loanProduct !== 'all') p.loanProduct = loanProduct
    if (stateId !== 'all') p.stateId = stateId
    if (districtId !== 'all') p.districtId = districtId
    if (blockId !== 'all') p.blockId = blockId
    if (fromDate) p.fromDate = fromDate
    if (toDate) p.toDate = toDate
    return p
  }, [branchId, centreId, groupId, loanProduct, stateId, districtId, blockId, fromDate, toDate])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.reports.getAnalytics(queryParams)
      setData(res)
    } catch (err: any) {
      setData(null)
      setError(err?.message || 'Could not load report analytics. Restart backend if needed.')
    } finally {
      setLoading(false)
    }
  }, [queryParams])

  useEffect(() => {
    load()
  }, [load])

  const summary = data?.summary || {
    loanCount: 0,
    activeLoans: 0,
    overdueLoans: 0,
    closedLoans: 0,
    totalLoanAmount: 0,
    totalDisbursed: 0,
    totalCollected: 0,
    totalPaidOnLoans: 0,
    outstanding: 0,
    overdueAmount: 0,
    dueAmount: 0,
    dueInstallments: 0,
    collectionCount: 0,
    todayCollected: 0,
    paymentModes: { CASH: 0, UPI: 0, BANK: 0, CHEQUE: 0 },
  }

  const recoveryRate =
    summary.totalDisbursed > 0
      ? Math.min(100, Math.round((Number(summary.totalCollected) / Number(summary.totalDisbursed)) * 1000) / 10)
      : 0

  const pieData = useMemo(() => {
    const modes = summary.paymentModes || {}
    return (['CASH', 'UPI', 'BANK', 'CHEQUE'] as const)
      .map((mode) => ({ name: mode, value: Number(modes[mode]) || 0 }))
      .filter((d) => d.value > 0)
  }, [summary.paymentModes])

  const portfolioMix = useMemo(
    () =>
      [
        { name: 'Active', value: Number(summary.activeLoans) || 0 },
        { name: 'Overdue', value: Number(summary.overdueLoans) || 0 },
        { name: 'Closed', value: Number(summary.closedLoans) || 0 },
      ].filter((d) => d.value > 0),
    [summary.activeLoans, summary.overdueLoans, summary.closedLoans]
  )

  const moneyFlow = useMemo(
    () => [
      { name: 'Disbursed', amount: Number(summary.totalDisbursed) || 0 },
      { name: 'Collected', amount: Number(summary.totalCollected) || 0 },
      { name: 'Outstanding', amount: Number(summary.outstanding) || 0 },
      { name: 'Due now', amount: Number(summary.dueAmount) || 0 },
      { name: 'Overdue amt', amount: Number(summary.overdueAmount) || 0 },
    ],
    [summary]
  )

  const scopeLabel = useMemo(() => {
    const parts: string[] = []
    if (isSuperAdmin) {
      parts.push(branchId === 'all' ? 'All branches' : branches.find((b) => (b.branchId || b.id) === branchId)?.name || branchId)
    } else {
      parts.push(currentUser?.branchName || 'Your branch')
    }
    if (centreId !== 'all') parts.push(centres.find((c) => c.value === centreId)?.label || centreId)
    if (groupId !== 'all') parts.push(groups.find((g) => g.value === groupId)?.label || groupId)
    if (loanProduct !== 'all') parts.push(loanProduct)
    if (fromDate || toDate) parts.push(`${fromDate || '…'} → ${toDate || '…'}`)
    return parts.join(' · ')
  }, [
    isSuperAdmin,
    branchId,
    branches,
    currentUser,
    centreId,
    centres,
    groupId,
    groups,
    loanProduct,
    fromDate,
    toDate,
  ])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Portfolio money in / out — disbursed, collected, due, and payment mix
          </p>
          <p className="text-[11px] text-slate-400 mt-1">{scopeLabel}</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={load} disabled={loading}>
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Card className="border-slate-200 shadow-none">
        <CardContent className="p-3.5 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Filters</p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {isSuperAdmin && (
              <FilterSelect
                label="Branch"
                value={branchId}
                onChange={setBranchId}
                options={branches.map((b) => ({ value: b.branchId || b.id, label: b.name }))}
                allLabel="All branches"
              />
            )}
            <FilterSelect
              label="Centre"
              value={centreId}
              onChange={setCentreId}
              options={centres}
              disabled={!scopedBranchId}
              allLabel="All centres"
            />
            <FilterSelect
              label="Group"
              value={groupId}
              onChange={setGroupId}
              options={groups}
              disabled={centreId === 'all'}
              allLabel="All groups"
            />
            <FilterSelect
              label="Product"
              value={loanProduct}
              onChange={setLoanProduct}
              options={products}
              allLabel="All products"
            />
            <FilterSelect
              label="State"
              value={stateId}
              onChange={setStateId}
              options={states}
              allLabel="All states"
            />
            <FilterSelect
              label="District"
              value={districtId}
              onChange={setDistrictId}
              options={districts}
              disabled={stateId === 'all'}
              allLabel="All districts"
            />
            <FilterSelect
              label="Block"
              value={blockId}
              onChange={setBlockId}
              options={blocks}
              disabled={districtId === 'all'}
              allLabel="All blocks"
            />
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">From</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="text-xs h-9 bg-white" />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-slate-600">To</Label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="text-xs h-9 bg-white" />
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          loading={loading}
          title="Total disbursed"
          value={formatINR(summary.totalDisbursed)}
          subtitle={`${summary.loanCount} loans given`}
          icon={CreditCard}
        />
        <StatCard
          loading={loading}
          color="emerald"
          title="Total collected"
          value={formatINR(summary.totalCollected)}
          subtitle={`${summary.collectionCount} receipts · Today ${formatINR(summary.todayCollected)}`}
          icon={Wallet}
        />
        <StatCard
          loading={loading}
          color="indigo"
          title="Outstanding"
          value={formatINR(summary.outstanding)}
          subtitle={`${summary.activeLoans} active loans`}
          icon={Landmark}
        />
        <StatCard
          loading={loading}
          color="rose"
          title="Due / overdue"
          value={formatINR(summary.dueAmount)}
          subtitle={`${summary.dueInstallments} EMIs · Overdue ${formatINR(summary.overdueAmount)}`}
          icon={AlertTriangle}
        />
        <StatCard
          loading={loading}
          color="emerald"
          title="Cash"
          value={formatINR(summary.paymentModes?.CASH || 0)}
          subtitle="Collected in cash"
          icon={Banknote}
        />
        <StatCard
          loading={loading}
          color="indigo"
          title="UPI"
          value={formatINR(summary.paymentModes?.UPI || 0)}
          subtitle="Collected via UPI"
          icon={Smartphone}
        />
        <StatCard
          loading={loading}
          color="blue"
          title="Bank"
          value={formatINR(summary.paymentModes?.BANK || 0)}
          subtitle="Collected via bank"
          icon={Landmark}
        />
        <StatCard
          loading={loading}
          color="amber"
          title="Recovery rate"
          value={`${recoveryRate}%`}
          subtitle={`Collected vs disbursed · ${summary.overdueLoans} overdue loans`}
          icon={Percent}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <ChartCard title="Money flow" subtitle="Disbursed vs collected vs due" loading={loading} empty={!moneyFlow.some((m) => m.amount > 0)}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={moneyFlow}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} width={64} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
              <Tooltip formatter={(v: any) => formatINR(Number(v) || 0)} />
              <Bar dataKey="amount" name="Amount" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Collection by mode" subtitle="Cash · UPI · Bank · Cheque" loading={loading} empty={pieData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={2}>
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={MODE_COLORS[entry.name] || MODE_COLORS.OTHER} />
                ))}
              </Pie>
              <Tooltip formatter={(v: any) => formatINR(Number(v) || 0)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Disbursement by branch" subtitle="Loan amount given per branch" loading={loading} empty={!data?.charts?.byBranch?.length}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.charts?.byBranch || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={54} />
              <YAxis tick={{ fontSize: 10 }} width={56} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
              <Tooltip formatter={(v: any) => formatINR(Number(v) || 0)} />
              <Legend />
              <Bar dataKey="disbursed" name="Disbursed" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="outstanding" name="Outstanding" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Loans by product" subtitle="How much given under each product" loading={loading} empty={!data?.charts?.byProduct?.length}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.charts?.byProduct || []} layout="vertical" margin={{ left: 4, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: any) => formatINR(Number(v) || 0)} />
              <Bar dataKey="amount" name="Loan amount" fill="#4f46e5" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Collection trend" subtitle="Day-wise cash / UPI / bank" loading={loading} empty={!data?.charts?.collectionTrend?.length}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.charts?.collectionTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} width={56} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
              <Tooltip formatter={(v: any) => formatINR(Number(v) || 0)} />
              <Legend />
              <Area type="monotone" dataKey="cash" name="Cash" stackId="1" stroke="#059669" fill="#05966933" />
              <Area type="monotone" dataKey="upi" name="UPI" stackId="1" stroke="#4f46e5" fill="#4f46e533" />
              <Area type="monotone" dataKey="bank" name="Bank" stackId="1" stroke="#0284c7" fill="#0284c733" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Loan book mix" subtitle="Active vs overdue vs closed count" loading={loading} empty={portfolioMix.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={portfolioMix} dataKey="value" nameKey="name" innerRadius={50} outerRadius={88}>
                {portfolioMix.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.name === 'Active' ? '#2563eb' : entry.name === 'Overdue' ? '#e11d48' : '#64748b'}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Users className="size-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Loans in scope</div>
              <div className="text-base font-bold text-slate-900">{loading ? '…' : summary.loanCount}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="size-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Paid on loans</div>
              <div className="text-base font-bold text-slate-900">{loading ? '…' : formatINR(summary.totalPaidOnLoans)}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <TrendingDown className="size-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Still to recover</div>
              <div className="text-base font-bold text-slate-900">
                {loading
                  ? '…'
                  : formatINR(Math.max(0, Number(summary.totalDisbursed) - Number(summary.totalCollected)))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default ReportsPage
