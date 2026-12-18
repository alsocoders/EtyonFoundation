import React, { useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Receipt } from '@/types'
import { formatINR } from '@/lib/utils'
import { Printer, Download, Share2, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import html2canvas from 'html2canvas'

interface ReceiptModalProps {
  receipt: Receipt | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function Field({
  label,
  value,
  mono,
  wide,
}: {
  label: string
  value?: React.ReactNode
  mono?: boolean
  wide?: boolean
}) {
  if (value === undefined || value === null || value === '') return null
  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <div className="text-[10px] uppercase tracking-[0.08em] text-slate-500">{label}</div>
      <div className={`mt-0.5 text-[13px] text-slate-900 ${mono ? 'font-mono text-[12px]' : 'font-medium'}`}>
        {value}
      </div>
    </div>
  )
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  receipt,
  open,
  onOpenChange,
}) => {
  const voucherRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<'download' | 'print' | null>(null)

  if (!receipt) return null

  const orgName = (receipt.foundationName || 'Etyon Foundation').toUpperCase()
  const initials = orgName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')

  const fileBase = `receipt-${receipt.receiptNumber || 'collection'}`.replace(/[^\w.-]+/g, '-')

  const captureVoucher = async () => {
    const node = voucherRef.current
    if (!node) throw new Error('Receipt not ready')
    return html2canvas(node, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
    })
  }

  const handleDownloadImage = async () => {
    try {
      setBusy('download')
      const canvas = await captureVoucher()
      const link = document.createElement('a')
      link.download = `${fileBase}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      toast.success('Receipt image downloaded')
    } catch (err: any) {
      toast.error(err?.message || 'Could not download receipt image')
    } finally {
      setBusy(null)
    }
  }

  const handlePrint = async () => {
    try {
      setBusy('print')
      const canvas = await captureVoucher()
      const dataUrl = canvas.toDataURL('image/png')
      const win = window.open('', '_blank', 'noopener,noreferrer,width=480,height=720')
      if (!win) {
        toast.error('Allow pop-ups to print the receipt')
        return
      }
      win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${receipt.receiptNumber}</title>
  <style>
    @page { size: auto; margin: 12mm; }
    html, body {
      margin: 0;
      padding: 0;
      background: #fff;
    }
    body {
      display: flex;
      justify-content: center;
      align-items: flex-start;
      min-height: 100vh;
    }
    img {
      width: 100%;
      max-width: 420px;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  <img id="receipt" src="${dataUrl}" alt="Collection receipt ${receipt.receiptNumber}" />
  <script>
    const img = document.getElementById('receipt');
    const go = () => { window.focus(); window.print(); };
    if (img.complete) setTimeout(go, 80);
    else img.onload = () => setTimeout(go, 80);
  </script>
</body>
</html>`)
      win.document.close()
    } catch (err: any) {
      toast.error(err?.message || 'Could not prepare print')
    } finally {
      setBusy(null)
    }
  }

  const handleShare = () => {
    const text = [
      `${orgName} — Collection Receipt`,
      `Receipt: ${receipt.receiptNumber}`,
      `Date: ${receipt.collectionDate}`,
      `Customer: ${receipt.customerName} (${receipt.customerId})`,
      `Loan: ${receipt.loanCode}`,
      `Amount: ${formatINR(receipt.amount)}`,
      `Mode: ${receipt.paymentMode}`,
      receipt.utrNumber ? `UTR: ${receipt.utrNumber}` : '',
      `Branch: ${receipt.branchName}`,
      `Collected by: ${receipt.collectedByName}`,
    ]
      .filter(Boolean)
      .join('\n')

    if (navigator.share) {
      navigator.share({ title: `Receipt ${receipt.receiptNumber}`, text }).catch(() => {})
    } else {
      navigator.clipboard.writeText(text)
      toast.success('Receipt details copied')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[min(92vh,900px)] w-[min(100vw-1.5rem,440px)] max-w-[440px] flex-col gap-0 overflow-hidden border border-slate-300 bg-white p-0 shadow-xl sm:rounded-md [&>button]:hidden"
        aria-describedby={undefined}
      >
        <DialogHeader className="no-print flex shrink-0 flex-row items-center justify-between border-b border-slate-200 bg-white px-3 py-2.5">
          <DialogTitle className="text-[13px] font-semibold text-slate-800">
            Collection receipt
          </DialogTitle>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </DialogHeader>

        {/* Scrollable receipt body — nothing clipped off-screen */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f6f2] px-4 py-4">
          <div
            ref={voucherRef}
            id="receipt-voucher"
            className="border border-slate-800 bg-white px-4 py-4 text-slate-900"
          >
            <div className="flex items-start gap-3 border-b border-slate-800 pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-slate-800 bg-slate-900 text-[11px] font-bold tracking-wide text-white">
                {initials || 'EF'}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold leading-tight tracking-wide text-slate-900">
                  {orgName}
                </h2>
                {receipt.tagline ? (
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{receipt.tagline}</p>
                ) : null}
                <p className="mt-1 break-words text-[10px] leading-relaxed text-slate-500">
                  {[
                    receipt.registrationNumber ? `Reg. ${receipt.registrationNumber}` : null,
                    receipt.contactNumber,
                    receipt.email,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {receipt.address ? (
                  <p className="break-words text-[10px] leading-relaxed text-slate-500">{receipt.address}</p>
                ) : null}
              </div>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3 border-b border-dashed border-slate-300 pb-3">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  EMI collection voucher
                </div>
                <div className="mt-1 break-all font-mono text-[13px] font-semibold text-slate-900">
                  {receipt.receiptNumber}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[10px] uppercase tracking-[0.08em] text-slate-500">Date</div>
                <div className="mt-0.5 text-[13px] font-semibold tabular-nums text-slate-900">
                  {receipt.collectionDate}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-b border-dashed border-slate-300 pb-3">
              <Field label="Customer" value={receipt.customerName} />
              <Field label="Customer ID" value={receipt.customerId} mono />
              <Field label="Loan account" value={receipt.loanCode} mono />
              <Field label="Installment" value={`No. ${receipt.installmentNumber}`} />
            </div>

            <div className="mt-3 border border-slate-800 bg-slate-50 px-3 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                    Amount received
                  </div>
                  <div className="mt-1 text-[26px] font-bold leading-none tracking-tight tabular-nums text-slate-900">
                    {formatINR(receipt.amount)}
                  </div>
                </div>
                <div className="shrink-0 border border-slate-800 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-900">
                  Paid
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-200 pt-2 text-[11px] text-slate-700">
                <span>
                  Mode: <span className="font-semibold uppercase">{receipt.paymentMode}</span>
                </span>
                {receipt.utrNumber ? (
                  <span className="break-all font-mono">
                    Ref: <span className="font-semibold">{receipt.utrNumber}</span>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              <Field label="Collected by" value={receipt.collectedByName} />
              <Field label="Branch" value={receipt.branchName} />
              {receipt.remarks ? <Field label="Remarks" value={receipt.remarks} wide /> : null}
            </div>

            <div className="mt-8 grid grid-cols-2 gap-6">
              <div>
                <div className="mb-1 h-8 border-b border-slate-400" />
                <div className="text-[10px] text-slate-500">Customer / group leader</div>
              </div>
              <div>
                <div className="mb-1 h-8 border-b border-slate-400" />
                <div className="text-[10px] text-slate-500">Collector signature</div>
              </div>
            </div>

            <p className="mt-4 text-center text-[9px] leading-relaxed text-slate-500">
              {receipt.receiptFooter ||
                'Computer-generated receipt for EMI collection. Keep for your records.'}
            </p>
          </div>
        </div>

        {/* Always-visible actions */}
        <div className="no-print flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleShare}
            disabled={!!busy}
          >
            <Share2 className="size-3.5" />
            Share
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleDownloadImage}
            disabled={!!busy}
          >
            {busy === 'download' ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
            Download image
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8 gap-1.5 bg-slate-900 text-xs text-white hover:bg-slate-800"
            onClick={handlePrint}
            disabled={!!busy}
          >
            {busy === 'print' ? <Loader2 className="size-3.5 animate-spin" /> : <Printer className="size-3.5" />}
            Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
