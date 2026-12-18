import React, { useState } from 'react'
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
import { ReconciliationItem } from '@/types'
import { formatINR } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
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
import { ShieldCheck, AlertCircle, ArrowRight, CheckCircle2, FileSearch, Download } from 'lucide-react'
import { toast } from 'sonner'

export const ReconciliationPage: React.FC = () => {
  const { branches } = useStore()

  const {
    data: reconciliations,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<ReconciliationItem>({
    fetchFn: api.reconciliations.getAll,
  })

  const bulkActions: BulkActionItem<ReconciliationItem>[] = [
    {
      id: 'bulk-export-reconciliation',
      label: 'Export Selected Reconciliation Logs',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} reconciliation record(s)`)
      },
    },
  ]

  const [selectedItem, setSelectedItem] = useState<ReconciliationItem | null>(null)
  const [resolveModalOpen, setResolveModalOpen] = useState(false)
  const [resolveNotes, setResolveNotes] = useState('')

  const handleOpenResolve = (item: ReconciliationItem) => {
    setSelectedItem(item)
    setResolveNotes('')
    setResolveModalOpen(true)
  }

  const handleConfirmResolve = async () => {
    if (!resolveNotes.trim()) {
      toast.error('Please specify explanation or correction notes')
      return
    }
    if (selectedItem) {
      try {
        await api.reconciliations.resolve(selectedItem.id || (selectedItem as any)._id, resolveNotes)
        toast.success(`Reconciliation mismatch on ${selectedItem.date} marked resolved`)
        setResolveModalOpen(false)
        setSelectedItem(null)
        refetch()
      } catch (err: any) {
        toast.error(err?.message || 'Failed to resolve reconciliation')
      }
    }
  }

  const columns: DataTableColumn<ReconciliationItem>[] = [
    {
      header: 'Date',
      accessorKey: 'date',
      cell: (row) => <span className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.date}</span>,
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => <span className="text-xs text-slate-600 whitespace-nowrap">{row.branchName}</span>,
    },
    {
      header: 'FO Field Cash',
      accessorKey: 'fieldOfficerCollection',
      cell: (row) => <span className="text-xs font-medium text-slate-800 whitespace-nowrap">{formatINR(row.fieldOfficerCollection)}</span>,
    },
    {
      header: 'Branch Received',
      accessorKey: 'branchReceived',
      cell: (row) => <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">{formatINR(row.branchReceived)}</span>,
    },
    {
      header: 'Bank Deposited',
      accessorKey: 'bankDeposit',
      cell: (row) => <span className="text-xs text-slate-700 whitespace-nowrap">{formatINR(row.bankDeposit)}</span>,
    },
    {
      header: 'Digital / UPI',
      accessorKey: 'onlinePayment',
      cell: (row) => <span className="text-xs text-slate-700 whitespace-nowrap">{formatINR(row.onlinePayment)}</span>,
    },
    {
      header: 'Audit Comparison',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div>Exp: <span className="font-semibold text-slate-800">{formatINR(row.expectedAmount)}</span></div>
          <div>Act: <span className="font-semibold text-slate-800">{formatINR(row.actualAmount)}</span></div>
        </div>
      ),
    },
    {
      header: 'Difference',
      cell: (row) => (
        <span
          className={`text-xs font-extrabold px-2 py-0.5 rounded whitespace-nowrap ${
            row.difference > 0
              ? 'bg-rose-100 text-rose-800'
              : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {formatINR(row.difference)}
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
          {row.status === 'MISMATCH' ? (
            <PanelRowActions
              extraActions={[
                {
                  label: 'Open collections',
                  href: '/collections/history',
                },
                {
                  label: 'Resolve Discrepancy',
                  onClick: () => handleOpenResolve(row),
                },
              ]}
            />
          ) : (
            <span className="text-[11px] text-emerald-600 font-medium">✓ Balanced</span>
          )}
        </div>
      ),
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
      label: 'Audit Status',
      options: [
        { value: 'MATCHED', label: 'Matched / Balanced' },
        { value: 'MISMATCH', label: 'Discrepancy / Mismatch' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Reconcile"
        description="Match cash, bank and collections"
        data={reconciliations}
        columns={columns}
        searchPlaceholder="Search reconciliation by date..."
        searchFields={['date', 'status', 'branchName']}
        filters={filters}
        exportFilename="financial_reconciliation_audit"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      {/* Resolve Mismatch Dialog */}
      <Dialog open={resolveModalOpen} onOpenChange={setResolveModalOpen}>
        <DialogContent className="max-w-md overflow-y-auto bg-white p-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Resolve Reconciliation Discrepancy
            </DialogTitle>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-4 pt-1">
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs space-y-1 text-rose-900">
                <div className="flex justify-between">
                  <span>Reconciliation Date:</span>
                  <span className="font-bold">{selectedItem.date}</span>
                </div>
                <div className="flex justify-between">
                  <span>Expected Ledger Amount:</span>
                  <span className="font-bold">{formatINR(selectedItem.expectedAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Actual Cash Verified:</span>
                  <span className="font-bold">{formatINR(selectedItem.actualAmount)}</span>
                </div>
                <div className="flex justify-between font-bold pt-1 border-t border-rose-200 text-sm">
                  <span>Discrepancy / Difference:</span>
                  <span>{formatINR(selectedItem.difference)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="res-notes">Resolution & Audit Explanation *</Label>
                <Input
                  id="res-notes"
                  value={resolveNotes}
                  onChange={(e) => setResolveNotes(e.target.value)}
                  placeholder="e.g. Field Officer Rajesh Paswan deposited cash shortage on 03/10"
                  required
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button variant="outline" onClick={() => setResolveModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleConfirmResolve} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Mark Resolved
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
