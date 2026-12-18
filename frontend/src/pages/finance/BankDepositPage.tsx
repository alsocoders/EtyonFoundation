import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { BankDeposit } from '@/types'
import { formatINR } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Landmark, Plus, FileText, CheckCircle2, Download } from 'lucide-react'
import { toast } from 'sonner'

export const BankDepositPage: React.FC = () => {
  const { branches, checkDuplicateUTR } = useStore()
  const [modalOpen, setModalOpen] = useState(false)

  const {
    data: bankDeposits,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<BankDeposit>({
    fetchFn: api.bankDeposits.getAll,
  })

  const bulkActions: BulkActionItem<BankDeposit>[] = [
    {
      id: 'bulk-export-deposits',
      label: 'Export Selected Deposits',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} bank deposit record(s)`)
      },
    },
  ]

  const [formData, setFormData] = useState({
    depositAmount: 25000,
    bankName: 'HDFC Bank - Boring Road Branch',
    depositDate: '03/10/2026',
    slipNumber: '',
    utrReferenceNumber: '',
    relatedCashCollection: 'Daily centre collections accumulated at branch vault',
    remarks: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.depositAmount <= 0) {
      toast.error('Deposit amount must be greater than zero')
      return
    }
    if (!formData.slipNumber.trim()) {
      toast.error('Bank deposit counterfoil slip number is required')
      return
    }
    if (formData.utrReferenceNumber && checkDuplicateUTR(formData.utrReferenceNumber)) {
      toast.error('Duplicate UTR reference detected. Please verify deposit slip.')
      return
    }

    try {
      const newDep = await api.bankDeposits.create({
        depositAmount: Number(formData.depositAmount),
        bankName: formData.bankName,
        depositDate: formData.depositDate,
        slipNumber: formData.slipNumber,
        utrReferenceNumber: formData.utrReferenceNumber,
        relatedCashCollection: formData.relatedCashCollection,
        remarks: formData.remarks,
      })

      toast.success(`Bank deposit record created! Deposit ID: ${newDep.depositId}`)
      setModalOpen(false)
      setFormData({
        depositAmount: 25000,
        bankName: 'HDFC Bank - Boring Road Branch',
        depositDate: '03/10/2026',
        slipNumber: '',
        utrReferenceNumber: '',
        relatedCashCollection: 'Daily centre collections accumulated at branch vault',
        remarks: '',
      })
      refetch()
    } catch (err: any) {
      toast.error(err.message || 'Deposit recording failed')
    }
  }

  const columns: DataTableColumn<BankDeposit>[] = [
    {
      header: 'Deposit ID',
      accessorKey: 'depositId',
      cell: (row) => (
        <span className="font-mono font-bold text-blue-600 text-xs whitespace-nowrap">
          {row.depositId}
        </span>
      ),
    },
    {
      header: 'Bank & Branch',
      accessorKey: 'bankName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.bankName}</div>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">{row.branchName}</div>
        </div>
      ),
    },
    {
      header: 'Deposit Amount',
      accessorKey: 'depositAmount',
      cell: (row) => (
        <span className="font-extrabold text-emerald-600 text-xs whitespace-nowrap">
          {formatINR(row.depositAmount)}
        </span>
      ),
    },
    {
      header: 'Slip & UTR Reference',
      cell: (row) => (
        <div className="text-xs font-mono whitespace-nowrap">
          <div className="font-semibold text-slate-800">Slip: {row.slipNumber}</div>
          {row.utrReferenceNumber && (
            <div className="text-[11px] text-slate-400">UTR: {row.utrReferenceNumber}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Deposit Date',
      accessorKey: 'depositDate',
      cell: (row) => <span className="text-xs text-slate-700 whitespace-nowrap">{row.depositDate}</span>,
    },
    {
      header: 'Deposited By',
      accessorKey: 'accountantName',
      cell: (row) => <span className="text-xs text-slate-600 whitespace-nowrap">{row.accountantName}</span>,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchName',
      label: 'Branch',
      options: branches.map((b) => ({ value: b.name, label: b.name })),
    },
    {
      key: 'status',
      label: 'Deposit Status',
      options: [
        { value: 'DEPOSITED', label: 'Deposited & Stamped' },
        { value: 'RECONCILED', label: 'Bank Statement Matched' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Bank deposit"
        description="Cash deposited in the bank"
        data={bankDeposits}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search deposits by bank, slip number, UTR, or depositor..."
        searchFields={['depositId', 'bankName', 'branchName', 'slipNumber', 'utrReferenceNumber', 'accountantName']}
        onAdd={() => setModalOpen(true)}
        addLabel="Record Bank Deposit"
        exportFilename="bank_deposit_slips"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      {/* Add Bank Deposit Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md overflow-y-auto bg-white p-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Record Bank Deposit Slip
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-1 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dep-amt" className="text-xs font-semibold">Deposit Amount (₹) *</Label>
                <Input
                  id="dep-amt"
                  type="number"
                  value={formData.depositAmount}
                  onChange={(e) => setFormData((p) => ({ ...p, depositAmount: Number(e.target.value) }))}
                  min={100}
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dep-bank" className="text-xs font-semibold">Company Bank Account *</Label>
                <Input
                  id="dep-bank"
                  value={formData.bankName}
                  onChange={(e) => setFormData((p) => ({ ...p, bankName: e.target.value }))}
                  placeholder="Bank Name & Branch"
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="slip-num" className="text-xs font-semibold">Deposit Slip / Challan # *</Label>
                <Input
                  id="slip-num"
                  value={formData.slipNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, slipNumber: e.target.value }))}
                  placeholder="e.g. SLIP-89410"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dep-date" className="text-xs font-semibold">Deposit Date *</Label>
                <Input
                  id="dep-date"
                  value={formData.depositDate}
                  onChange={(e) => setFormData((p) => ({ ...p, depositDate: e.target.value }))}
                  className="h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dep-utr" className="text-xs font-semibold">Bank Reference / UTR Number</Label>
                <Input
                  id="dep-utr"
                  value={formData.utrReferenceNumber}
                  onChange={(e) => setFormData((p) => ({ ...p, utrReferenceNumber: e.target.value }))}
                  placeholder="Optional teller acknowledgement UTR"
                  className="font-mono text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rel-cash" className="text-xs font-semibold">Source of Cash</Label>
                <Input
                  id="rel-cash"
                  value={formData.relatedCashCollection}
                  onChange={(e) => setFormData((p) => ({ ...p, relatedCashCollection: e.target.value }))}
                  placeholder="Centre collection date source"
                  className="text-xs h-9"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                Save Deposit Record
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
