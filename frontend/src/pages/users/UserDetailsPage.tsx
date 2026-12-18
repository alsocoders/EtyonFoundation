import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
import { ArrowLeft, Building2, Mail, Phone, Shield } from 'lucide-react'
import type { User } from '@/types'
import { ListRowsSkeleton } from '@/components/common/PageSkeletons'

function shown(v?: string | number | null) {
  if (v === undefined || v === null || String(v).trim() === '') return 'Not set'
  return String(v)
}

function CustomersTab({ user }: { user: User }) {
  const navigate = useNavigate()
  const foId = user.employeeId || user.id
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) =>
      api.customers.getAll({
        ...params,
        ...(user.role === 'FIELD_OFFICER'
          ? { fieldOfficerId: foId }
          : { branchId: user.branchId }),
      }),
    dependencies: [user.employeeId, user.branchId, user.role],
    transform: (c) => ({ ...c, id: c.customerId || c.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Customer',
      cell: (row) => (
        <button type="button" className="text-left hover:underline" onClick={() => navigate(`/customers/profile/${row.customerId}`)}>
          <div className="text-xs font-semibold">{row.fullName}</div>
          <div className="text-[11px] font-mono text-blue-600">{row.customerId}</div>
        </button>
      ),
    },
    { header: 'Centre', accessorKey: 'centreName' },
    { header: 'Group', accessorKey: 'groupName' },
    { header: 'KYC', cell: (row) => <StatusBadge status={row.kycStatus} /> },
  ]

  return (
    <PanelDataTable
      title="Customers"
      description={user.role === 'FIELD_OFFICER' ? 'Assigned to this field officer' : 'Under this branch'}
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search customers..."
    />
  )
}

function LoansTab({ user }: { user: User }) {
  const navigate = useNavigate()
  const foId = user.employeeId || user.id
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) =>
      api.loans.getActive({
        ...params,
        ...(user.role === 'FIELD_OFFICER'
          ? { fieldOfficerId: foId }
          : { branchId: user.branchId }),
      }),
    dependencies: [user.employeeId, user.branchId, user.role],
    transform: (l) => ({ ...l, id: l.loanCode || l.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Loan',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/loans/details/${row.loanCode || row.applicationNumber}`)}
        >
          <div className="text-xs font-mono font-semibold text-blue-600">{row.loanCode}</div>
          <div className="text-[11px] text-slate-500">{row.customerName}</div>
        </button>
      ),
    },
    { header: 'Product', accessorKey: 'loanProduct' },
    {
      header: 'Amount',
      cell: (row) => <span className="text-xs font-semibold">{formatINR(row.loanAmount || 0)}</span>,
    },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Loans"
      description="Active / overdue loans linked to this user scope"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search loans..."
    />
  )
}

function CollectionsTab({ user }: { user: User }) {
  const foId = user.employeeId || user.id
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) =>
      api.collections.getAll({
        ...params,
        ...(user.role === 'FIELD_OFFICER'
          ? { fieldOfficerId: foId }
          : { branchId: user.branchId }),
      }),
    dependencies: [user.employeeId, user.branchId, user.role],
    transform: (c) => ({ ...c, id: c.collectionId || c.id }),
  })

  const columns: DataTableColumn<any>[] = [
    { header: 'Collection ID', accessorKey: 'collectionId' },
    { header: 'Customer', accessorKey: 'customerName' },
    {
      header: 'Amount',
      cell: (row) => <span className="text-xs font-semibold">{formatINR(row.amountReceived || 0)}</span>,
    },
    { header: 'Mode', accessorKey: 'paymentMode' },
    { header: 'Date', accessorKey: 'collectionDate' },
  ]

  return (
    <PanelDataTable
      title="Collections"
      description="Collections under this user scope"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search collections..."
    />
  )
}

function CentresTab({ branchId }: { branchId: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.centres.getAll({ ...params, branchId }),
    dependencies: [branchId],
    transform: (c) => ({ ...c, id: c.centreId || c.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Centre',
      cell: (row) => (
        <button type="button" className="text-left hover:underline" onClick={() => navigate(`/centres/${row.centreId}`)}>
          <div className="text-xs font-semibold">{row.name}</div>
          <div className="text-[11px] font-mono text-blue-600">{row.centreId}</div>
        </button>
      ),
    },
    { header: 'FO', accessorKey: 'fieldOfficerName' },
    { header: 'Day', accessorKey: 'collectionDay' },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Centres"
      description="Centres in this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search centres..."
    />
  )
}

function StaffTab({ branchId }: { branchId: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.users.getAll({ ...params, branchId }),
    dependencies: [branchId],
    transform: (u) => ({ ...u, id: u.employeeId || u.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Staff',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/users/${row.employeeId || row.id}`)}
        >
          <div className="text-xs font-semibold">{row.name}</div>
          <div className="text-[11px] font-mono text-blue-600">{row.employeeId}</div>
        </button>
      ),
    },
    {
      header: 'Role',
      cell: (row) => <span className="text-[10px] font-bold uppercase">{String(row.role || '').replace(/_/g, ' ')}</span>,
    },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Branch staff"
      description="Users assigned to this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search staff..."
    />
  )
}

function DepositsTab({ branchId }: { branchId: string }) {
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.bankDeposits.getAll({ ...params, branchId }),
    dependencies: [branchId],
    transform: (d) => ({ ...d, id: d.depositId || d.id }),
  })

  const columns: DataTableColumn<any>[] = [
    { header: 'Deposit ID', accessorKey: 'depositId' },
    { header: 'Bank', accessorKey: 'bankName' },
    {
      header: 'Amount',
      cell: (row) => <span className="text-xs font-semibold">{formatINR(row.depositAmount || 0)}</span>,
    },
    { header: 'Date', accessorKey: 'depositDate' },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Bank deposits"
      description="Deposits for this branch"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search deposits..."
    />
  )
}

export const UserDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    if (!id || id === 'undefined') {
      setMissing(true)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    api.users
      .getById(id)
      .then((res) => {
        if (cancelled) return
        if (!res) {
          setMissing(true)
          return
        }
        setUser({
          ...res,
          id: res.employeeId || res.id || (res._id ? String(res._id) : id),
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
  }, [id])

  const tabs = useMemo(() => {
    if (!user) return [{ id: 'overview', label: 'Overview' }]
    const base = [{ id: 'overview', label: 'Overview' }]
    if (user.role === 'FIELD_OFFICER') {
      return [
        ...base,
        { id: 'customers', label: 'Customers' },
        { id: 'loans', label: 'Loans' },
        { id: 'collections', label: 'Collections' },
      ]
    }
    if (user.role === 'BRANCH_MANAGER') {
      return [
        ...base,
        { id: 'centres', label: 'Centres' },
        { id: 'staff', label: 'Staff' },
        { id: 'customers', label: 'Customers' },
        { id: 'loans', label: 'Loans' },
      ]
    }
    if (user.role === 'ACCOUNTANT') {
      return [
        ...base,
        { id: 'collections', label: 'Collections' },
        { id: 'deposits', label: 'Deposits' },
        { id: 'loans', label: 'Loans' },
      ]
    }
    // SUPER_ADMIN
    return [
      ...base,
      { id: 'customers', label: 'Customers' },
      { id: 'loans', label: 'Loans' },
      { id: 'collections', label: 'Collections' },
    ]
  }, [user])

  useEffect(() => {
    if (!tabs.some((t) => t.id === tab)) setTab('overview')
  }, [tabs, tab])

  if (loading) {
    return (
      <div className="space-y-4 p-1">
        <ListRowsSkeleton rows={6} />
      </div>
    )
  }

  if (missing || !user) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">User Not Found</h3>
        <Button onClick={() => navigate('/users')}>Back to Users</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="h-8 px-2 text-xs -ml-2" onClick={() => navigate('/users')}>
            <ArrowLeft className="size-3.5 mr-1" />
            Users
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{user.name}</h1>
            <StatusBadge status={user.status} />
          </div>
          <p className="text-xs text-slate-500 font-mono">{user.employeeId}</p>
        </div>
        <Button variant="outline" size="sm" className="text-xs" onClick={() => navigate('/users')}>
          Back to list
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Shield className="size-3" /> Role
            </div>
            <div className="text-sm font-bold text-slate-900">{String(user.role || '').replace(/_/g, ' ')}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Building2 className="size-3" /> Branch
            </div>
            <div className="text-sm font-bold text-slate-900">{shown(user.branchName || 'Head Office')}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Phone className="size-3" /> Mobile
            </div>
            <div className="text-sm font-bold text-slate-900">{shown(user.mobile)}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Mail className="size-3" /> Email
            </div>
            <div className="text-sm font-bold text-slate-900 truncate" title={user.email}>
              {shown(user.email)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className={sectionTabListClass}>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id} className={sectionTabClass}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-3">
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Employee ID</div>
                <div className="font-semibold font-mono mt-0.5">{shown(user.employeeId)}</div>
              </div>
              <div>
                <div className="text-slate-500">Joining date</div>
                <div className="font-semibold mt-0.5">{shown(user.joiningDate)}</div>
              </div>
              <div>
                <div className="text-slate-500">Branch ID</div>
                <div className="font-semibold font-mono mt-0.5">{shown(user.branchId)}</div>
              </div>
              <div>
                <div className="text-slate-500">Status</div>
                <div className="mt-0.5">
                  <StatusBadge status={user.status} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="mt-3">
          {tab === 'customers' && <CustomersTab user={user} />}
        </TabsContent>
        <TabsContent value="loans" className="mt-3">
          {tab === 'loans' && <LoansTab user={user} />}
        </TabsContent>
        <TabsContent value="collections" className="mt-3">
          {tab === 'collections' && <CollectionsTab user={user} />}
        </TabsContent>
        <TabsContent value="centres" className="mt-3">
          {tab === 'centres' && user.branchId ? <CentresTab branchId={user.branchId} /> : null}
        </TabsContent>
        <TabsContent value="staff" className="mt-3">
          {tab === 'staff' && user.branchId ? <StaffTab branchId={user.branchId} /> : null}
        </TabsContent>
        <TabsContent value="deposits" className="mt-3">
          {tab === 'deposits' && user.branchId ? <DepositsTab branchId={user.branchId} /> : null}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default UserDetailsPage
