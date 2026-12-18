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
import { LoanApplication } from '@/types'
import { formatINR } from '@/lib/utils'
import { Banknote, Building2, CheckCircle2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

export const ReadyForDisbursementPage: React.FC = () => {
  const { branches, centres } = useStore()
  const navigate = useNavigate()

  const {
    data: readyApps,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<LoanApplication>({
    fetchFn: api.loans.getApplications,
    extraParams: { status: 'READY_FOR_DISBURSEMENT,BM_APPROVED' },
  })

  const bulkActions: BulkActionItem<LoanApplication>[] = [
    {
      id: 'bulk-accountant-verify',
      label: 'Verify Bank Details for Selected',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((app) =>
              api.loans.accountantVerify(
                app.id || (app as any)._id,
                'Bulk bank account verification completed'
              )
            )
          )
          toast.success(`Verified bank details for ${selected.length} customer(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to verify bank details')
        }
      },
    },
  ]

  const columns: DataTableColumn<LoanApplication>[] = [
    {
      header: 'App Number',
      accessorKey: 'applicationNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-indigo-700 text-xs whitespace-nowrap">
          {row.applicationNumber}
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
      header: 'Loan Product',
      accessorKey: 'loanProduct',
      cell: (row) => <span className="text-xs text-slate-700 whitespace-nowrap">{row.loanProduct}</span>,
    },
    {
      header: 'Approved Amount',
      accessorKey: 'requestedAmount',
      cell: (row) => (
        <span className="font-extrabold text-emerald-700 text-xs whitespace-nowrap">
          {formatINR(row.requestedAmount)}
        </span>
      ),
    },
    {
      header: 'Tenure & Frequency',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-medium text-slate-800">{row.tenureMonths} Months</span>
          <span className="text-slate-500 block text-[11px]">{row.frequency}</span>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (_row) => (
        <div className="flex justify-end">
          <PanelRowActions
            extraActions={[
              {
                label: 'Disburse Now',
                icon: Banknote,
                onClick: () => navigate('/finance/disbursement'),
              },
            ]}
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
        title="Ready to disburse"
        description="Approved loans waiting for payment"
        data={readyApps}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search by customer, application or centre"
        searchFields={['applicationNumber', 'customerName', 'centreName', 'loanProduct', 'branchName']}
        emptyTitle="No loans currently waiting for disbursement!"
        exportFilename="ready_disbursement_queue"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />
    </div>
  )
}
