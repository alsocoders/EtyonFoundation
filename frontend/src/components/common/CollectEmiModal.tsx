import React, { useEffect, useMemo, useState } from 'react'
import { api } from '@/services/api'
import { PanelFormDialog, ConfirmDialog, ReceiptModal } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatINR } from '@/lib/utils'
import { toast } from 'sonner'
import type { Receipt } from '@/types'

export type CollectEmiTarget = {
  loanCode: string
  customerName: string
  customerId?: string
  centreName?: string
  groupName?: string
  installmentNumber: number
  dueAmount: number
  pendingAmount?: number
}

type PayInfo = {
  upiId: string
  merchantName: string
  accountName: string
  accountNumber: string
  ifsc: string
  foundationName?: string
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: CollectEmiTarget | null
  collectEMI: (data: {
    loanCode: string
    installmentNumber: number
    dueAmount: number
    amountReceived: number
    paymentMode: 'CASH' | 'UPI' | 'BANK' | 'CHEQUE'
    utrNumber?: string
    remarks?: string
  }) => Promise<{ collection: any; receipt: Receipt }>
  checkDuplicateUTR: (utr: string) => boolean
  onCollected?: () => void
}

export function CollectEmiModal({
  open,
  onOpenChange,
  target,
  collectEMI,
  checkDuplicateUTR,
  onCollected,
}: Props) {
  const [collectAmount, setCollectAmount] = useState(0)
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK'>('CASH')
  const [utrNumber, setUtrNumber] = useState('')
  const [remarks, setRemarks] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [payInfo, setPayInfo] = useState<PayInfo | null>(null)
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null)
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    api.payments.getCollectInfo().then(setPayInfo).catch(() => setPayInfo(null))
  }, [open])

  useEffect(() => {
    if (!open || !target) return
    setCollectAmount(Number(target.pendingAmount ?? target.dueAmount) || 0)
    setPaymentMode('CASH')
    setUtrNumber('')
    setRemarks('')
    setConfirmOpen(false)
  }, [open, target])

  const qrNote = useMemo(() => {
    if (!target) return 'EMI'
    const parts = [
      target.loanCode,
      `EMI#${target.installmentNumber}`,
      target.customerName,
    ].filter(Boolean)
    return parts.join(' ').slice(0, 80)
  }, [target])

  const qrSrc = useMemo(() => {
    if (!target || paymentMode !== 'UPI' || !collectAmount) return ''
    return api.payments.qrUrl(Number(collectAmount) || 0, qrNote)
  }, [target, paymentMode, collectAmount, qrNote])

  const handleInitiate = () => {
    if (!target) return
    if (collectAmount <= 0) {
      toast.error('Please enter a valid collection amount')
      return
    }
    if (paymentMode !== 'CASH') {
      if (!utrNumber.trim()) {
        toast.error('UTR / Transaction reference is required for digital payments')
        return
      }
      if (checkDuplicateUTR(utrNumber)) {
        toast.error('Duplicate transaction reference detected. This UTR was already recorded.')
        return
      }
    }
    onOpenChange(false)
    setConfirmOpen(true)
  }

  const handleExecute = async () => {
    if (!target) return
    setSubmitting(true)
    try {
      const res = await collectEMI({
        loanCode: target.loanCode,
        installmentNumber: target.installmentNumber,
        dueAmount: Number(target.pendingAmount ?? target.dueAmount) || 0,
        amountReceived: Number(collectAmount),
        paymentMode,
        utrNumber: utrNumber.trim() || undefined,
        remarks,
      })
      setConfirmOpen(false)
      toast.success(`Collected ${formatINR(collectAmount)} from ${target.customerName}`)
      setActiveReceipt(res.receipt)
      setReceiptOpen(true)
      onCollected?.()
    } catch (err: any) {
      toast.error(err?.message || 'Collection failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {target && (
        <PanelFormDialog
          open={open}
          onOpenChange={onOpenChange}
          size="lg"
          title={`Record EMI Collection: ${target.customerName}`}
          description={`Loan Code: ${target.loanCode} • Installment #${target.installmentNumber}`}
          onSubmit={handleInitiate}
          submitLabel="Proceed to Confirm Collection"
          cancelLabel="Cancel"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5 shadow-2xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-800">{target.customerName}</span>
              </div>
              {(target.centreName || target.groupName) && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Centre & Group:</span>
                  <span className="text-slate-700 font-medium">
                    {target.centreName || '—'}
                    {target.groupName ? ` (${target.groupName})` : ''}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Scheduled Due:</span>
                <span className="font-bold text-slate-900 text-sm">
                  {formatINR(target.pendingAmount ?? target.dueAmount)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Payment Mode *</Label>
              <div className="grid grid-cols-3 gap-2">
                {(['CASH', 'UPI', 'BANK'] as const).map((mode) => (
                  <Button
                    key={mode}
                    type="button"
                    variant={paymentMode === mode ? 'default' : 'outline'}
                    className="h-9 text-xs"
                    onClick={() => setPaymentMode(mode)}
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="collect-amount" className="text-xs font-semibold">
                Amount Received *
              </Label>
              <Input
                id="collect-amount"
                type="number"
                value={collectAmount}
                onChange={(e) => setCollectAmount(Number(e.target.value))}
                className="h-9 text-xs"
              />
            </div>

            {paymentMode === 'UPI' && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 space-y-3">
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  {qrSrc ? (
                    <img
                      key={qrSrc}
                      src={qrSrc}
                      alt="UPI payment QR"
                      className="size-40 rounded-lg border border-white bg-white shadow-sm"
                    />
                  ) : (
                    <div className="size-40 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] text-slate-400 text-center px-2">
                      Set UPI ID in Settings to show QR
                    </div>
                  )}
                  <div className="text-xs space-y-1.5 flex-1 min-w-0">
                    <p className="font-semibold text-slate-800">Scan to pay via UPI</p>
                    <p className="text-slate-600">
                      Pay to:{' '}
                      <span className="font-mono font-semibold text-indigo-800">
                        {payInfo?.upiId || '—'}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      Amount:{' '}
                      <span className="font-bold text-slate-900">{formatINR(collectAmount)}</span>
                    </p>
                    <p className="text-slate-500 break-all">
                      Note in QR: <span className="font-mono text-[11px] text-slate-700">{qrNote}</span>
                    </p>
                    {payInfo?.merchantName && (
                      <p className="text-slate-500">Merchant: {payInfo.merchantName}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {paymentMode !== 'CASH' && (
              <div className="space-y-1.5">
                <Label htmlFor="collect-utr" className="text-xs font-semibold">
                  UTR / Transaction Ref *
                </Label>
                <Input
                  id="collect-utr"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  className="h-9 text-xs"
                  placeholder="Enter UTR number after payment"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="collect-remarks" className="text-xs font-semibold">
                Remarks
              </Label>
              <Input
                id="collect-remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="h-9 text-xs"
                placeholder="Optional note"
              />
            </div>
          </div>
        </PanelFormDialog>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm EMI collection?"
        description={`Collect ${formatINR(collectAmount)} via ${paymentMode} for ${target?.customerName || ''}?`}
        confirmLabel={submitting ? 'Saving…' : 'Confirm collection'}
        onConfirm={handleExecute}
      />

      <ReceiptModal open={receiptOpen} onOpenChange={setReceiptOpen} receipt={activeReceipt} />
    </>
  )
}

export default CollectEmiModal
