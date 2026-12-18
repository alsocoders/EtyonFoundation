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
import { Building2, CheckCircle2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { hierarchyFilters, locationFilters } from '@/lib/hierarchyFilters'

export const KYCPending: React.FC = () => {
  const { branches, currentRole } = useStore()

  const {
    data: pendingCustomers,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<Customer>({
    fetchFn: api.customers.getAll,
    extraParams: { kycStatus: 'PENDING' },
  })

  const handleApprove = async (c: Customer) => {
    try {
      await api.customers.updateKYC(c.id || (c as any)._id, 'VERIFIED', 'Verified by Branch Management')
      toast.success(`KYC for ${c.fullName} approved successfully`)
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve KYC')
    }
  }

  const handleReject = async (c: Customer) => {
    try {
      await api.customers.updateKYC(c.id || (c as any)._id, 'REJECTED', 'Documents unclear or address mismatch')
      toast.error(`KYC for ${c.fullName} marked as rejected`)
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject KYC')
    }
  }

  const bulkActions: BulkActionItem<Customer>[] = [
    {
      id: 'bulk-approve-kyc',
      label: 'Approve Selected KYC',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((c) =>
              api.customers.updateKYC(c.id || (c as any)._id, 'VERIFIED', 'Bulk verified by Management')
            )
          )
          toast.success(`Successfully approved KYC for ${selected.length} customer(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk approve KYC')
        }
      },
    },
    {
      id: 'bulk-reject-kyc',
      label: 'Reject Selected KYC',
      icon: XCircle,
      destructive: true,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((c) =>
              api.customers.updateKYC(c.id || (c as any)._id, 'REJECTED', 'Bulk rejected - documentation incomplete')
            )
          )
          toast.error(`Marked KYC as rejected for ${selected.length} customer(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk reject KYC')
        }
      },
    },
  ]

  const columns: DataTableColumn<Customer>[] = [
    {
      header: 'Customer ID',
      accessorKey: 'customerId',
      cell: (row) => (
        <span className="font-mono font-bold text-blue-700 text-xs whitespace-nowrap">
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
        <span className="text-xs font-medium text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || 'Patna Main Branch'}
        </span>
      ),
    },
    {
      header: 'Aadhaar / PAN',
      cell: (row) => (
        <div className="font-mono text-xs whitespace-nowrap">
          <div>Aadhaar: {row.aadhaarNumber}</div>
          <div className="text-slate-400">PAN: {row.panNumber || 'NA'}</div>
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
      header: 'Attached Docs',
      cell: (row) => (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
          {row.documents?.length || 0} Files
        </span>
      ),
    },
    {
      header: 'KYC Status',
      cell: (row) => <StatusBadge status={row.kycStatus} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            detailHref={`/customers/profile/${row.customerId || row.id || (row as any)._id}`}
            extraActions={[
              ...(currentRole !== 'FIELD_OFFICER'
                ? [
                    {
                      label: 'Approve KYC',
                      onClick: () => handleApprove(row),
                    },
                    {
                      label: 'Reject KYC',
                      destructive: true,
                      onClick: () => handleReject(row),
                    },
                  ]
                : []),
            ]}
          />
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
        title="KYC pending"
        description="Customers waiting for KYC"
        data={pendingCustomers}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search pending KYC customers by name, phone, Aadhaar..."
        searchFields={['fullName', 'customerId', 'mobileNumber', 'aadhaarNumber', 'centreName', 'branchName']}
        emptyTitle="No pending KYC verifications in queue!"
        exportFilename="pending_kyc_verifications"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={currentRole !== 'FIELD_OFFICER' ? bulkActions : []}
      />
    </div>
  )
}
