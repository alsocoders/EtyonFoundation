import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { formatINR } from '@/lib/utils'
import { AlertCircle, ShieldCheck } from 'lucide-react'

interface ConfirmFinancialActionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  actionLabel?: string
  customerName?: string
  loanCode?: string
  amount?: number
  paymentMode?: string
  utrNumber?: string
  details?: Record<string, string | number | undefined>
  onConfirm: () => void
  isDestructive?: boolean
  loading?: boolean
}

export const ConfirmFinancialActionModal: React.FC<ConfirmFinancialActionModalProps> = ({
  open,
  onOpenChange,
  title,
  actionLabel = 'Confirm Action',
  customerName,
  loanCode,
  amount,
  paymentMode,
  utrNumber,
  details,
  onConfirm,
  isDestructive = false,
  loading = false,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md overflow-y-auto bg-white p-4">
        <DialogHeader>
          <div className="flex items-center gap-2 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
            <DialogTitle className="text-lg font-bold text-slate-900">{title}</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500 pt-1">
            Please verify the financial transaction details below before proceeding.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 space-y-2.5 text-sm">
          {customerName && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500 text-xs">Customer:</span>
              <span className="font-semibold text-slate-800">{customerName}</span>
            </div>
          )}
          {loanCode && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500 text-xs">Loan Code:</span>
              <span className="font-mono font-semibold text-indigo-700">{loanCode}</span>
            </div>
          )}
          {amount !== undefined && (
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="text-slate-600 text-xs font-medium">Transaction Amount:</span>
              <span className="text-lg font-extrabold text-emerald-700">{formatINR(amount)}</span>
            </div>
          )}
          {paymentMode && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500 text-xs">Payment Mode:</span>
              <span className="font-semibold text-slate-800 uppercase">{paymentMode}</span>
            </div>
          )}
          {utrNumber && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500 text-xs">UTR / Ref Number:</span>
              <span className="font-mono text-xs text-slate-700">{utrNumber}</span>
            </div>
          )}
          {details &&
            Object.entries(details).map(([key, value]) =>
              value !== undefined ? (
                <div key={key} className="flex justify-between items-center">
                  <span className="text-slate-500 text-xs">{key}:</span>
                  <span className="font-medium text-slate-800 text-xs">{String(value)}</span>
                </div>
              ) : null
            )}
        </div>

        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Financial entries are audited and cannot be deleted once recorded.</span>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={isDestructive ? 'destructive' : 'default'}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {loading ? 'Processing...' : actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
