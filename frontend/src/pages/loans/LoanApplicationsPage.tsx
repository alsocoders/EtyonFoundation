import React, { useState, useEffect } from 'react'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  BulkActionItem,
  ConfirmDialog,
  PanelFormDialog,
  ApnaSelect,
  PanelRowActions,
  useServerTable,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { LoanApplication, CollectionFrequency, InterestType } from '@/types'
import { formatINR, formatDate } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, CheckCircle, ShieldAlert, ArrowRight, FileText, XCircle, Check, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { hierarchyFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'

export const LoanApplicationsPage: React.FC = () => {
  usePageData(['customers', 'branches', 'centres', 'settings'])
  const {
    customers,
    branches,
    centres,
    currentUser,
    createLoanApplication,
    foVerifyLoan,
    bmApproveLoan,
    bmRejectLoan,
    checkDuplicateUTR,
    currentRole,
  } = useStore()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const statusQuery = searchParams.get('status') || ''

  const {
    data: applicationItems,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<LoanApplication>({
    fetchFn: api.loans.getApplications,
    defaultLimit: 10,
    extraParams: statusQuery ? { status: statusQuery } : {},
    dependencies: [statusQuery],
    transform: (a: any) => ({
      ...a,
      id: a.applicationNumber || (a._id ? String(a._id) : a.id),
    }),
  })

  const [modalOpen, setModalOpen] = useState(false)

  // Confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [disburseOpen, setDisburseOpen] = useState(false)
  const [disburseApp, setDisburseApp] = useState<LoanApplication | null>(null)
  const [payMode, setPayMode] = useState('NEFT')
  const [payRef, setPayRef] = useState('')
  const [payNote, setPayNote] = useState('')
  const [disburseConfirm, setDisburseConfirm] = useState(false)
  const [confirmDetails, setConfirmDetails] = useState<{
    title: string
    description: string
    confirmLabel?: string
    action: () => void
    destructive?: boolean
  }>({
    title: '',
    description: '',
    action: () => {},
  })

  // Dynamic Loan Products from Product Master
  const [activeProducts, setActiveProducts] = useState<any[]>([])
  const [applyBranch, setApplyBranch] = useState('')
  const [applyCentre, setApplyCentre] = useState('')
  const [applyGroup, setApplyGroup] = useState('')
  const [applyCentres, setApplyCentres] = useState<any[]>([])
  const [applyGroups, setApplyGroups] = useState<any[]>([])
  const [applyCustomers, setApplyCustomers] = useState<any[]>([])

  // New Loan Form State
  const [formData, setFormData] = useState({
    customerId: '',
    loanProductId: '',
    requestedAmount: 35000,
    interestRate: 22,
    interestType: 'FLAT' as InterestType,
    tenureMonths: 12,
    frequency: 'WEEKLY' as CollectionFrequency,
    purpose: '',
  })

  useEffect(() => {
    api.products
      .getAll({ status: 'ACTIVE', limit: 200, paginate: 'false' })
      .then((data) => {
        const items = Array.isArray(data) ? data : data?.items || []
        if (items.length === 0) return
        setActiveProducts(items)
        const first = items[0]
        setFormData((prev) => ({
          ...prev,
          loanProductId: prev.loanProductId || first.productId || first.id || first._id,
          requestedAmount: first.minAmount || 35000,
          interestRate: first.interestRate ?? 22,
          interestType: (first.interestMethod as InterestType) || 'FLAT',
          tenureMonths: first.defaultTenure
            ? Math.min(36, Math.max(3, Math.round(first.defaultTenure / 4)))
            : 12,
          frequency: (first.supportedFrequencies?.[0] as CollectionFrequency) || 'WEEKLY',
        }))
      })
      .catch(() => setActiveProducts([]))
  }, [])

  useEffect(() => {
    if (!applyBranch) {
      setApplyCentres([])
      return
    }
    api.centres.getAll({ branchId: applyBranch, limit: 200 }).then((result) => {
      setApplyCentres(Array.isArray(result) ? result : result?.items || [])
    }).catch(() => setApplyCentres([]))
  }, [applyBranch])

  useEffect(() => {
    if (!applyCentre) {
      setApplyGroups([])
      return
    }
    api.groups.getAll({ centreId: applyCentre, limit: 200 }).then((result) => {
      setApplyGroups(Array.isArray(result) ? result : result?.items || [])
    }).catch(() => setApplyGroups([]))
  }, [applyCentre])

  useEffect(() => {
    if (!applyGroup) {
      setApplyCustomers([])
      return
    }
    api.customers.getAll({ groupId: applyGroup, limit: 200 }).then((result) => {
      const rows = Array.isArray(result) ? result : result?.items || []
      setApplyCustomers(rows)
    }).catch(() => setApplyCustomers([]))
  }, [applyGroup])

  // Real-time calculations
  const calculateEstimate = () => {
    const p = Number(formData.requestedAmount) || 0
    const r = Number(formData.interestRate) || 20
    const t = Number(formData.tenureMonths) || 12
    let installments = 0

    if (formData.frequency === 'WEEKLY') {
      installments = Math.round((t / 12) * 52)
    } else if (formData.frequency === 'HALF_MONTHLY') {
      installments = Math.round((t / 12) * 24)
    } else {
      installments = t
    }

    let interest = 0
    let total = 0
    let emi = 0

    if (formData.interestType === 'FLAT') {
      interest = Math.round(p * (r / 100) * (t / 12))
      total = p + interest
      emi = Math.round(total / (installments || 1))
    } else {
      const mr = r / 100 / 12
      const emiMonthly = (p * mr * Math.pow(1 + mr, t)) / (Math.pow(1 + mr, t) - 1)
      total = Math.round(emiMonthly * t)
      interest = total - p
      emi = Math.round(total / (installments || 1))
    }

    return { installments, interest, total, emi }
  }

  const est = calculateEstimate()

  const handleProductSelect = (prodId: string) => {
    const prod = activeProducts.find((p) => (p.productId || p._id) === prodId)
    if (prod) {
      const tenureM = prod.defaultTenure
        ? (prod.defaultTenure > 24 ? Math.round(prod.defaultTenure / 4) : prod.defaultTenure)
        : 12

      setFormData((prev) => ({
        ...prev,
        loanProductId: prod.productId || prod.id || prodId,
        requestedAmount: Math.min(prod.maxAmount || 100000, Math.max(prod.minAmount || 5000, prev.requestedAmount)),
        interestRate: prod.interestRate ?? prod.defaultInterestRate ?? 22,
        interestType: (prod.interestMethod as InterestType) || 'FLAT',
        tenureMonths: Math.max(3, Math.min(36, tenureM)),
        frequency: (prod.supportedFrequencies?.[0] as CollectionFrequency) || prev.frequency,
      }))
    }
  }

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault()

    const selectedCust = customers.find((c) => c.id === formData.customerId)
    if (!selectedCust) {
      toast.error('Please select an active customer')
      return
    }

    if (selectedCust.kycStatus !== 'VERIFIED') {
      toast.error(`Cannot create loan: Customer KYC is ${selectedCust.kycStatus}. Complete KYC first.`)
      return
    }

    const selectedProd = activeProducts.find((p) => (p.productId || p.id || p._id) === formData.loanProductId)
    if (!selectedProd) {
      toast.error('Select an active system loan product')
      return
    }
    const amount = Number(formData.requestedAmount)
    if (amount < selectedProd.minAmount || amount > selectedProd.maxAmount) {
      toast.error(`Amount must be between ₹${selectedProd.minAmount} and ₹${selectedProd.maxAmount} for this product`)
      return
    }
    if (!selectedProd.supportedFrequencies?.includes(formData.frequency)) {
      toast.error('This product does not allow the selected collection frequency')
      return
    }

    try {
      await createLoanApplication({
        customerId: selectedCust.customerId || selectedCust.id,
        productId: selectedProd.productId || selectedProd.id,
        requestedAmount: amount,
        interestRate: Number(selectedProd.interestRate),
        interestType: selectedProd.interestMethod || formData.interestType,
        tenureMonths: Number(formData.tenureMonths),
        frequency: formData.frequency,
        loanProduct: selectedProd.name,
        purpose: formData.purpose,
      })
    } catch (err: any) {
      toast.error(err?.message || 'Loan application was not saved')
      return
    }

    refetch()
    toast.success('Loan application submitted for field officer verification!')
    setModalOpen(false)
  }

  const columns: DataTableColumn<LoanApplication>[] = [
    {
      header: 'App ID',
      accessorKey: 'applicationNumber',
      cell: (row) => (
        <button
          type="button"
          className="font-mono font-bold text-indigo-700 text-xs whitespace-nowrap hover:underline"
          onClick={() => navigate(`/loans/details/${row.applicationNumber}`)}
        >
          {row.applicationNumber}
        </button>
      ),
    },
    {
      header: 'Customer & Centre',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <button
            type="button"
            className="font-bold text-indigo-700 text-xs whitespace-nowrap hover:underline"
            onClick={() => row.customerId && navigate(`/customers/profile/${row.customerId}`)}
          >
            {row.customerName}
          </button>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">
            {row.centreName} • {row.groupName}
          </div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || '—'}
        </span>
      ),
    },
    {
      header: 'Requested Amount',
      accessorKey: 'requestedAmount',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-slate-900 text-xs">{formatINR(row.requestedAmount)}</div>
          <div className="text-[11px] text-slate-500 font-medium">
            {row.tenureMonths} mos @ {row.interestRate}% ({row.interestType})
          </div>
        </div>
      ),
    },
    {
      header: 'Est. EMI & Freq',
      cell: (row) => {
        const estEMI = Math.round(
          (row.requestedAmount * (1 + (row.interestRate / 100) * (row.tenureMonths / 12))) /
          (row.frequency === 'WEEKLY' ? Math.round((row.tenureMonths / 12) * 52) : row.tenureMonths)
        )
        return (
          <div className="whitespace-nowrap">
            <div className="font-semibold text-emerald-700 text-xs">{formatINR(estEMI)}</div>
            <div className="text-[11px] text-slate-500 capitalize">{row.frequency.toLowerCase()}</div>
          </div>
        )
      },
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Date',
      accessorKey: 'applicationDate',
      cell: (row) => <span className="text-xs text-slate-500 whitespace-nowrap">{formatDate(row.applicationDate)}</span>,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            detailHref={`/loans/details/${row.applicationNumber}`}
            extraActions={[
              ...(row.status === 'APPLIED' && (currentRole === 'FIELD_OFFICER' || currentRole === 'SUPER_ADMIN')
                ? [
                    {
                      label: 'FO Verify Loan',
                      icon: Check,
                      onClick: () => {
                        setConfirmDetails({
                          title: `Verify Loan ${row.applicationNumber}?`,
                          description: `Confirm that field inspection & member eligibility for ${row.customerName} has been performed. This advances the application to Branch Manager Approval.`,
                          confirmLabel: 'Confirm Field Verification',
                          action: async () => {
                            await foVerifyLoan(row.id)
                            refetch()
                          },
                        })
                        setConfirmOpen(true)
                      },
                    },
                  ]
                : []),
              ...((row.status === 'BM_APPROVED' || row.status === 'READY_FOR_DISBURSEMENT') &&
              (currentRole === 'ACCOUNTANT' || currentRole === 'SUPER_ADMIN')
                ? [
                    {
                      label: 'Disburse',
                      icon: Check,
                      onClick: () => {
                        setDisburseApp(row)
                        setPayMode('NEFT')
                        setPayRef('')
                        setPayNote('')
                        setDisburseOpen(true)
                      },
                    },
                  ]
                : []),
              ...(row.status === 'FO_VERIFIED' && (currentRole === 'BRANCH_MANAGER' || currentRole === 'SUPER_ADMIN')
                ? [
                    {
                      label: 'BM Approve Loan',
                      icon: Check,
                      onClick: () => {
                        setConfirmDetails({
                          title: `Approve Loan ${row.applicationNumber}?`,
                          description: `Approve loan of ${formatINR(row.requestedAmount)} for ${row.customerName}. It will be moved to Disbursement Queue.`,
                          confirmLabel: 'Approve Application',
                          action: async () => {
                            await bmApproveLoan(row.id, 'Approved by BM')
                            refetch()
                          },
                        })
                        setConfirmOpen(true)
                      },
                    },
                    {
                      label: 'BM Reject Loan',
                      icon: XCircle,
                      destructive: true,
                      onClick: () => {
                        setConfirmDetails({
                          title: `Reject Loan ${row.applicationNumber}?`,
                          description: `Are you sure you want to reject the loan application for ${row.customerName}?`,
                          confirmLabel: 'Reject Application',
                          destructive: true,
                          action: async () => {
                            await bmRejectLoan(row.id, 'Credit policy mismatch')
                            refetch()
                          },
                        })
                        setConfirmOpen(true)
                      },
                    },
                  ]
                : []),
            ]}
          />
        </div>
      ),
    },
  ]

  // Configurable filters for PanelDataTable
  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches, { customer: true }),
    fieldOfficerFilter(),
    {
      key: 'status',
      label: 'Status',
      defaultValue: statusQuery || undefined,
      options: [
        { value: 'APPLIED', label: 'Applied' },
        { value: 'FO_VERIFIED', label: 'Verified' },
        { value: 'BM_APPROVED,READY_FOR_DISBURSEMENT', label: 'Approved' },
        { value: 'DISBURSED', label: 'Disbursed' },
        { value: 'REJECTED', label: 'Rejected' },
      ],
    },
    {
      key: 'frequency',
      label: 'Repayment',
      options: [
        { value: 'WEEKLY', label: 'Weekly' },
        { value: 'HALF_MONTHLY', label: 'Half-Monthly' },
        { value: 'MONTHLY', label: 'Monthly' },
      ],
    },
  ]

  // Bulk actions for PanelDataTable
  const bulkActions: BulkActionItem<LoanApplication>[] = [
    {
      id: 'bulk-approve',
      label: 'Bulk Approve (BM)',
      icon: CheckCircle,
      disabled: currentRole !== 'BRANCH_MANAGER' && currentRole !== 'SUPER_ADMIN',
      onSelect: (selectedRows) => {
        const eligible = selectedRows.filter((r) => r.status === 'FO_VERIFIED')
        if (!eligible.length) {
          toast.error('None of the selected applications are at FO_VERIFIED stage')
          return
        }
        setConfirmDetails({
          title: `Bulk Approve ${eligible.length} Loans?`,
          description: `You are approving ${eligible.length} loans. They will immediately move to the Disbursement Queue.`,
          confirmLabel: 'Approve All Eligible',
          action: async () => {
            for (const r of eligible) {
              await bmApproveLoan(r.id, 'Bulk approved by Branch Manager')
            }
            refetch()
            toast.success(`${eligible.length} loans approved successfully!`)
          },
        })
        setConfirmOpen(true)
      },
    },
  ]

  const customerOptions = applyCustomers.map((c) => ({
    value: c.customerId || c.id,
    label: c.fullName,
  }))

  const productOptions = activeProducts.map((p) => ({
    value: p.productId || p.id || p._id,
    label: `${p.name} (₹${(p.minAmount || 5000).toLocaleString('en-IN')} - ₹${(p.maxAmount || 100000).toLocaleString('en-IN')} @ ${p.interestRate ?? p.defaultInterestRate ?? 22}%)`,
  }))

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Loans"
        description="Filter by branch, centre, group and customer"
        data={applicationItems}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        columns={columns}
        searchPlaceholder="Search by customer name, application no, centre, group..."
        searchFields={['customerName', 'applicationNumber', 'centreName', 'groupName', 'purpose']}
        filters={filters}
        onAdd={() => setModalOpen(true)}
        addLabel="New loan"
        bulkActions={bulkActions}
        exportFilename="etyon_loan_applications"
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmDetails.title}
        description={confirmDetails.description}
        confirmLabel={confirmDetails.confirmLabel || 'Confirm'}
        destructive={confirmDetails.destructive}
        onConfirm={confirmDetails.action}
      />

      <PanelFormDialog
        open={disburseOpen}
        onOpenChange={setDisburseOpen}
        size="md"
        title="Disburse"
        description="Pay this approved loan and save the reference."
        submitLabel="Continue"
        cancelLabel="Cancel"
        onSubmit={(e) => {
          e.preventDefault()
          if (!disburseApp) return
          if (payMode !== 'CASH' && payMode !== 'CHEQUE' && !payRef.trim()) {
            toast.error('Enter the bank reference')
            return
          }
          if (payRef.trim() && checkDuplicateUTR(payRef.trim())) {
            toast.error('This reference is already used')
            return
          }
          setDisburseConfirm(true)
        }}
      >
        {disburseApp && (
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Customer</span>
                <span>{disburseApp.customerName}</span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-slate-500">Amount</span>
                <span className="font-medium">{formatINR(disburseApp.requestedAmount)}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Payment</Label>
              <ApnaSelect
                value={payMode}
                onChange={setPayMode}
                options={[
                  { value: 'NEFT', label: 'NEFT' },
                  { value: 'RTGS', label: 'RTGS' },
                  { value: 'IMPS', label: 'IMPS' },
                  { value: 'CHEQUE', label: 'Cheque' },
                  { value: 'CASH', label: 'Cash' },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Reference</Label>
              <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="UTR or cheque number" />
            </div>
            <div className="space-y-1.5">
              <Label>Note</Label>
              <Input value={payNote} onChange={(e) => setPayNote(e.target.value)} />
            </div>
          </div>
        )}
      </PanelFormDialog>

      <ConfirmDialog
        open={disburseConfirm}
        onOpenChange={setDisburseConfirm}
        title="Pay this loan?"
        description={disburseApp ? `${formatINR(disburseApp.requestedAmount)} to ${disburseApp.customerName}` : ''}
        confirmLabel="Disburse"
        onConfirm={async () => {
          if (!disburseApp) return
          const result = await api.loans.disburse({
            appId: disburseApp.applicationNumber || disburseApp.id,
            paymentMode: payMode,
            utrNumber: payRef.trim() || `CASH-${Date.now()}`,
            remarks: payNote,
          })
          toast.success(`Paid. Loan ${result.loan?.loanCode || ''} is active`)
          setDisburseConfirm(false)
          setDisburseOpen(false)
          setDisburseApp(null)
          refetch()
        }}
      />

      {/* New Loan Application Modal using PanelFormDialog (Fixed Header, Scrollable Body, Fixed Footer) */}
      <PanelFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        size="2xl"
        title="New loan"
        description="Choose branch, centre, group and customer. Amount and interest come from the product."
        onSubmit={handleCreateApplication}
        submitLabel="Save"
        cancelLabel="Cancel"
      >
        <div className="space-y-4">
          {/* Customer Selection using ApnaSelect */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Branch</Label>
              <ApnaSelect
                value={applyBranch}
                onChange={(val) => {
                  setApplyBranch(val)
                  setApplyCentre('')
                  setApplyGroup('')
                  setFormData((p) => ({ ...p, customerId: '' }))
                }}
                options={branches.map((b) => ({ value: (b as any).branchId || b.id, label: b.name }))}
                placeholder="Branch"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Centre</Label>
              <ApnaSelect
                value={applyCentre}
                disabled={!applyBranch}
                onChange={(val) => {
                  setApplyCentre(val)
                  setApplyGroup('')
                  setFormData((p) => ({ ...p, customerId: '' }))
                }}
                options={applyCentres.map((c) => ({ value: c.centreId || c.id, label: c.name }))}
                placeholder={applyBranch ? 'Centre' : 'Select branch first'}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Group</Label>
              <ApnaSelect
                value={applyGroup}
                disabled={!applyCentre}
                onChange={(val) => {
                  setApplyGroup(val)
                  setFormData((p) => ({ ...p, customerId: '' }))
                }}
                options={applyGroups.map((g) => ({ value: g.groupId || g.id, label: g.name }))}
                placeholder={applyCentre ? 'Group' : 'Select centre first'}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Customer</Label>
              <ApnaSelect
                value={formData.customerId}
                disabled={!applyGroup}
                onChange={(val) => setFormData((p) => ({ ...p, customerId: val }))}
                options={customerOptions}
                searchable
                placeholder={applyGroup ? 'Customer' : 'Select group first'}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Product</Label>
            <ApnaSelect
              value={formData.loanProductId}
              onChange={(val) => handleProductSelect(val)}
              options={productOptions}
              searchable={productOptions.length > 5}
              placeholder={
                productOptions.length === 0
                  ? 'No active products — create one under Products'
                  : 'Select product'
              }
            />
          </div>

          {/* Amount and Tenure */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-amount">Amount</Label>
              <Input
                id="req-amount"
                type="number"
                value={formData.requestedAmount}
                onChange={(e) => setFormData((p) => ({ ...p, requestedAmount: Number(e.target.value) }))}
                min={activeProducts.find((p) => (p.productId || p._id) === formData.loanProductId)?.minAmount || 1000}
                max={activeProducts.find((p) => (p.productId || p._id) === formData.loanProductId)?.maxAmount || 500000}
                step={1000}
                required
                className="bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tenure">Tenure (months)</Label>
              <Input
                id="tenure"
                type="number"
                value={formData.tenureMonths}
                readOnly
                className="bg-slate-50"
              />
            </div>
          </div>

          {/* Frequency, Interest Method & Annual Rate in clean 1/3 columns */}
          <div className="space-y-1.5">
            <Label>Repayment</Label>
            <ApnaSelect
              value={formData.frequency}
              onChange={(val) => setFormData((p) => ({ ...p, frequency: val as CollectionFrequency }))}
              options={(
                activeProducts.find((p) => (p.productId || p._id) === formData.loanProductId)?.supportedFrequencies ||
                ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY']
              ).map((freq: string) => ({
                value: freq,
                label: freq === 'HALF_MONTHLY' ? 'Half-monthly' : freq === 'WEEKLY' ? 'Weekly' : 'Monthly',
              }))}
            />
          </div>

          <div className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Rate</span>
              <span>{formData.interestRate}% {formData.interestType === 'REDUCING' ? 'reducing' : 'flat'}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Interest</span>
              <span>{formatINR(est.interest)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Total</span>
              <span>{formatINR(est.total)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 py-1 font-semibold">
              <span>EMI</span>
              <span>{formatINR(est.emi)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="purpose">Purpose</Label>
            <Input
              id="purpose"
              value={formData.purpose}
              onChange={(e) => setFormData((p) => ({ ...p, purpose: e.target.value }))}
              placeholder="e.g. Tailoring shop expansion, dairy cattle purchase, grocery stock"
              required
              className="bg-white"
            />
          </div>
        </div>
      </PanelFormDialog>

    </div>
  )
}

export default LoanApplicationsPage
