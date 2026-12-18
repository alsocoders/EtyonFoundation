import React from 'react'
import { useStore, usePageData } from '@/services/store'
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
import { LoanMaster } from '@/types'
import { formatINR } from '@/lib/utils'
import { hierarchyFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'
import { Button } from '@/components/ui/button'
import { Eye, CreditCard, Calendar, Download, Bell } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

export const ActiveLoansPage: React.FC = () => {
  usePageData(['branches', 'centres'])
  const { branches, centres } = useStore()
  const navigate = useNavigate()

  const {
    data: loanItems,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<LoanMaster>({
    fetchFn: api.loans.getActive,
    defaultLimit: 10,
    transform: (l: any) => ({
      ...l,
      id: l.loanCode || (l._id ? String(l._id) : l.id),
    }),
  })

  const columns: DataTableColumn<LoanMaster>[] = [
    {
      header: 'Loan Code',
      accessorKey: 'loanCode',
      cell: (row) => (
        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs whitespace-nowrap">
          {row.loanCode}
        </span>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'customerName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-foreground text-xs whitespace-nowrap">{row.customerName}</div>
          <div className="text-[11px] text-muted-foreground whitespace-nowrap">{row.customerId} • {row.centreName}</div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-semibold text-foreground whitespace-nowrap">
          {row.branchName || '—'}
        </span>
      ),
    },
    {
      header: 'Loan Portfolio',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div className="font-extrabold text-foreground">{formatINR(row.loanAmount)}</div>
          <div className="text-[11px] text-muted-foreground">Total: {formatINR(row.totalPayable)}</div>
        </div>
      ),
    },
    {
      header: 'EMI & Frequency',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div className="font-bold text-emerald-600 dark:text-emerald-400">{formatINR(row.emiAmount)}</div>
          <div className="text-[11px] text-muted-foreground">{row.frequency.replace('_', ' ')}</div>
        </div>
      ),
    },
    {
      header: 'Progress',
      cell: (row) => {
        const percent = Math.round((row.paidAmount / row.totalPayable) * 100) || 0
        return (
          <div className="w-28 space-y-1 text-xs whitespace-nowrap">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-foreground">{row.paidInstallments}/{row.totalInstallments}</span>
              <span className="text-muted-foreground">{percent}%</span>
            </div>
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full" style={{ width: `${percent}%` }} />
            </div>
          </div>
        )
      },
    },
    {
      header: 'Outstanding',
      accessorKey: 'outstanding',
      cell: (row) => (
        <span className="font-bold text-amber-600 dark:text-amber-400 text-xs whitespace-nowrap">
          {formatINR(row.outstanding)}
        </span>
      ),
    },
    {
      header: 'Next Due',
      accessorKey: 'nextDueDate',
      cell: (row) => (
        <span className="text-xs font-medium text-foreground/80 whitespace-nowrap">
          {row.nextDueDate}
        </span>
      ),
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
            extraActions={[
              { label: 'Open customer', href: `/customers/profile/${row.customerId}` },
            ]}
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches, { customer: true }),
    fieldOfficerFilter(),
    {
      key: 'status',
      label: 'Loan Status',
      options: [
        { value: 'ACTIVE', label: 'Active Standard' },
        { value: 'OVERDUE', label: 'Overdue / NPA' },
      ],
    },
    {
      key: 'frequency',
      label: 'Repayment Frequency',
      options: [
        { value: 'WEEKLY', label: 'Weekly' },
        { value: 'HALF_MONTHLY', label: 'Half-Monthly' },
        { value: 'MONTHLY', label: 'Monthly' },
      ],
    },
  ]

  const bulkActions: BulkActionItem<LoanMaster>[] = [
    {
      id: 'bulk-send-reminders',
      label: 'Send Repayment Reminder',
      icon: Bell,
      onSelect: (selected) => {
        toast.success(`Queued repayment notifications for ${selected.length} customer(s)`)
      },
    },
    {
      id: 'bulk-export-loans',
      label: 'Export Selected Loans',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} loan portfolio record(s)`)
      },
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Active loans"
        description="Running loans"
        data={loanItems}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        columns={columns}
        searchPlaceholder="Search by loan, customer or centre"
        searchFields={['loanCode', 'customerName', 'customerId', 'centreName', 'branchName']}
        filters={filters}
        bulkActions={bulkActions}
        exportFilename="active_loans_portfolio"
      />
    </div>
  )
}

export default ActiveLoansPage
