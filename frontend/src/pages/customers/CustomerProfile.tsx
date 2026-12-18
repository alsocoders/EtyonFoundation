import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ReceiptModal } from '@/components/common/ReceiptModal'
import { formatINR, formatDate } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import {
  User,
  Phone,
  Building,
  CreditCard,
  Receipt as ReceiptIcon,
  ShieldCheck,
  FileText,
  Clock,
  ArrowLeft,
  UploadCloud,
  Eye,
  CheckCircle2,
  XCircle,
  Pencil,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

function RecordEmpty({ title }: { title: string }) {
  return <p className="px-4 py-3 text-sm text-slate-500">{title}</p>
}

function shown(value?: string | number | null) {
  if (value === undefined || value === null || String(value).trim() === '') return 'Not added'
  return String(value)
}
import { Receipt, Customer, CustomerDocument, LoanApplication, LoanMaster } from '@/types'
import {
  MediaLibraryModal,
  MediaPreviewDialog,
  MediaItem,
  ConfirmDialog,
  EditCustomerModal,
} from '@/components/common'
import { CustomerProfileSkeleton, ListRowsSkeleton } from '@/components/common/PageSkeletons'

export const CustomerProfile: React.FC = () => {
  const pageReady = usePageData(['customers', 'branches', 'centres', 'loans', 'collections', 'audit'])
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    customers,
    collections,
    receipts,
    auditLogs,
    verifyKYC,
    deleteCustomer,
    updateCustomer,
    currentUser,
    currentRole,
  } = useStore()

  const [fetchedCustomer, setFetchedCustomer] = useState<Customer | null>(null)
  const [customerLookup, setCustomerLookup] = useState<'pending' | 'missing'>('pending')
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [photoOk, setPhotoOk] = useState(true)

  const customer =
    customers.find(
      (c) => c.customerId === id || c.id === id || (c as any)._id === id
    ) || fetchedCustomer

  useEffect(() => {
    setPhotoOk(true)
  }, [id])

  useEffect(() => {
    if (customer) return
    if (!id || id === 'undefined') {
      setCustomerLookup('missing')
      return
    }
    let cancelled = false
    setCustomerLookup('pending')
    api.customers
      .getById(id)
      .then((res) => {
        if (cancelled) return
        if (res) setFetchedCustomer(res)
        else setCustomerLookup('missing')
      })
      .catch(() => {
        if (!cancelled) setCustomerLookup('missing')
      })
    return () => {
      cancelled = true
    }
  }, [id, customer])
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)

  // Media Library & Preview states
  const [mediaModalOpen, setMediaModalOpen] = useState(false)
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null)

  // Confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    title: string
    description: string
    action: () => void
    destructive?: boolean
  }>({
    title: '',
    description: '',
    action: () => {},
  })
  const [profileApps, setProfileApps] = useState<LoanApplication[]>([])
  const [profileLoans, setProfileLoans] = useState<LoanMaster[]>([])
  const [loansLoaded, setLoansLoaded] = useState(false)

  useEffect(() => {
    const customerId = customer?.customerId
    if (!customerId) return
    let cancelled = false
    setLoansLoaded(false)
    const mine = (row: { customerId?: string }) => row.customerId === customerId
    Promise.all([
      api.loans.getApplications({ search: customerId, customerId, limit: 100 }),
      api.loans.getActive({ search: customerId, customerId, limit: 100 }),
    ])
      .then(([appsRes, loansRes]) => {
        if (cancelled) return
        setProfileApps((appsRes?.items || []).filter(mine))
        setProfileLoans((loansRes?.items || []).filter(mine))
      })
      .catch(() => {
        if (!cancelled) {
          setProfileApps([])
          setProfileLoans([])
        }
      })
      .finally(() => {
        if (!cancelled) setLoansLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [customer?.customerId])

  if (!customer && customerLookup === 'pending') {
    return <CustomerProfileSkeleton />
  }

  if (!customer) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Customer Not Found</h3>
        <p className="text-xs text-slate-500">
          The requested customer record does not exist in the foundation registry.
        </p>
        <Button onClick={() => navigate('/customers')}>Back to Customers</Button>
      </div>
    )
  }

  // Related data
  const loanByApplication = new Map(profileLoans.map((loan) => [loan.applicationNumber, loan]))
  const seenLoanCodes = new Set<string>()
  const customerLoanRows = [
    ...profileApps.map((app) => {
      const loan = loanByApplication.get(app.applicationNumber)
      if (loan) seenLoanCodes.add(loan.loanCode)
      return {
        key: loan?.loanCode || app.applicationNumber,
        code: loan?.loanCode || app.applicationNumber,
        href: `/loans/details/${loan?.loanCode || app.applicationNumber}`,
        product: loan?.loanProduct || app.loanProduct,
        frequency: loan?.frequency || app.frequency,
        amount: loan?.loanAmount || app.requestedAmount,
        status: loan?.status || app.status,
        note: loan
          ? `Paid ${loan.paidInstallments || 0}/${loan.totalInstallments || 0} · Due ${formatINR(loan.outstanding || 0)}`
          : 'Not paid out yet',
      }
    }),
    ...profileLoans
      .filter((loan) => !seenLoanCodes.has(loan.loanCode))
      .map((loan) => ({
        key: loan.loanCode,
        code: loan.loanCode,
        href: `/loans/details/${loan.loanCode}`,
        product: loan.loanProduct,
        frequency: loan.frequency,
        amount: loan.loanAmount,
        status: loan.status,
        note: `Paid ${loan.paidInstallments || 0}/${loan.totalInstallments || 0} · Due ${formatINR(loan.outstanding || 0)}`,
      })),
  ]
  const customerCollections = collections.filter((c) => c.customerId === customer.customerId)
  const customerReceipts = receipts.filter((r) => r.customerId === customer.customerId)
  const customerAudits = auditLogs.filter(
    (a) => a.recordId === customer.customerId || a.recordId === customer.id
  )

  const handleVerifyKYC = async (status: 'VERIFIED' | 'REJECTED') => {
    try {
      await verifyKYC(customer.customerId || customer.id, status, `Verified by ${currentRole}`)
      toast.success(`Customer KYC marked as ${status}`)
    } catch (err: any) {
      toast.error(err?.message || 'KYC update was not saved')
    }
  }

  const initials = customer.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="space-y-4">
      <Tabs defaultValue="overview" className="w-full space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/customers')}
            className="h-8 shrink-0 gap-1 px-2 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
            {customer.photoUrl && photoOk ? (
              <img
                src={customer.photoUrl}
                alt=""
                className="size-full object-cover"
                onError={() => setPhotoOk(false)}
              />
            ) : (
              initials || 'C'
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-semibold text-slate-900">{customer.fullName}</h2>
              <StatusBadge status={customer.status} />
              <StatusBadge status={customer.kycStatus} />
            </div>
            <p className="truncate text-xs text-slate-500">
              <span className="font-mono text-slate-700">{customer.customerId}</span>
              {' · '}
              {customer.mobileNumber}
              {customer.centreName ? ` · ${customer.centreName}` : ''}
            </p>
          </div>
        </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              {(currentRole === 'SUPER_ADMIN' || currentRole === 'BRANCH_MANAGER') && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    onClick={() => setEditModalOpen(true)}
                  >
                    <Pencil className="h-3.5 w-3.5 text-blue-600" />
                    Edit Details
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300 cursor-pointer"
                    onClick={() => {
                      setConfirmAction({
                        title: `Delete Customer ${customer.fullName}?`,
                        description: `Are you sure you want to permanently delete customer ${customer.customerId}? All running active loans must be closed first.`,
                        destructive: true,
                        action: async () => {
                          try {
                            const targetId = customer.customerId || customer.id || (customer as any)._id
                            await deleteCustomer(targetId)
                            toast.success(`Customer ${customer.fullName} deleted successfully.`)
                            navigate('/customers')
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to delete customer')
                          }
                        },
                      })
                      setConfirmOpen(true)
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    Delete
                  </Button>
                </>
              )}
              {customer.kycStatus === 'PENDING' && currentRole !== 'FIELD_OFFICER' && (
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleVerifyKYC('REJECTED')}
                    className="h-8 text-xs text-rose-600 hover:bg-rose-50"
                  >
                    Reject KYC
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleVerifyKYC('VERIFIED')}
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Approve KYC
                  </Button>
                </div>
              )}
        </div>
      </div>
        <TabsList className={`${sectionTabListClass} border-t border-slate-200`}>
          <TabsTrigger className={sectionTabClass} value="overview">Profile</TabsTrigger>
          <TabsTrigger className={sectionTabClass} value="documents">Documents ({customer.documents?.length || 0})</TabsTrigger>
          <TabsTrigger className={sectionTabClass} value="loans">Loans ({customerLoanRows.length})</TabsTrigger>
          <TabsTrigger className={sectionTabClass} value="collections">Collections ({customerCollections.length})</TabsTrigger>
          <TabsTrigger className={sectionTabClass} value="activity">Activity</TabsTrigger>
        </TabsList>
      </div>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-3 pt-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0 text-xs">
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Full Name</span>
                  <span className="font-semibold text-slate-800">{customer.fullName}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Father / Husband</span>
                  <span className="font-semibold text-slate-800">{shown(customer.fatherSpouseName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Gender & Age</span>
                  <span className="font-semibold text-slate-800">{customer.gender} • {customer.age} years</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Date of Birth</span>
                  <span className="font-semibold text-slate-800">{customer.dob}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Address</span>
                  <span className="font-semibold text-slate-800 text-right max-w-xs">
                    {[customer.addressLine1 || customer.address, customer.addressLine2, customer.blockName, customer.districtName, customer.stateName, customer.pincode].filter(Boolean).join(', ') || '—'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Centre and group
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0 text-xs">
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Branch</span>
                  <span className="font-semibold text-slate-800">{shown(customer.branchName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Centre</span>
                  <span className="font-semibold text-slate-800">{shown(customer.centreName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Group</span>
                  <span className="font-semibold text-slate-800">{shown(customer.groupName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Group Leader</span>
                  <span className="font-semibold text-slate-800">{shown(customer.groupLeaderName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Field officer</span>
                  <span className="font-semibold text-indigo-700">{shown(customer.fieldOfficerName)}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                  <span>KYC</span>
                  <StatusBadge status={customer.kycStatus} />
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0 text-xs">
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Aadhaar</span>
                  <span className="font-mono font-semibold text-slate-800">{shown(customer.aadhaarNumber)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">PAN</span>
                  <span className="font-mono font-semibold text-slate-800">{shown(customer.panNumber)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Voter ID</span>
                  <span className="font-mono font-semibold text-slate-800">{shown(customer.voterId)}</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Bank account
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 p-0 text-xs">
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Bank</span>
                  <span className="font-semibold text-slate-800">{shown(customer.bankName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Account holder</span>
                  <span className="font-semibold text-slate-800">{shown(customer.accountHolderName)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">Account number</span>
                  <span className="font-mono font-semibold text-slate-800">{shown(customer.accountNumber)}</span>
                </div>
                <div className="flex justify-between gap-4 px-4 py-2">
                  <span className="text-slate-500">IFSC</span>
                  <span className="font-mono font-semibold text-slate-800">{shown(customer.ifsc)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 3: Documents */}
        <TabsContent value="documents" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900">
                Attached Documents & Proofs
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setMediaModalOpen(true)}
                className="text-xs gap-1.5 h-8 cursor-pointer"
              >
                <UploadCloud className="h-3.5 w-3.5 text-indigo-600" />
                Media Library
              </Button>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {customer.documents && customer.documents.length > 0 ? (
                customer.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{doc.name}</div>
                        <div className="text-slate-500 text-[11px]">
                          Uploaded: {doc.uploadDate} by {doc.uploadedBy}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={doc.verificationStatus} />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setPreviewItem({
                            id: doc.id,
                            name: doc.name,
                            url: doc.fileUrl,
                            type: 'image/jpeg',
                            size: '220 KB',
                            uploadedAt: doc.uploadDate,
                            category: 'kyc',
                          })
                        }
                        className="h-7 text-xs cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Preview
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <RecordEmpty title="No documents yet." />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Loans */}
        <TabsContent value="loans" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900">
                Loan Portfolio & History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-slate-100">
              {!loansLoaded ? (
                <ListRowsSkeleton rows={3} />
              ) : customerLoanRows.length > 0 ? (
                customerLoanRows.map((l) => (
                  <div key={l.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-slate-50">
                    <div>
                      <button
                        type="button"
                        className="font-mono text-sm font-bold text-indigo-700 hover:underline"
                        onClick={() => navigate(l.href)}
                      >
                        {l.code}
                      </button>
                      <div className="text-slate-500">{l.product} • {l.frequency}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{formatINR(l.amount)}</div>
                      <div className="text-[11px] text-slate-500">{l.note}</div>
                    </div>
                    <StatusBadge status={l.status} />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(l.href)}
                      className="h-8 text-xs"
                    >
                      Schedule
                    </Button>
                  </div>
                ))
              ) : (
                <RecordEmpty title="No loans yet." />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="collections" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle>Collections</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {!pageReady && customerCollections.length === 0 && customerReceipts.length === 0 ? (
                <ListRowsSkeleton rows={3} />
              ) : customerCollections.length > 0 ? (
                customerCollections.map((col) => (
                  <div key={col.id || col.collectionId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <div>
                      <div className="font-mono font-bold text-slate-900">{col.collectionId}</div>
                      <button
                        type="button"
                        className="text-indigo-700 font-semibold hover:underline"
                        onClick={() => navigate(`/loans/details/${col.loanCode}`)}
                      >
                        {col.loanCode}
                      </button>
                      <div className="text-slate-500">Installment #{col.installmentNumber} • {col.collectionDate}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-emerald-700">{formatINR(col.amountReceived)}</div>
                      <div className="text-slate-500">{col.paymentMode}{col.utrNumber ? ` • ${col.utrNumber}` : ''}</div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => {
                        const slip = customerReceipts.find((r) => r.receiptNumber === col.receiptNumber)
                        if (slip) {
                          setActiveReceipt(slip)
                          setReceiptModalOpen(true)
                        } else {
                          navigate('/finance/receipts')
                        }
                      }}
                    >
                      Slip
                    </Button>
                  </div>
                ))
              ) : (
                <RecordEmpty title="No collections yet. A receipt slip is saved with each collection." />
              )}
              {customerReceipts.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Receipt slips
                </div>
              )}
              {customerReceipts.map((rcp) => (
                  <div key={rcp.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <div>
                      <span className="block font-mono font-bold text-slate-900">{rcp.receiptNumber}</span>
                      <span className="text-slate-500">Date: {rcp.collectionDate} • Installment #{rcp.installmentNumber}</span>
                    </div>
                    <div>
                      <span className="text-sm font-extrabold text-emerald-700">{formatINR(rcp.amount)}</span>
                      <span className="block text-[10px] text-slate-400">via {rcp.paymentMode}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActiveReceipt(rcp)
                        setReceiptModalOpen(true)
                      }}
                      className="h-8 gap-1 text-xs"
                    >
                      <ReceiptIcon className="h-3.5 w-3.5" />
                      View Receipt
                    </Button>
                  </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 7: Activity Log */}
        <TabsContent value="activity" className="pt-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900">Audit History</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 text-xs">
              {!pageReady && customerAudits.length === 0 ? (
                <ListRowsSkeleton rows={3} />
              ) : customerAudits.length > 0 ? (
                customerAudits.map((a) => (
                  <div key={a.id} className="flex justify-between gap-4 px-4 py-2.5">
                    <div>
                      <span className="font-semibold text-slate-800">{a.action}</span>
                      <p className="text-slate-500">{a.remarks}</p>
                    </div>
                    <span className="text-slate-400 text-[11px]">{a.date} {a.time}</span>
                  </div>
                ))
              ) : (
                <RecordEmpty title="No activity yet." />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Official Receipt Modal */}
      <ReceiptModal
        receipt={activeReceipt}
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
      />

      {/* Media Library Modal */}
      <MediaLibraryModal
        open={mediaModalOpen}
        onOpenChange={setMediaModalOpen}
        title={`KYC & Media Library - ${customer?.fullName || 'Customer'}`}
        onSelect={async (item) => {
          if (!customer) return
          const typeVal: CustomerDocument['type'] = item.name.toLowerCase().includes('pan')
            ? 'PAN Card'
            : item.name.toLowerCase().includes('aadhaar')
            ? 'Aadhaar Card'
            : item.name.toLowerCase().includes('passbook') || item.name.toLowerCase().includes('cheque')
            ? 'Cancelled Cheque'
            : 'Other'
          const newDoc: CustomerDocument = {
            id: `doc-${Date.now()}`,
            customerId: customer.id,
            name: item.name,
            type: typeVal,
            fileName: item.name,
            fileUrl: item.url,
            uploadDate: new Date().toLocaleDateString('en-GB'),
            uploadedBy: currentUser?.name || 'Staff Officer',
            verificationStatus: 'PENDING',
          }
          const updatedDocs = [...(customer.documents || []), newDoc]
          try {
            await updateCustomer(customer.id, { documents: updatedDocs })
            if (fetchedCustomer) {
              setFetchedCustomer({ ...fetchedCustomer, documents: updatedDocs })
            }
            toast.success(`Attached ${item.name} to customer profile!`)
          } catch {
            toast.error('Failed to attach document')
          }
        }}
      />

      {/* Media Preview Dialog */}
      <MediaPreviewDialog
        open={Boolean(previewItem)}
        onOpenChange={(isOpen) => !isOpen && setPreviewItem(null)}
        item={previewItem}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmAction.title}
        description={confirmAction.description}
        destructive={confirmAction.destructive}
        onConfirm={confirmAction.action}
      />

      {/* Edit Customer Modal */}
      <EditCustomerModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        customer={customer}
        onSuccess={(updated?: any) => {
          if (updated) setFetchedCustomer(updated)
        }}
      />
    </div>
  )
}
