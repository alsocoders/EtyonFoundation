import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  StatusBadge,
  useServerTable,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import { formatINR } from '@/lib/utils'
import {
  ArrowLeft,
  Building2,
  Mail,
  MapPin,
  Phone,
  Users,
  UserCog,
  Wallet,
} from 'lucide-react'
import type { Branch } from '@/types'
import { ListRowsSkeleton } from '@/components/common/PageSkeletons'

function shown(value?: string | number | null) {
  if (value === undefined || value === null || String(value).trim() === '') return 'Not set'
  return String(value)
}

function totalOf(res: any) {
  if (res?.pagination?.total != null) return Number(res.pagination.total) || 0
  if (Array.isArray(res)) return res.length
  return res?.items?.length || 0
}

function StaffTable({ branchId, role }: { branchId: string; role?: string }) {
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) =>
      api.users.getAll({
        ...params,
        branchId,
        ...(role ? { role } : {}),
      }),
    dependencies: [branchId, role || ''],
    defaultLimit: 10,
    transform: (u) => ({
      ...u,
      id: u.employeeId || u.id || (u._id ? String(u._id) : ''),
    }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
      cell: (row) => (
        <div>
          <div className="text-xs font-semibold text-slate-900">{row.name}</div>
          <div className="text-[11px] text-slate-500 font-mono">{row.employeeId}</div>
        </div>
      ),
    },
    {
      header: 'Role',
      cell: (row) => (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
          {String(row.role || '').replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      header: 'Contact',
      cell: (row) => (
        <div className="text-xs text-slate-600">
          <div>{row.mobile || '—'}</div>
          <div className="text-[11px] text-slate-500">{row.email || ''}</div>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ]

  return (
    <PanelDataTable
      title={role ? String(role).replace(/_/g, ' ') : 'All staff'}
      description="Assigned to this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search staff by name, mobile, email..."
    />
  )
}

function CentresTable({ branchId }: { branchId: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.centres.getAll({ ...params, branchId }),
    dependencies: [branchId],
    defaultLimit: 10,
    transform: (c) => ({ ...c, id: c.centreId || c.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Centre',
      cell: (row) => (
        <button type="button" className="text-left hover:underline" onClick={() => navigate(`/centres/${row.centreId || row.id}`)}>
          <div className="text-xs font-semibold text-slate-900">{row.name}</div>
          <div className="text-[11px] font-mono text-blue-600">{row.centreId}</div>
        </button>
      ),
    },
    { header: 'Collection day', accessorKey: 'collectionDay' },
    { header: 'FO', accessorKey: 'fieldOfficerName' },
    {
      header: 'Groups / Members',
      cell: (row) => (
        <span className="text-xs text-slate-600">
          {row.totalGroups || 0} groups · {row.totalMembers || 0} members
        </span>
      ),
    },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Centres"
      description="Centres under this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search centres..."
    />
  )
}

function GroupsTable({ branchId }: { branchId: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.groups.getAll({ ...params, branchId }),
    dependencies: [branchId],
    defaultLimit: 10,
    transform: (g) => ({ ...g, id: g.groupId || g.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Group',
      cell: (row) => (
        <button type="button" className="text-left hover:underline" onClick={() => navigate(`/groups/${row.groupId || row.id}`)}>
          <div className="text-xs font-semibold text-slate-900">{row.name}</div>
          <div className="text-[11px] font-mono text-blue-600">{row.groupId}</div>
        </button>
      ),
    },
    { header: 'Centre', accessorKey: 'centreName' },
    { header: 'Leader', cell: (row) => <span className="text-xs">{row.groupLeaderName || 'Not set'}</span> },
    { header: 'Members', cell: (row) => <span className="text-xs font-semibold">{row.membersCount || 0}</span> },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Groups"
      description="Groups under this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search groups..."
    />
  )
}

function CustomersTable({ branchId }: { branchId: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.customers.getAll({ ...params, branchId }),
    dependencies: [branchId],
    defaultLimit: 10,
    transform: (c) => ({ ...c, id: c.customerId || c.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Customer',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/customers/profile/${row.customerId || row.id}`)}
        >
          <div className="text-xs font-semibold text-slate-900">{row.fullName}</div>
          <div className="text-[11px] font-mono text-blue-600">{row.customerId}</div>
        </button>
      ),
    },
    { header: 'Mobile', accessorKey: 'mobileNumber' },
    { header: 'Centre', accessorKey: 'centreName' },
    { header: 'Group', accessorKey: 'groupName' },
    { header: 'KYC', cell: (row) => <StatusBadge status={row.kycStatus} /> },
  ]

  return (
    <PanelDataTable
      title="Customers"
      description="Borrowers under this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search customers..."
    />
  )
}

function LoansTable({ branchId }: { branchId: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.loans.getActive({ ...params, branchId }),
    dependencies: [branchId],
    defaultLimit: 10,
    transform: (l) => ({ ...l, id: l.loanCode || l.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Loan',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/loans/details/${row.loanCode || row.applicationNumber || row.id}`)}
        >
          <div className="text-xs font-semibold text-blue-600 font-mono">{row.loanCode || row.applicationNumber}</div>
          <div className="text-[11px] text-slate-500">{row.customerName}</div>
        </button>
      ),
    },
    { header: 'Product', accessorKey: 'loanProduct' },
    {
      header: 'Amount',
      cell: (row) => <span className="text-xs font-semibold">{formatINR(row.loanAmount || row.requestedAmount || 0)}</span>,
    },
    {
      header: 'Outstanding',
      cell: (row) => <span className="text-xs">{formatINR(row.outstanding || 0)}</span>,
    },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Loans"
      description="Active and overdue loans in this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search loans..."
    />
  )
}

export const BranchDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [branch, setBranch] = useState<Branch | null>(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [counts, setCounts] = useState({
    bm: 0,
    fo: 0,
    accountant: 0,
    centres: 0,
    groups: 0,
    customers: 0,
    loans: 0,
  })
  const [staffRole, setStaffRole] = useState<'ALL' | 'BRANCH_MANAGER' | 'FIELD_OFFICER' | 'ACCOUNTANT'>('ALL')
  const [tab, setTab] = useState('overview')

  const branchId = useMemo(() => String(id || '').trim(), [id])

  useEffect(() => {
    if (!branchId || branchId === 'undefined') {
      setMissing(true)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setMissing(false)

    Promise.all([
      api.branches.getById(branchId),
      api.users.getAll({ branchId, role: 'BRANCH_MANAGER', limit: 1 }),
      api.users.getAll({ branchId, role: 'FIELD_OFFICER', limit: 1 }),
      api.users.getAll({ branchId, role: 'ACCOUNTANT', limit: 1 }),
      api.centres.getAll({ branchId, limit: 1 }),
      api.groups.getAll({ branchId, limit: 1 }),
      api.customers.getAll({ branchId, limit: 1 }),
      api.loans.getActive({ branchId, limit: 1 }),
    ])
      .then(([branchRes, bmRes, foRes, accRes, centresRes, groupsRes, customersRes, loansRes]) => {
        if (cancelled) return
        if (!branchRes) {
          setMissing(true)
          return
        }
        setBranch({
          ...branchRes,
          id: branchRes.branchId || branchRes.id,
        })
        setCounts({
          bm: totalOf(bmRes),
          fo: totalOf(foRes),
          accountant: totalOf(accRes),
          centres: totalOf(centresRes),
          groups: totalOf(groupsRes),
          customers: totalOf(customersRes),
          loans: totalOf(loansRes),
        })
      })
      .catch(() => {
        if (!cancelled) setMissing(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [branchId])

  if (loading) {
    return (
      <div className="space-y-4 p-1">
        <ListRowsSkeleton rows={8} />
      </div>
    )
  }

  if (missing || !branch) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Branch Not Found</h3>
        <p className="text-xs text-slate-500">This branch is not in the registry or you do not have access.</p>
        <Button onClick={() => navigate('/branches')}>Back to Branches</Button>
      </div>
    )
  }

  const address = [
    branch.addressLine1 || branch.address,
    branch.addressLine2,
    branch.blockName,
    branch.districtName || branch.district,
    branch.stateName || branch.state,
    branch.pincode,
  ]
    .filter(Boolean)
    .join(', ')

  const effectiveId = branch.branchId || branch.id || branchId

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs -ml-2" onClick={() => navigate('/branches')}>
            <ArrowLeft className="size-3.5 mr-1" />
            Branches
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{branch.name}</h1>
            <StatusBadge status={branch.status || 'ACTIVE'} />
          </div>
          <p className="text-xs text-slate-500 font-mono">{branch.branchId || branch.code}</p>
        </div>
        <Button variant="outline" size="sm" className="text-xs" asChild>
          <Link to={`/users?branchId=${effectiveId}`}>Manage staff</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <UserCog className="size-3" /> Staff
            </div>
            <div className="text-sm font-bold text-slate-900">
              {counts.bm + counts.fo + counts.accountant}
            </div>
            <div className="text-[11px] text-slate-500">
              {counts.bm} BM · {counts.fo} FO · {counts.accountant} Acc
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Building2 className="size-3" /> Centres / Groups
            </div>
            <div className="text-sm font-bold text-slate-900">
              {counts.centres} / {counts.groups}
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Users className="size-3" /> Customers
            </div>
            <div className="text-sm font-bold text-slate-900">{counts.customers}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Wallet className="size-3" /> Active loans
            </div>
            <div className="text-sm font-bold text-slate-900">{counts.loans}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className={sectionTabListClass}>
          <TabsTrigger value="overview" className={sectionTabClass}>
            Overview
          </TabsTrigger>
          <TabsTrigger value="staff" className={sectionTabClass}>
            Staff ({counts.bm + counts.fo + counts.accountant})
          </TabsTrigger>
          <TabsTrigger value="centres" className={sectionTabClass}>
            Centres ({counts.centres})
          </TabsTrigger>
          <TabsTrigger value="groups" className={sectionTabClass}>
            Groups ({counts.groups})
          </TabsTrigger>
          <TabsTrigger value="customers" className={sectionTabClass}>
            Customers ({counts.customers})
          </TabsTrigger>
          <TabsTrigger value="loans" className={sectionTabClass}>
            Loans ({counts.loans})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-3 space-y-3">
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-slate-500">Contact</div>
                  <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                    <Phone className="size-3 text-slate-400" />
                    {shown(branch.contactNumber || (branch as any).phone)}
                  </div>
                  <div className="text-slate-600 mt-1 flex items-center gap-1.5">
                    <Mail className="size-3 text-slate-400" />
                    {shown(branch.email)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Opened</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{shown((branch as any).openedDate)}</div>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                <div className="text-slate-500 flex items-center gap-1 mb-1">
                  <MapPin className="size-3" /> Address
                </div>
                <p className="text-slate-800">{address || 'Address not listed'}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff" className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'BRANCH_MANAGER', label: `BM (${counts.bm})` },
                { id: 'FIELD_OFFICER', label: `FO (${counts.fo})` },
                { id: 'ACCOUNTANT', label: `Accountant (${counts.accountant})` },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                type="button"
                size="sm"
                variant={staffRole === opt.id ? 'default' : 'outline'}
                className="h-7 text-xs"
                onClick={() => setStaffRole(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
          {tab === 'staff' && (
            <StaffTable
              branchId={effectiveId}
              role={staffRole === 'ALL' ? undefined : staffRole}
            />
          )}
        </TabsContent>

        <TabsContent value="centres" className="mt-3">
          {tab === 'centres' && <CentresTable branchId={effectiveId} />}
        </TabsContent>

        <TabsContent value="groups" className="mt-3">
          {tab === 'groups' && <GroupsTable branchId={effectiveId} />}
        </TabsContent>

        <TabsContent value="customers" className="mt-3">
          {tab === 'customers' && <CustomersTable branchId={effectiveId} />}
        </TabsContent>

        <TabsContent value="loans" className="mt-3">
          {tab === 'loans' && <LoansTable branchId={effectiveId} />}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default BranchDetailsPage
