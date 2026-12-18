import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelFormDialog,
  ApnaSelect,
  ConfirmFinancialActionModal,
  PanelRowActions,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Disbursement, LoanApplication } from '@/types'
import { formatINR, formatDate } from '@/lib/utils'
import { Tabs, TabsContent, TabsList, TabsTrigger, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Banknote, CheckCircle2, ShieldCheck, ArrowRight, Download } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'

export const LoanDisbursementPage: React.FC = () => {
  const {
    branches,
    checkDuplicateUTR,
    currentRole,
  } = useStore()

  const navigate = useNavigate()

  // Server tables
  const {
    data: readyApps,
    pagination: readyPagination,
    loading: readyLoading,
    handleQueryChange: handleReadyQueryChange,
    refetch: refetchReady,
  } = useServerTable<LoanApplication>({
    fetchFn: api.loans.getApplications,
    extraParams: { status: 'BM_APPROVED,READY_FOR_DISBURSEMENT' },
  })

  const {
    data: disbursements,
    pagination: disbPagination,
    loading: disbLoading,
    handleQueryChange: handleDisbQueryChange,
    refetch: refetchDisb,
  } = useServerTable<Disbursement>({
    fetchFn: api.loans.getDisbursements,
  })

  // Disburse modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedApp, setSelectedApp] = useState<LoanApplication | null>(null)
  const [paymentMode, setPaymentMode] = useState<'NEFT' | 'RTGS' | 'IMPS' | 'CHEQUE' | 'CASH'>('NEFT')
  const [utrNumber, setUtrNumber] = useState<string>('')
  const [remarks, setRemarks] = useState<string>('')
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)

  const queueBulkActions: BulkActionItem<LoanApplication>[] = [
    {
      id: 'bulk-verify-payout',
      label: 'Verify Bank Details for Selected',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((app) =>
              api.loans.accountantVerify(
                app.id || (app as any)._id,
                'Bulk bank account verification completed by Accountant'
              )
            )
          )
          toast.success(`Verified bank details for ${selected.length} customer(s)`)
          refetchReady()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to verify bank details')
        }
      },
    },
  ]

  const historyBulkActions: BulkActionItem<Disbursement>[] = [
    {
      id: 'bulk-export-disbursements',
      label: 'Export Selected Disbursements',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} disbursement records`)
      },
    },
  ]

  const openDisburseModal = (app: LoanApplication) => {
    setSelectedApp(app)
    setUtrNumber('')
    setRemarks('')
    setPaymentMode('NEFT')
    setModalOpen(true)
  }

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApp) return

    if ((paymentMode === 'NEFT' || paymentMode === 'RTGS' || paymentMode === 'IMPS') && !utrNumber.trim()) {
      toast.error('Bank UTR Number is required for electronic disbursements')
      return
    }

    if (utrNumber.trim() && checkDuplicateUTR(utrNumber.trim())) {
      toast.error('Duplicate UTR number detected! This reference already exists in the system.')
      return
    }

    setConfirmModalOpen(true)
  }

  const handleFinalDisburse = async () => {
    if (!selectedApp) return
    try {
      const result = await api.loans.disburse({
        appId: selectedApp.applicationNumber || selectedApp.id || (selectedApp as any)._id,
        paymentMode,
        utrNumber: utrNumber.trim() || `CASH-DISB-${Date.now()}`,
        remarks,
      })

      const loanCode = result.loan?.loanCode || result.disbursement?.loanCode || 'ACTIVE'
      toast.success(
        `Loan disbursed successfully! Loan Code ${loanCode} created with EMI schedule.`
      )
      setConfirmModalOpen(false)
      setModalOpen(false)
      setSelectedApp(null)
      refetchReady()
      refetchDisb()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to disburse loan')
    }
  }

  const disbursementColumns: DataTableColumn<Disbursement>[] = [
    {
      header: 'Disbursement ID',
      accessorKey: 'disbursementId',
      cell: (row) => (
        <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs whitespace-nowrap">
          {row.disbursementId}
        </span>
      ),
    },
    {
      header: 'Loan Code',
      accessorKey: 'loanCode',
      cell: (row) => (
        <span className="font-mono font-semibold text-foreground text-xs whitespace-nowrap">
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
          <div className="text-[11px] text-muted-foreground whitespace-nowrap">{row.branchName}</div>
        </div>
      ),
    },
    {
      header: 'Disbursed Amount',
      accessorKey: 'loanAmount',
      cell: (row) => (
        <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-xs whitespace-nowrap">
          {formatINR(row.loanAmount)}
        </span>
      ),
    },
    {
      header: 'Payment Mode & UTR',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <span className="font-semibold text-foreground">{row.paymentMode}</span>
          <span className="font-mono text-[10px] text-muted-foreground block truncate max-w-35">
            {row.utrNumber}
          </span>
        </div>
      ),
    },
    {
      header: 'Date & Time',
      cell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {row.date} {row.time}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ]

  const paymentModeOptions = [
    { value: 'NEFT', label: 'NEFT Bank Transfer' },
    { value: 'RTGS', label: 'RTGS High-Value Transfer' },
    { value: 'IMPS', label: 'IMPS Immediate Payment' },
    { value: 'CHEQUE', label: 'Bank Account Payee Cheque' },
    { value: 'CASH', label: 'Branch Vault Cash Payout' },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchName',
      label: 'Branch',
      options: branches.map((b) => ({ value: b.name, label: b.name })),
    },
    {
      key: 'paymentMode',
      label: 'Payout Channel',
      options: paymentModeOptions,
    },
  ]

  const readyColumns: DataTableColumn<LoanApplication>[] = [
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
          <div className="font-bold text-foreground text-xs whitespace-nowrap">{row.customerName}</div>
          <div className="text-[11px] text-muted-foreground whitespace-nowrap">{row.centreName}</div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => <span className="text-xs text-foreground font-medium whitespace-nowrap">{row.branchName || 'Main'}</span>,
    },
    {
      header: 'Loan Product',
      accessorKey: 'loanProduct',
      cell: (row) => <span className="text-xs text-muted-foreground whitespace-nowrap">{row.loanProduct}</span>,
    },
    {
      header: 'Approved Amount',
      accessorKey: 'requestedAmount',
      cell: (row) => (
        <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-xs whitespace-nowrap">
          {formatINR(row.requestedAmount)}
        </span>
      ),
    },
    {
      header: 'Tenure & Frequency',
      cell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {row.tenureMonths} Mo ({row.frequency})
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
            extraActions={[
              {
                label: 'Execute Payout',
                onClick: () => openDisburseModal(row),
              },
              {
                label: 'Open customer',
                onClick: () => navigate(`/customers/profile/${row.customerId}`),
              },
            ]}
          />
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <Tabs defaultValue="queue" className="space-y-3">
        <div className="rounded-xl border border-slate-200 bg-white">
          <TabsList className={sectionTabListClass}>
            <TabsTrigger className={sectionTabClass} value="queue">
              Payout queue ({readyPagination.total || readyApps.length})
            </TabsTrigger>
            <TabsTrigger className={sectionTabClass} value="history">
              Disbursement history ({disbPagination.total || disbursements.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="queue">
          <PanelDataTable
            title="Ready to disburse"
            description="Approved, not paid yet"
            data={readyApps}
            columns={readyColumns}
            filters={filters}
            searchPlaceholder="Search by customer, application or centre"
            searchFields={['applicationNumber', 'customerName', 'centreName', 'loanProduct', 'branchName']}
            emptyTitle="No pending approvals waiting for payout."
            exportFilename="ready_disbursement_queue"
            serverPagination={readyPagination}
            onQueryChange={handleReadyQueryChange}
            isLoading={readyLoading}
            bulkActions={queueBulkActions}
          />
        </TabsContent>

        <TabsContent value="history">
          <PanelDataTable
            title="Disbursements"
            description="Past payments"
            data={disbursements}
            columns={disbursementColumns}
            filters={filters}
            searchPlaceholder="Search by customer, UTR or loan"
            searchFields={['customerName', 'loanCode', 'disbursementId', 'utrNumber', 'paymentMode', 'branchName']}
            exportFilename="disbursement_master_ledger"
            serverPagination={disbPagination}
            onQueryChange={handleDisbQueryChange}
            isLoading={disbLoading}
            bulkActions={historyBulkActions}
          />
        </TabsContent>
      </Tabs>

      {/* Disburse Input Dialog using PanelFormDialog */}
      <PanelFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Disburse"
        description="Check the bank account and save the reference"
        onSubmit={handleProceedToConfirm}
        submitLabel="Proceed to Confirm"
        cancelLabel="Cancel"
        size="md"
      >
        {selectedApp && (
          <div className="space-y-3.5">
            <div className="p-3 bg-muted/40 rounded-xl border border-border/80 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Beneficiary:</span>
                <span className="font-bold text-foreground">{selectedApp.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Application Number:</span>
                <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{selectedApp.applicationNumber}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/60">
                <span className="font-semibold text-foreground">Amount to Disburse:</span>
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">{formatINR(selectedApp.requestedAmount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Payout Payment Mode *</Label>
                <ApnaSelect
                  value={paymentMode}
                  onChange={(val: any) => setPaymentMode(val)}
                  options={paymentModeOptions}
                  triggerClassName="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="disb-utr" className="text-xs font-semibold">
                  Bank UTR / Ref Number *
                </Label>
                <Input
                  id="disb-utr"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g. SBIN260168492015"
                  className="font-mono text-xs h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="disb-remarks" className="text-xs font-semibold">
                Accountant Notes
              </Label>
              <Input
                id="disb-remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Beneficiary bank credentials verified"
                className="text-xs h-9"
              />
            </div>
          </div>
        )}
      </PanelFormDialog>

      {/* Confirmation Modal */}
      {selectedApp && (
        <ConfirmFinancialActionModal
          open={confirmModalOpen}
          onOpenChange={setConfirmModalOpen}
          title="Confirm disbursement"
          actionLabel="Execute Disbursement"
          amount={selectedApp.requestedAmount}
          customerName={selectedApp.customerName}
          loanCode={selectedApp.applicationNumber}
          paymentMode={paymentMode}
          utrNumber={utrNumber}
          onConfirm={handleFinalDisburse}
        />
      )}
    </div>
  )
}

export default LoanDisbursementPage
