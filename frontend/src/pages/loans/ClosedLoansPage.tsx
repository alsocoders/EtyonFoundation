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

export const ClosedLoansPage: React.FC = () => {
  const { branches, centres } = useStore()

  const {
    data: closedLoans,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<LoanMaster>({
    fetchFn: api.loans.getActive,
    extraParams: { status: 'CLOSED' },
  })

  const bulkActions: BulkActionItem<LoanMaster>[] = [
    {
      id: 'bulk-export-closed',
      label: 'Export Selected Closed Loans',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} settled loan record(s)`)
      },
    },
  ]

  const columns: DataTableColumn<LoanMaster>[] = [
    {
      header: 'Loan Code',
      accessorKey: 'loanCode',
      cell: (row) => (
        <span className="font-mono font-bold text-slate-800 text-xs whitespace-nowrap">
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
          <div className="text-[11px] text-slate-500 whitespace-nowrap">{row.centreName}</div>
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
      header: 'Original Amount',
      accessorKey: 'loanAmount',
      cell: (row) => (
        <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
          {formatINR(row.loanAmount)}
        </span>
      ),
    },
    {
      header: 'Total Repaid',
      accessorKey: 'paidAmount',
      cell: (row) => (
        <span className="font-extrabold text-emerald-700 text-xs whitespace-nowrap">
          {formatINR(row.paidAmount)}
        </span>
      ),
    },
    {
      header: 'Closure Status',
      cell: (row) => <StatusBadge status="CLOSED" />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions detailHref={`/loans/details/${row.loanCode}`} />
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
        title="Closed loans"
        description="Loans that are fully paid"
        data={closedLoans}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search by customer, loan or centre"
        searchFields={['loanCode', 'customerName', 'centreName', 'branchName']}
        emptyTitle="No closed loans recorded yet in the current cycle."
        exportFilename="closed_loans_register"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />
    </div>
  )
}
