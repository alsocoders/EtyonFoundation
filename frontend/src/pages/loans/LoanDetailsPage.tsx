import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ReceiptModal, CollectEmiModal, type CollectEmiTarget } from '@/components/common'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { formatINR, formatDate } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import {
  ArrowLeft,
  HandCoins,
} from 'lucide-react'
import { Receipt, LoanApplication, LoanMaster } from '@/types'
import { LoanDetailSkeleton } from '@/components/common/PageSkeletons'
import { previewLoanFromApplication } from '@/lib/loanSchedule'
import { toast } from 'sonner'

export const LoanDetailsPage: React.FC = () => {
  usePageData(['loans', 'collections', 'users'])
  const { loanCode } = useParams<{ loanCode: string }>()
  const navigate = useNavigate()
  const {
    activeLoans,
    disbursements,
    collections,
    receipts,
    auditLogs,
    currentRole,
    collectEMI,
    checkDuplicateUTR,
  } = useStore()

  const [fetchedLoan, setFetchedLoan] = useState<LoanMaster | null>(null)
  const [isLoadingLoan, setIsLoadingLoan] = useState(true)
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)
  const [foOptions, setFoOptions] = useState<{ value: string; label: string }[]>([])
  const [selectedFoId, setSelectedFoId] = useState('')
  const [savingFo, setSavingFo] = useState(false)
  const [collectTarget, setCollectTarget] = useState<CollectEmiTarget | null>(null)
  const [collectModalOpen, setCollectModalOpen] = useState(false)

  const storedLoan = activeLoans.find((l) => l.loanCode === loanCode || l.applicationNumber === loanCode)
  const loan = storedLoan || fetchedLoan
  const schedulePreview = Boolean((loan as { schedulePreview?: boolean } | null)?.schedulePreview)
  const canAssignFo = currentRole === 'SUPER_ADMIN' || currentRole === 'BRANCH_MANAGER'

  useEffect(() => {
    if (!loan?.branchId || !canAssignFo) return
    api.users
      .getAll({ role: 'FIELD_OFFICER', status: 'ACTIVE', branchId: loan.branchId, limit: 200 })
      .then((result) => {
        const items = result?.items || result || []
        setFoOptions(
          items.map((user: any) => ({
            value: user.employeeId || user.id,
            label: user.name,
          }))
        )
      })
      .catch(() => setFoOptions([]))
  }, [loan?.branchId, canAssignFo])

  useEffect(() => {
    setSelectedFoId(loan?.fieldOfficerId || '')
  }, [loan?.fieldOfficerId, loan?.loanCode])

  useEffect(() => {
    if (!loanCode || loanCode === 'undefined') {
      setIsLoadingLoan(false)
      return
    }
    if (storedLoan?.schedule?.length) {
      setIsLoadingLoan(false)
      return
    }
    let cancelled = false
    setIsLoadingLoan(true)
    api.loans
      .getLoanById(loanCode)
      .catch(async () => {
        const [appsRes, loansRes] = await Promise.all([
          api.loans.getApplications({ search: loanCode, limit: 20 }),
          api.loans.getActive({ search: loanCode, limit: 20 }),
        ])
        const foundLoan = (loansRes?.items || []).find(
          (item: LoanMaster) => item.loanCode === loanCode || item.applicationNumber === loanCode
        )
        if (foundLoan) return foundLoan
        const app = (appsRes?.items || []).find(
          (item: LoanApplication) => item.applicationNumber === loanCode
        )
        return app ? previewLoanFromApplication(app) : null
      })
      .then((res) => {
        if (!cancelled && res) setFetchedLoan(res)
      })
      .catch((err) => {
        console.warn('Direct loan fetch failed:', err)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLoan(false)
      })
    return () => {
      cancelled = true
    }
  }, [loanCode, storedLoan?.loanCode, storedLoan?.schedule?.length])

  if (isLoadingLoan) {
    return <LoanDetailSkeleton />
  }

  if (!loan) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Loan Account Not Found</h3>
        <p className="text-xs text-slate-500">
          The requested loan code <span className="font-mono">{loanCode}</span> was not found.
        </p>
        <Button onClick={() => navigate('/loans/active')}>Back to Loans</Button>
      </div>
    )
  }

  const loanDisbursement = disbursements.find((d) => d.loanCode === loan.loanCode)
  const loanCollections = collections.filter((c) => c.loanCode === loan.loanCode)
  const loanAudits = auditLogs.filter((a) => a.recordId === loan.loanCode || a.recordId === loan.id)

  const percentRepaid = Math.round((loan.paidAmount / loan.totalPayable) * 100) || 0

  return (
    <div className="space-y-3">
      {/* Back Button */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(-1)}
          className="h-8 gap-1 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Loans
        </Button>
      </div>

      {/* Main Loan Header Summary Card */}
      <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-3 md:flex-row md:items-center">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-semibold text-slate-900">
                {loan.loanCode}
              </span>
              <StatusBadge status={loan.status} />
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Customer:{' '}
              <button type="button" className="font-bold text-indigo-700 hover:underline" onClick={() => navigate(`/customers/profile/${loan.customerId}`)}>
                {loan.customerName}
              </button>{' '}
              ({loan.customerId}) • {loan.centreName}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-[11px] uppercase font-semibold text-slate-400 block">
                Sanctioned Amount
              </span>
              <span className="block text-base font-semibold text-slate-900">
                {formatINR(loan.loanAmount)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] uppercase font-semibold text-slate-400 block">
                Installment (EMI)
              </span>
              <span className="block text-base font-semibold text-emerald-700">
                {formatINR(loan.emiAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* 6 Key Financial Metrics Grid */}
        <div className="grid grid-cols-2 divide-y divide-slate-100 bg-slate-50 text-center text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-6">
          <div className="p-2">
            <span className="text-slate-500 block">Interest Rate</span>
            <span className="font-bold text-slate-900 mt-1 block">{loan.interestRate}% ({loan.interestType})</span>
          </div>
          <div className="p-2">
            <span className="text-slate-500 block">Total Interest</span>
            <span className="font-bold text-slate-900 mt-1 block">{formatINR(loan.interestAmount)}</span>
          </div>
          <div className="p-2">
            <span className="text-slate-500 block">Total Payable</span>
            <span className="font-bold text-indigo-700 mt-1 block">{formatINR(loan.totalPayable)}</span>
          </div>
          <div className="p-2">
            <span className="text-slate-500 block">Total Paid</span>
            <span className="font-bold text-emerald-700 mt-1 block">{formatINR(loan.paidAmount)}</span>
          </div>
          <div className="p-2">
            <span className="text-slate-500 block">Outstanding</span>
            <span className="font-bold text-amber-700 mt-1 block">{formatINR(loan.outstanding)}</span>
          </div>
          <div className="p-2">
            <span className="text-slate-500 block">Next Due Date</span>
            <span className="font-bold text-slate-900 mt-1 block">{loan.nextDueDate}</span>
          </div>
        </div>

        {/* Visual Repayment Progress Bar (Section 42 requirement) */}
        <div className="p-4 bg-white border-t border-slate-100 space-y-1.5">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-600">Repayment Completion</span>
            <span className="text-indigo-700">{percentRepaid}% Repaid ({loan.paidInstallments}/{loan.totalInstallments} EMIs)</span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-emerald-500 to-indigo-600 rounded-full transition-all duration-500"
              style={{ width: `${percentRepaid}%` }}
            />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-900">This loan, in order</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          {[
            ['Applied', loan.applicationNumber || 'Application'],
            ['Disbursed', loan.disbursementDate || 'Waiting'],
            ['EMI', `${loan.paidInstallments || 0}/${loan.totalInstallments || loan.schedule?.length || 0} paid`],
            ['Slip & cash', loanCollections.length ? `${loanCollections.length} collection(s)` : 'No collection yet'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-slate-500">{label}</div>
              <div className="font-semibold text-slate-900 mt-1">{value}</div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-900">Field Officer</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          <p className="text-xs text-slate-500">
            Assigned FO: <span className="font-semibold text-slate-800">{loan.fieldOfficerName || 'Not assigned'}</span>
            {loan.branchName ? ` • ${loan.branchName}` : ''}
          </p>
          {canAssignFo ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1 space-y-1.5">
                <ApnaSelect
                  value={selectedFoId}
                  options={foOptions}
                  placeholder="Select field officer in this branch"
                  searchable
                  onChange={setSelectedFoId}
                />
              </div>
              <Button
                type="button"
                size="sm"
                className="h-9"
                disabled={savingFo || !selectedFoId || selectedFoId === loan.fieldOfficerId}
                onClick={async () => {
                  const id = loan.loanCode || loan.applicationNumber || loanCode
                  if (!id || !selectedFoId) return
                  setSavingFo(true)
                  try {
                    const updated = await api.loans.assignFieldOfficer(id, selectedFoId)
                    setFetchedLoan((prev) => ({ ...(prev || loan), ...updated }))
                    toast.success('Field officer updated')
                  } catch (err: any) {
                    toast.error(err?.message || 'Could not assign field officer')
                  } finally {
                    setSavingFo(false)
                  }
                }}
              >
                {savingFo ? 'Saving...' : 'Save FO'}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="schedule" className="w-full">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <TabsList className={sectionTabListClass}>
            <TabsTrigger className={sectionTabClass} value="schedule">Complete EMI Schedule ({loan.schedule?.length || 0})</TabsTrigger>
            <TabsTrigger className={sectionTabClass} value="collections">Collection Records ({loanCollections.length})</TabsTrigger>
            <TabsTrigger className={sectionTabClass} value="disbursement">Disbursement Info</TabsTrigger>
            <TabsTrigger className={sectionTabClass} value="activity">Loan Activity Log</TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Complete EMI Schedule Table (Section 25) */}
        <TabsContent value="schedule" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900">
                {schedulePreview ? 'Planned EMI schedule' : 'EMI schedule'}
              </CardTitle>
              {schedulePreview && (
                <p className="text-xs text-slate-500">
                  This loan is not disbursed yet. Each row is when a payment will be due. Paid amounts stay zero until collection starts.
                </p>
              )}
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto w-full">
                <table className="w-full text-xs text-left min-w-237.5">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase font-semibold">
                    <tr>
                      <th className="p-3 whitespace-nowrap">#</th>
                      <th className="p-3 whitespace-nowrap">Due Date</th>
                      <th className="p-3 whitespace-nowrap">Principal</th>
                      <th className="p-3 whitespace-nowrap">Interest</th>
                      <th className="p-3 whitespace-nowrap">Total Due</th>
                      <th className="p-3 whitespace-nowrap">Paid Amount</th>
                      <th className="p-3 whitespace-nowrap">Pending Amount</th>
                      <th className="p-3 whitespace-nowrap">Status</th>
                      <th className="p-3 whitespace-nowrap">Payment Date</th>
                      <th className="p-3 whitespace-nowrap">Receipt</th>
                      <th className="p-3 whitespace-nowrap text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(loan.schedule || []).map((item) => {
                      const canCollect =
                        !schedulePreview &&
                        ['DUE', 'OVERDUE', 'PARTIAL', 'UPCOMING'].includes(item.status) &&
                        Number(item.pendingAmount || 0) > 0
                      return (
                      <tr
                        key={item.installmentNumber}
                        className={`hover:bg-slate-50 transition-colors ${item.status === 'OVERDUE'
                          ? 'bg-rose-50/40'
                          : item.status === 'DUE'
                            ? 'bg-amber-50/30'
                            : ''
                          }`}
                      >
                        <td className="p-3 font-bold text-slate-800 whitespace-nowrap">
                          {item.installmentNumber}
                        </td>
                        <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                          {item.dueDate}
                        </td>
                        <td className="p-3 text-slate-600 whitespace-nowrap">{formatINR(item.principal)}</td>
                        <td className="p-3 text-slate-600 whitespace-nowrap">{formatINR(item.interest)}</td>
                        <td className="p-3 font-bold text-slate-900 whitespace-nowrap">{formatINR(item.totalDue)}</td>
                        <td className="p-3 font-bold text-emerald-700 whitespace-nowrap">{formatINR(item.paidAmount)}</td>
                        <td className="p-3 font-bold text-amber-700 whitespace-nowrap">{formatINR(item.pendingAmount)}</td>
                        <td className="p-3 whitespace-nowrap">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="p-3 text-slate-500 whitespace-nowrap">{item.paymentDate || '-'}</td>
                        <td className="p-3 whitespace-nowrap">
                          {item.receiptNumber ? (
                            <button
                              type="button"
                              className="font-mono text-indigo-700 font-semibold whitespace-nowrap hover:underline"
                              onClick={() => {
                                const slip = receipts.find((r) => r.receiptNumber === item.receiptNumber)
                                if (!slip) return
                                setActiveReceipt(slip)
                                setReceiptModalOpen(true)
                              }}
                            >
                              {item.receiptNumber}
                            </button>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap text-right">
                          {canCollect ? (
                            <Button
                              type="button"
                              size="sm"
                              className="h-7 text-[11px] gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={() => {
                                setCollectTarget({
                                  loanCode: loan.loanCode,
                                  customerName: loan.customerName,
                                  customerId: loan.customerId,
                                  centreName: loan.centreName,
                                  groupName: loan.groupName,
                                  installmentNumber: item.installmentNumber,
                                  dueAmount: item.totalDue,
                                  pendingAmount: item.pendingAmount,
                                })
                                setCollectModalOpen(true)
                              }}
                            >
                              <HandCoins className="size-3.5" />
                              Collect
                            </Button>
                          ) : (
                            <span className="text-slate-300 text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {(loan.schedule || []).length === 0 && (
                <p className="px-4 py-3 text-sm text-slate-500">No EMI schedule yet. It is created when the loan is disbursed.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Collections against this loan */}
        <TabsContent value="collections" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900">
                Payment Collections Received
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-slate-100">
              {loanCollections.length > 0 ? (
                loanCollections.map((c) => (
                  <div key={c.id} className="p-4 flex items-center justify-between text-xs hover:bg-slate-50">
                    <div>
                      <span className="font-mono font-bold text-slate-900 block">{c.collectionId}</span>
                      <span className="text-slate-500">
                        Date: {c.collectionDate} • Installment #{c.installmentNumber} • Collected by: {c.collectedByName}
                      </span>
                    </div>
                    <div className="text-right space-y-1">
                      <span className="font-bold text-emerald-700 text-sm block">
                        {formatINR(c.amountReceived)}
                      </span>
                      <span className="text-[11px] text-slate-500 uppercase">{c.paymentMode} {c.utrNumber ? `(${c.utrNumber})` : ''}</span>
                      {c.receiptNumber && (
                        <button
                          type="button"
                          className="block text-indigo-700 font-mono hover:underline"
                          onClick={() => {
                            const slip = receipts.find((r) => r.receiptNumber === c.receiptNumber)
                            if (!slip) return
                            setActiveReceipt(slip)
                            setReceiptModalOpen(true)
                          }}
                        >
                          {c.receiptNumber}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-slate-500">No collections on this loan yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Disbursement */}
        <TabsContent value="disbursement" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900">
                Disbursement Record
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 block">Disbursement Reference</span>
                <span className="font-bold text-indigo-700 font-mono text-sm block mt-1">
                  {loanDisbursement?.disbursementId || 'Not disbursed yet'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 block">Disbursement Mode</span>
                <span className="font-bold text-slate-900 text-sm block mt-1">
                  {loanDisbursement?.paymentMode || '—'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 block">Bank Transaction UTR</span>
                <span className="font-bold text-slate-900 font-mono text-sm block mt-1">
                  {loanDisbursement?.utrNumber || '—'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 block">Date & Time</span>
                <span className="font-bold text-slate-900 text-sm block mt-1">
                  {loanDisbursement?.date || loan.disbursementDate} {loanDisbursement?.time}
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Activity Log */}
        <TabsContent value="activity" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900">
                Audit Trail for Loan
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 text-xs">
              {loanAudits.length > 0 ? (
                loanAudits.map((a) => (
                  <div key={a.id} className="py-2.5 flex justify-between">
                    <div>
                      <span className="font-semibold text-slate-800">{a.action}</span>
                      <p className="text-slate-500">{a.remarks}</p>
                    </div>
                    <span className="text-slate-400 text-[11px]">{a.date} {a.time}</span>
                  </div>
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-slate-500">No activity on this loan yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ReceiptModal
        receipt={activeReceipt}
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
      />

      <CollectEmiModal
        open={collectModalOpen}
        onOpenChange={setCollectModalOpen}
        target={collectTarget}
        collectEMI={collectEMI}
        checkDuplicateUTR={checkDuplicateUTR}
        onCollected={async () => {
          if (!loan?.loanCode) return
          try {
            const refreshed = await api.loans.getLoanById(loan.loanCode)
            if (refreshed) {
              setFetchedLoan({ ...refreshed, id: refreshed.loanCode || refreshed.id })
            }
          } catch {
            /* store already updated activeLoans via collectEMI */
          }
        }}
      />
    </div>
  )
}
