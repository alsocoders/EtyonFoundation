import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelFormDialog,
  PanelRowActions,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { hierarchyFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'
import { LoanApplication } from '@/types'
import { formatINR } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ShieldCheck, CheckCircle2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

export const PendingApprovalPage: React.FC = () => {
  const { branches, centres } = useStore()
  const navigate = useNavigate()

  const {
    data: pendingApps,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<LoanApplication>({
    fetchFn: api.loans.getApplications,
    extraParams: { status: 'APPLIED,FO_VERIFIED' },
  })

  const [selectedApp, setSelectedApp] = useState<LoanApplication | null>(null)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  const handleApprove = async (app: LoanApplication) => {
    try {
      await api.loans.bmApprove(app.id || (app as any)._id, 'Approved after satisfactory credit and field review')
      toast.success(`Application ${app.applicationNumber} approved successfully!`)
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve loan')
    }
  }

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApp || !rejectReason.trim()) {
      toast.error('Rejection reason is required')
      return
    }

    try {
      await api.loans.bmReject(selectedApp.id || (selectedApp as any)._id, rejectReason)
      toast.error(`Application ${selectedApp.applicationNumber} rejected`)
      setRejectModalOpen(false)
      setSelectedApp(null)
      setRejectReason('')
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject loan')
    }
  }

  const bulkActions: BulkActionItem<LoanApplication>[] = [
    {
      id: 'bulk-approve-loan',
      label: 'Approve Selected Applications',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((app) =>
              api.loans.bmApprove(
                app.id || (app as any)._id,
                'Bulk approved by Branch Manager upon credit verification'
              )
            )
          )
          toast.success(`Successfully approved ${selected.length} loan application(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk approve applications')
        }
      },
    },
    {
      id: 'bulk-reject-loan',
      label: 'Reject Selected Applications',
      icon: XCircle,
      destructive: true,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((app) =>
              api.loans.bmReject(
                app.id || (app as any)._id,
                'Bulk credit rejection - criteria not met'
              )
            )
          )
          toast.error(`Rejected ${selected.length} loan application(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk reject applications')
        }
      },
    },
  ]

  const columns: DataTableColumn<LoanApplication>[] = [
    {
      header: 'Application No.',
      accessorKey: 'applicationNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs whitespace-nowrap">
          {row.applicationNumber}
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
      header: 'Product',
      accessorKey: 'loanProduct',
      cell: (row) => <span className="text-xs font-medium text-foreground whitespace-nowrap">{row.loanProduct}</span>,
    },
    {
      header: 'Amount',
      accessorKey: 'requestedAmount',
      cell: (row) => (
        <span className="font-extrabold text-blue-600 dark:text-blue-400 text-xs whitespace-nowrap">
          {formatINR(row.requestedAmount)}
        </span>
      ),
    },
    {
      header: 'Tenure & Rate',
      cell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {row.tenureMonths} Mo @ {row.interestRate}% ({row.frequency})
        </span>
      ),
    },
    {
      header: 'Purpose',
      accessorKey: 'purpose',
      cell: (row) => <span className="text-xs text-muted-foreground whitespace-nowrap">{row.purpose}</span>,
    },
    {
      header: 'Field Verification',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <StatusBadge status={row.status} />
          {row.foVerifiedDate && (
            <div className="text-[10px] text-muted-foreground mt-0.5 whitespace-nowrap">FO Verified: {row.foVerifiedDate}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            extraActions={[
              {
                label: 'Open customer',
                href: `/customers/profile/${row.customerId}`,
              },
              {
                label: 'Approve Loan',
                icon: CheckCircle2,
                onClick: () => handleApprove(row),
              },
              {
                label: 'Reject Loan',
                icon: XCircle,
                destructive: true,
                onClick: () => {
                  setSelectedApp(row)
                  setRejectModalOpen(true)
                },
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
    {
      key: 'status',
      label: 'Stage',
      options: [
        { value: 'APPLIED', label: 'Fresh Applications' },
        { value: 'FO_VERIFIED', label: 'Field Verified by FO' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Approvals"
        description="Approve or reject"
        data={pendingApps}
        columns={columns}
        searchPlaceholder="Search pending loans by customer, app number, centre..."
        searchFields={['applicationNumber', 'customerName', 'customerId', 'centreName', 'loanProduct', 'branchName']}
        filters={filters}
        exportFilename="pending_loan_approvals"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      {/* Reject Modal using PanelFormDialog */}
      <PanelFormDialog
        open={rejectModalOpen}
        onOpenChange={setRejectModalOpen}
        title="Reject Loan Application"
        description={`Provide mandatory credit policy rejection reason for ${selectedApp?.customerName}`}
        onSubmit={handleRejectSubmit}
        submitLabel="Confirm Rejection"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3">
          <div className="p-3 bg-muted/40 rounded-xl border border-border/80 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer:</span>
              <span className="font-bold text-foreground">{selectedApp?.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount:</span>
              <span className="font-extrabold text-blue-600 dark:text-blue-400">
                {selectedApp ? formatINR(selectedApp.requestedAmount) : '-'}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reject-reason" className="text-xs font-semibold">
              Rejection Reason *
            </Label>
            <Input
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Ineligible income profile, duplicate group membership"
              className="h-9 text-xs"
              required
            />
          </div>
        </div>
      </PanelFormDialog>
    </div>
  )
}

export default PendingApprovalPage
