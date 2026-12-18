import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  BulkActionItem,
  PanelRowActions,
  useServerTable,
  CollectEmiModal,
  type CollectEmiTarget,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatINR, formatDate } from '@/lib/utils'
import { HandCoins, CalendarCheck, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { hierarchyFilters, locationFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'

export const TodaysDuePage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const statusQuery = searchParams.get('status') || ''
  const { branches, collectEMI, checkDuplicateUTR } = useStore()
  const [totalDueSum, setTotalDueSum] = useState(0)

  const {
    data: dueItems,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<any>({
    fetchFn: async (params) => {
      const res = await api.collections.getTodaysDue(params)
      setTotalDueSum(Number(res?.summary?.totalDue) || 0)
      return res
    },
    initialFilters: statusQuery ? { status: statusQuery } : {},
    dependencies: [statusQuery],
  })

  const [collectTarget, setCollectTarget] = useState<CollectEmiTarget | null>(null)
  const [collectModalOpen, setCollectModalOpen] = useState(false)

  const openCollectModal = (item: any) => {
    setCollectTarget({
      loanCode: item.loanCode || item.loan?.loanCode,
      customerName: item.customerName || item.loan?.customerName || '',
      customerId: item.customerId,
      centreName: item.centreName,
      groupName: item.groupName,
      installmentNumber: item.installment?.installmentNumber,
      dueAmount: item.installment?.totalDue || item.amountDue || 0,
      pendingAmount: item.installment?.pendingAmount || item.amountDue || 0,
    })
    setCollectModalOpen(true)
  }

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Loan ID',
      accessorKey: 'loanCode',
      cell: (row) => (
        <Link to={`/loans/details/${row.loanCode}`} className="font-mono font-bold text-indigo-700 text-xs whitespace-nowrap hover:underline">
          {row.loanCode}
        </Link>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customerName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <Link to={`/customers/profile/${row.customerId}`} className="font-bold text-slate-900 text-xs whitespace-nowrap hover:underline">
            {row.customerName}
          </Link>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">
            {row.centreName} • {row.groupName}
          </div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || '—'}
        </span>
      ),
    },
    {
      header: 'Installment',
      cell: (row) => (
        <span className="font-semibold text-xs text-slate-800 whitespace-nowrap">
          #{row.installment?.installmentNumber} of {row.loan?.schedule?.length || row.totalInstallments || '—'}
        </span>
      ),
    },
    {
      header: 'Due Date',
      accessorKey: 'dueDate',
      cell: (row) => (
        <span className="text-xs text-slate-600 font-medium whitespace-nowrap">{formatDate(row.dueDate)}</span>
      ),
    },
    {
      header: 'Pending Due',
      accessorKey: 'amountDue',
      cell: (row) => <span className="font-bold text-slate-900 text-xs whitespace-nowrap">{formatINR(row.amountDue)}</span>,
    },
    {
      header: 'Due Status',
      accessorKey: 'status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            extraActions={[
              {
                label: 'Collect EMI',
                icon: HandCoins,
                onClick: () => openCollectModal(row),
              },
              {
                label: 'View Schedule',
                onClick: () => navigate(`/loans/details/${row.loanCode}`),
              },
              {
                label: 'Customer Profile',
                onClick: () => navigate(`/customers/profile/${row.customerId}`),
              },
            ]}
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches, { customer: true }),
    ...locationFilters(),
    fieldOfficerFilter(),
    {
      key: 'status',
      label: 'Due Status',
      defaultValue: statusQuery || undefined,
      options: [
        { value: 'DUE', label: 'Due Today' },
        { value: 'OVERDUE', label: 'Overdue / Defaulted' },
        { value: 'PARTIAL', label: 'Partially Paid' },
      ],
    },
  ]

  const bulkActions: BulkActionItem<any>[] = [
    {
      id: 'bulk-send-reminder',
      label: 'Send SMS Payment Reminders',
      onSelect: (rows) => {
        toast.success(`Payment reminders queued for ${rows.length} customers!`)
      },
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Today's due"
        description="EMIs due today"
        data={dueItems}
        columns={columns}
        searchPlaceholder="Search customer name, loan code, centre, group..."
        searchFields={['customerName', 'loanCode', 'centreName', 'groupName', 'branchName', 'fieldOfficerName']}
        filters={filters}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        toolbarExtra={
          <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200/80 px-2.5 py-1 text-xs">
            <CalendarCheck className="size-3.5 text-amber-700" />
            <div>
              <span className="text-amber-800 font-medium">Pending Due: </span>
              <span className="font-extrabold text-amber-950">{formatINR(totalDueSum)}</span>
            </div>
          </div>
        }
        bulkActions={bulkActions}
        exportFilename="etyon_todays_due_collections"
      />

      <CollectEmiModal
        open={collectModalOpen}
        onOpenChange={setCollectModalOpen}
        target={collectTarget}
        collectEMI={collectEMI}
        checkDuplicateUTR={checkDuplicateUTR}
        onCollected={refetch}
      />
    </div>
  )
}

export default TodaysDuePage
