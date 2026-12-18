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
import { Customer } from '@/types'
import { Building2, Download } from 'lucide-react'
import { toast } from 'sonner'
import { hierarchyFilters, locationFilters } from '@/lib/hierarchyFilters'

export const KYCVerified: React.FC = () => {
  const { branches } = useStore()

  const {
    data: verifiedCustomers,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<Customer>({
    fetchFn: api.customers.getAll,
    extraParams: { kycStatus: 'VERIFIED' },
  })

  const bulkActions: BulkActionItem<Customer>[] = [
    {
      id: 'bulk-export',
      label: 'Export Selected Profiles',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} verified borrower records`)
      },
    },
  ]

  const columns: DataTableColumn<Customer>[] = [
    {
      header: 'Customer ID',
      accessorKey: 'customerId',
      cell: (row) => (
        <span className="font-mono font-bold text-indigo-700 text-xs whitespace-nowrap">
          {row.customerId}
        </span>
      ),
    },
    {
      header: 'Customer Name',
      accessorKey: 'fullName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.fullName}</div>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">Mobile: {row.mobileNumber}</div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || 'Patna Main Branch'}
        </span>
      ),
    },
    {
      header: 'Aadhaar / PAN',
      cell: (row) => (
        <div className="font-mono text-xs whitespace-nowrap">
          <div>{row.aadhaarNumber}</div>
          <div className="text-slate-400">{row.panNumber || 'NA'}</div>
        </div>
      ),
    },
    {
      header: 'Centre & Group',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div className="font-semibold text-slate-800">{row.centreName}</div>
          <div className="text-slate-500">{row.groupName}</div>
        </div>
      ),
    },
    {
      header: 'Verification Status',
      cell: (row) => <StatusBadge status={row.kycStatus} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions detailHref={`/customers/profile/${row.customerId || row.id || (row as any)._id}`} />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches),
    ...locationFilters(),
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="KYC done"
        description="Customers who can take a loan"
        data={verifiedCustomers}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search verified customers by name, phone, Aadhaar..."
        searchFields={['fullName', 'customerId', 'mobileNumber', 'aadhaarNumber', 'centreName', 'branchName']}
        exportFilename="kyc_verified_borrowers"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />
    </div>
  )
}
