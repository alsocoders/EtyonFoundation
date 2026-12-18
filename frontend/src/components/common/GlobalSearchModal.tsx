import React, { useState, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useStore } from '@/services/store'
import { useNavigate } from 'react-router-dom'
import { Search, User, CreditCard, Receipt as ReceiptIcon, FileText, ArrowRight } from 'lucide-react'
import { formatINR } from '@/lib/utils'

interface GlobalSearchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onOpenChange,
}) => {
  const { customers, activeLoans, applications, receipts, collections } = useStore()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const results = useMemo(() => {
    if (!query.trim() || query.length < 2) {
      return { customers: [], loans: [], receipts: [], collections: [] }
    }
    const q = query.toLowerCase().trim()

    const matchedCustomers = customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.customerId.toLowerCase().includes(q) ||
        c.mobileNumber.includes(q) ||
        c.aadhaarNumber.replace(/\s+/g, '').includes(q.replace(/\s+/g, '')) ||
        c.panNumber.toLowerCase().includes(q)
    ).slice(0, 4)

    const matchedLoans = activeLoans.filter(
      (l) =>
        l.loanCode.toLowerCase().includes(q) ||
        l.customerName.toLowerCase().includes(q) ||
        l.customerId.toLowerCase().includes(q)
    ).slice(0, 4)

    const matchedReceipts = receipts.filter(
      (r) =>
        r.receiptNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        (r.utrNumber && r.utrNumber.toLowerCase().includes(q))
    ).slice(0, 4)

    const matchedCollections = collections.filter(
      (c) =>
        c.collectionId.toLowerCase().includes(q) ||
        (c.utrNumber && c.utrNumber.toLowerCase().includes(q))
    ).slice(0, 4)

    return {
      customers: matchedCustomers,
      loans: matchedLoans,
      receipts: matchedReceipts,
      collections: matchedCollections,
    }
  }, [query, customers, activeLoans, receipts, collections])

  const totalResults =
    results.customers.length +
    results.loans.length +
    results.receipts.length +
    results.collections.length

  const handleSelectCustomer = (id: string) => {
    onOpenChange(false)
    navigate(`/customers/profile/${id}`)
  }

  const handleSelectLoan = (loanCode: string) => {
    onOpenChange(false)
    navigate(`/loans/details/${loanCode}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-white shadow-2xl rounded-2xl">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <Search className="h-5 w-5 text-slate-400 shrink-0" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer name, ID, mobile, Aadhaar, PAN, loan code, receipt, UTR..."
            className="border-0 shadow-none focus-visible:ring-0 text-base placeholder:text-slate-400 p-0 h-auto"
            autoFocus
          />
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {!query.trim() && (
            <div className="text-center py-8 text-slate-400 text-xs">
              Type at least 2 characters to search across customers, loans, receipts, and transactions.
            </div>
          )}

          {query.trim().length >= 2 && totalResults === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              No matching records found for "{query}".
            </div>
          )}

          {/* Customer Results */}
          {results.customers.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-indigo-500" />
                Customers ({results.customers.length})
              </div>
              <div className="space-y-1.5">
                {results.customers.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => handleSelectCustomer(c.id)}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors cursor-pointer group"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 text-sm">{c.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {c.customerId} • Mobile: {c.mobileNumber} • Aadhaar: {c.aadhaarNumber}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Loan Results */}
          {results.loans.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-emerald-500" />
                Active Loans ({results.loans.length})
              </div>
              <div className="space-y-1.5">
                {results.loans.map((l) => (
                  <div
                    key={l.id}
                    onClick={() => handleSelectLoan(l.loanCode)}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors cursor-pointer group"
                  >
                    <div>
                      <div className="font-mono font-semibold text-indigo-700 text-sm">{l.loanCode}</div>
                      <div className="text-xs text-slate-500">
                        {l.customerName} • Amount: {formatINR(l.loanAmount)} • Outstanding: {formatINR(l.outstanding)}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Receipts & UTR Results */}
          {results.receipts.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ReceiptIcon className="h-3.5 w-3.5 text-amber-500" />
                Receipts & Transactions ({results.receipts.length})
              </div>
              <div className="space-y-1.5">
                {results.receipts.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => {
                      onOpenChange(false)
                      navigate('/finance/receipts')
                    }}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors cursor-pointer group"
                  >
                    <div>
                      <div className="font-mono font-semibold text-slate-800 text-sm">{r.receiptNumber}</div>
                      <div className="text-xs text-slate-500">
                        {r.customerName} • {formatINR(r.amount)} via {r.paymentMode} {r.utrNumber ? `• UTR: ${r.utrNumber}` : ''}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
