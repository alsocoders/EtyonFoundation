import React from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelRowActions,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { hierarchyFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'
import { LoanMaster } from '@/types'
import { formatINR } from '@/lib/utils'
import { Building2, Download } from 'lucide-react'
import { toast } from 'sonner'

export const OverdueLoansPage: React.FC = () => {
  const { branches, centres } = useStore()

  const {
    data: overdueLoans,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<LoanMaster>({
    fetchFn: api.loans.getActive,
    extraParams: { status: 'OVERDUE' },
  })

  const bulkActions: BulkActionItem<LoanMaster>[] = [
    {
      id: 'bulk-export-overdue',
      label: 'Export Selected Overdue Accounts',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} overdue loan account(s) for recovery action`)
      },
    },
  ]

  const columns: DataTableColumn<LoanMaster>[] = [
    {
      header: 'Loan Code',
      accessorKey: 'loanCode',
      cell: (row) => (
        <span className="font-mono font-bold text-rose-700 text-xs whitespace-nowrap">
          {row.loanCode}
        </span>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customerName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.customerName}</div>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">{row.centreName} ({row.groupName})</div>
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
      header: 'Overdue Installment',
      accessorKey: 'emiAmount',
      cell: (row) => (
        <span className="font-extrabold text-rose-700 text-xs whitespace-nowrap">
          {formatINR(row.emiAmount)}
        </span>
      ),
    },
    {
      header: 'Total Outstanding',
      accessorKey: 'outstanding',
      cell: (row) => (
        <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
          {formatINR(row.outstanding)}
        </span>
      ),
    },
    {
      header: 'Due Date',
      accessorKey: 'nextDueDate',
      cell: (row) => (
        <span className="text-xs font-semibold text-rose-600 whitespace-nowrap">
          {row.nextDueDate}
        </span>
      ),
    },
    {
      header: 'Field Officer',
      accessorKey: 'fieldOfficerName',
      cell: (row) => <span className="text-xs text-slate-700 whitespace-nowrap">{row.fieldOfficerName}</span>,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            detailHref={`/loans/details/${row.loanCode}`}
            extraActions={[{ label: 'Open customer', href: `/customers/profile/${row.customerId}` }]}
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches, { customer: true }),
    fieldOfficerFilter(),
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Overdue"
        description="Installments that are late"
        data={overdueLoans}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search by customer, loan or centre"
        searchFields={['loanCode', 'customerName', 'centreName', 'groupName', 'fieldOfficerName', 'branchName']}
        emptyTitle="No overdue loans"
        exportFilename="overdue_loans_par"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />
    </div>
  )
}
