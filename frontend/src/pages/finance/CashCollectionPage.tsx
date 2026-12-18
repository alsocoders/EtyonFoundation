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
import { CashTracking } from '@/types'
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
import { Wallet, ShieldCheck, AlertTriangle, CheckCircle2, Download } from 'lucide-react'
import { toast } from 'sonner'

export const CashCollectionPage: React.FC = () => {
  const { branches, currentRole } = useStore()

  const {
    data: cashTrackings,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<CashTracking>({
    fetchFn: api.cashTrackings.getAll,
  })

  const [selectedRecord, setSelectedRecord] = useState<CashTracking | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [verifyStatus, setVerifyStatus] = useState<'VERIFIED' | 'MISMATCH'>('VERIFIED')
  const [remarks, setRemarks] = useState('')

  const bulkActions: BulkActionItem<CashTracking>[] = [
    {
      id: 'bulk-verify-cash',
      label: 'Verify Selected Handovers',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((c) =>
              api.cashTrackings.verify(c.id || (c as any)._id, {
                status: 'VERIFIED',
                remarks: 'Bulk verified and vaulted by Accountant',
              })
            )
          )
          toast.success(`Verified ${selected.length} cash handover(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk verify cash handovers')
        }
      },
    },
    {
      id: 'bulk-export-cash',
      label: 'Export Selected Cash Handovers',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} cash handover records`)
      },
    },
  ]

  const openVerifyModal = (record: CashTracking) => {
    setSelectedRecord(record)
    setVerifyStatus('VERIFIED')
    setRemarks('Cash counted and tallied with physical bank notes in vault')
    setModalOpen(true)
  }

  const handleSaveVerification = async () => {
    if (!selectedRecord) return
    try {
      await api.cashTrackings.verify(selectedRecord.id || (selectedRecord as any)._id, {
        status: verifyStatus,
        remarks,
      })
      toast.success(`Cash verification updated to ${verifyStatus}`)
      setModalOpen(false)
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update cash verification')
    }
  }

  // Summary Totals
  const totalCashCollected = cashTrackings.reduce((a, b) => a + b.todayCollection, 0)
  const totalCashSubmitted = cashTrackings.reduce((a, b) => a + b.cashSubmitted, 0)
  const totalRemainingInField = cashTrackings.reduce((a, b) => a + b.remainingCash, 0)

  const columns: DataTableColumn<CashTracking>[] = [
    {
      header: 'Date',
      accessorKey: 'date',
      cell: (row) => <span className="font-semibold text-slate-900 text-xs whitespace-nowrap">{row.date}</span>,
    },
    {
      header: 'Field Officer',
      accessorKey: 'fieldOfficerName',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.fieldOfficerName}</div>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">{row.branchName}</div>
        </div>
      ),
    },
    {
      header: 'Opening Cash',
      accessorKey: 'openingCash',
      cell: (row) => <span className="text-slate-700 text-xs whitespace-nowrap">{formatINR(row.openingCash)}</span>,
    },
    {
      header: 'Collected in Field',
      accessorKey: 'todayCollection',
      cell: (row) => (
        <span className="font-extrabold text-emerald-700 text-xs whitespace-nowrap">
          {formatINR(row.todayCollection)}
        </span>
      ),
    },
    {
      header: 'Handed Over to Branch',
      accessorKey: 'cashSubmitted',
      cell: (row) => (
        <span className="font-bold text-indigo-700 text-xs whitespace-nowrap">
          {formatINR(row.cashSubmitted)}
        </span>
      ),
    },
    {
      header: 'Remaining Cash with FO',
      accessorKey: 'remainingCash',
      cell: (row) => (
        <span className="font-bold text-amber-700 text-xs whitespace-nowrap">
          {formatINR(row.remainingCash)}
        </span>
      ),
    },
    {
      header: 'Verification Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Verification Details',
      cell: (row) => (
        <div className="text-xs whitespace-nowrap">
          <div className="text-slate-700">{row.verifiedBy || '-'}</div>
          {row.verifiedAt && <div className="text-[10px] text-slate-400">{row.verifiedAt}</div>}
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        (currentRole === 'ACCOUNTANT' || currentRole === 'SUPER_ADMIN') ? (
          <div className="flex justify-end">
            <PanelRowActions
              extraActions={[
                {
                  label: 'Open collections',
                  href: '/collections/history',
                },
                {
                  label: 'Verify Cash',
                  icon: ShieldCheck,
                  onClick: () => openVerifyModal(row),
                },
              ]}
            />
          </div>
        ) : null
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
      key: 'fieldOfficerName',
      label: 'Field Officer',
      options: Array.from(new Set(cashTrackings.map((c) => c.fieldOfficerName).filter(Boolean))).map((fo) => ({
        value: fo,
        label: fo,
      })),
    },
    {
      key: 'status',
      label: 'Verification Status',
      options: [
        { value: 'PENDING', label: 'Pending Verification' },
        { value: 'VERIFIED', label: 'Verified & Vaulted' },
        { value: 'MISMATCH', label: 'Cash Mismatch' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Cash"
        description="Cash handed in by field staff"
        data={cashTrackings}
        columns={columns}
        filters={filters}
        searchPlaceholder="Search cash records by officer or date..."
        searchFields={['fieldOfficerName', 'branchName', 'date']}
        exportFilename="field_cash_tracking"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      {/* Verification Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md overflow-y-auto bg-white p-4">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Verify Field Officer Cash Handover
            </DialogTitle>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-4 pt-1">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Field Officer:</span>
                  <span className="font-bold text-slate-900">{selectedRecord.fieldOfficerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date of Collection:</span>
                  <span className="font-medium text-slate-800">{selectedRecord.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cash Collected:</span>
                  <span className="font-bold text-emerald-700">{formatINR(selectedRecord.todayCollection)}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 font-semibold">
                  <span className="text-slate-700">Cash Received by Branch:</span>
                  <span className="text-indigo-700">{formatINR(selectedRecord.cashSubmitted)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Verification Outcome</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVerifyStatus('VERIFIED')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      verifyStatus === 'VERIFIED'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    ✓ Exact Match Verified
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyStatus('MISMATCH')}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      verifyStatus === 'MISMATCH'
                        ? 'border-rose-600 bg-rose-50 text-rose-800'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    ⚠️ Flag Discrepancy
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="v-remarks">Accountant Verification Remarks</Label>
                <Input
                  id="v-remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Notes on denomination, shortage or notes checked"
                  className="text-xs"
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveVerification} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Save Verification Entry
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
