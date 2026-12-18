import React, { useState } from 'react'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  BulkActionItem,
  ConfirmDialog,
  PanelFormDialog,
  PanelRowActions,
  EditCustomerModal,
  useServerTable,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Customer } from '@/types'
import { Button } from '@/components/ui/button'
import {
  Eye,
  ShieldCheck,
  Trash2,
  Pencil,
  CheckCircle,
  FileSpreadsheet,
  Mail,
  Phone,
  Building2,
} from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { hierarchyFilters, locationFilters } from '@/lib/hierarchyFilters'
import { toast } from 'sonner'

export const AllCustomers: React.FC = () => {
  usePageData(['branches', 'centres'])
  const { currentRole, verifyKYC, deleteCustomer, branches, centres } = useStore()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const kycStatus = searchParams.get('kyc') || ''
  const groupId = searchParams.get('groupId') || ''
  const kycLabel = kycStatus === 'PENDING' ? 'KYC pending' : kycStatus === 'VERIFIED' ? 'KYC verified' : 'All customers'

  const {
    data: customerItems,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<Customer>({
    fetchFn: api.customers.getAll,
    defaultLimit: 10,
    extraParams: {
      ...(kycStatus ? { kycStatus } : {}),
      ...(groupId ? { groupId } : {}),
    },
    dependencies: [kycStatus, groupId],
    transform: (c: any) => ({
      ...c,
      id: c.customerId || (c._id ? String(c._id) : c.id),
    }),
  })

  // State for confirm dialog
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmDetails, setConfirmDetails] = useState<{
    title: string
    description: string
    action: () => void
    destructive?: boolean
  }>({
    title: '',
    description: '',
    action: () => {},
  })

  // State for quick profile preview modal using PanelFormDialog
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [profileModalOpen, setProfileModalOpen] = useState(false)

  // State for Edit Customer modal
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)

  const handleOpenEdit = (customer: Customer) => {
    setCustomerToEdit(customer)
    setEditModalOpen(true)
  }

  const handleConfirmDelete = (customer: Customer) => {
    setConfirmDetails({
      title: `Delete Customer ${customer.fullName}?`,
      description: `Are you sure you want to permanently delete customer record ${customer.customerId || customer.fullName}? Active running loans must be settled before removal.`,
      destructive: true,
      action: async () => {
        try {
          const targetId = customer.customerId || customer.id || (customer as any)._id
          await deleteCustomer(targetId)
          toast.success(`Customer "${customer.fullName}" (${targetId}) removed successfully.`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to delete customer')
        }
      },
    })
    setConfirmOpen(true)
  }

  const columns: DataTableColumn<Customer>[] = [
    {
      header: 'Customer ID',
      accessorKey: 'customerId',
      cell: (row) => (
        <span className="font-mono font-bold text-blue-700 text-xs whitespace-nowrap">
          {row.customerId}
        </span>
      ),
    },
    {
      header: 'Customer Name',
      accessorKey: 'fullName',
      cell: (row) => (
        <div className="flex items-center gap-2.5 whitespace-nowrap">
          <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
            {row.photoUrl ? (
              <img src={row.photoUrl} alt={row.fullName} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-slate-700">{row.fullName.charAt(0)}</span>
            )}
          </div>
          <div>
            <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.fullName}</div>
            <div className="text-[11px] text-slate-500 whitespace-nowrap">
              {row.gender} • {row.age} yrs{row.fatherSpouseName ? ` • W/O ${row.fatherSpouseName}` : ''}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Mobile / Aadhaar',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-medium text-slate-800 text-xs">{row.mobileNumber}</div>
          <div className="text-[11px] text-slate-400 font-mono">
            {row.aadhaarNumber || '—'}
          </div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-medium text-slate-800 flex items-center gap-1.5 whitespace-nowrap">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || '—'}
        </span>
      ),
    },
    {
      header: 'Centre & Group',
      cell: (row) => (
        <div className="whitespace-nowrap">
          <div className="font-medium text-slate-800 text-xs">{row.centreName}</div>
          <div className="text-[11px] text-slate-500">{row.groupName}</div>
        </div>
      ),
    },
    {
      header: 'Field Officer',
      accessorKey: 'fieldOfficerName',
      cell: (row) => (
        <span className="text-xs text-slate-700 font-medium whitespace-nowrap">
          {row.fieldOfficerName}
        </span>
      ),
    },
    {
      header: 'KYC Status',
      cell: (row) => <StatusBadge status={row.kycStatus} />,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => {
        const custId = row.customerId || row.id || (row as any)._id
        const canManage = currentRole === 'SUPER_ADMIN' || currentRole === 'BRANCH_MANAGER'
        return (
          <div className="flex justify-end">
            <PanelRowActions
              detailHref={`/customers/profile/${custId}`}
              onView={() => {
                navigate(`/customers/profile/${custId}`)
              }}
              onEdit={canManage ? () => handleOpenEdit(row) : undefined}
              onDelete={canManage ? () => handleConfirmDelete(row) : undefined}
              extraActions={[
                ...(row.kycStatus === 'PENDING' && currentRole !== 'FIELD_OFFICER'
                  ? [
                      {
                        label: 'Verify KYC',
                        icon: ShieldCheck,
                        onClick: () => {
                          setConfirmDetails({
                            title: `Verify KYC for ${row.fullName}?`,
                            description: `Are you sure you want to approve and mark KYC documents for customer ${row.customerId} as verified?`,
                            action: async () => {
                              await verifyKYC(custId, 'VERIFIED')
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
        )
      },
    },
  ]

  // Configurable filters for PanelDataTable
  const filters: DataTableFilterConfig[] = [
    ...hierarchyFilters(branches),
    ...locationFilters(),
    {
      key: 'fieldOfficerName',
      label: 'Field Officer',
      options: Array.from(new Set(customerItems.map((c) => c.fieldOfficerName).filter(Boolean))).map((fo) => ({
        value: fo,
        label: fo,
      })),
    },
    {
      key: 'kycStatus',
      label: 'KYC Status',
      options: [
        { value: 'PENDING', label: 'Pending Verification' },
        { value: 'VERIFIED', label: 'Verified' },
        { value: 'REJECTED', label: 'Rejected' },
      ],
    },
    {
      key: 'status',
      label: 'Account Status',
      options: [
        { value: 'ACTIVE', label: 'Active Members' },
        { value: 'INACTIVE', label: 'Inactive' },
      ],
    },
    {
      key: 'gender',
      label: 'Gender',
      options: [
        { value: 'FEMALE', label: 'Female' },
        { value: 'MALE', label: 'Male' },
        { value: 'OTHER', label: 'Other' },
      ],
    },
  ]

  // Bulk actions for PanelDataTable
  const bulkActions: BulkActionItem<Customer>[] = [
    {
      id: 'bulk-verify-kyc',
      label: 'Verify Selected KYC',
      icon: CheckCircle,
      onSelect: (selectedRows) => {
        setConfirmDetails({
          title: `Bulk Verify ${selectedRows.length} Customers?`,
          description: `All ${selectedRows.length} selected customers will be approved and marked with Verified KYC status.`,
          action: async () => {
            for (const r of selectedRows) {
              await verifyKYC(r.id, 'VERIFIED')
            }
            refetch()
          },
        })
        setConfirmOpen(true)
      },
    },
  ]

  const handleBulkDelete = (selectedRows: Customer[]) => {
    setConfirmDetails({
      title: `Delete ${selectedRows.length} Customers?`,
      description: `Warning: This will permanently delete ${selectedRows.length} customer records. Customers with active loans cannot be removed. Are you sure you want to proceed?`,
      destructive: true,
      action: async () => {
        let deleted = 0
        let failed = 0
        for (const r of selectedRows) {
          try {
            const targetId = r.customerId || r.id || (r as any)._id
            await deleteCustomer(targetId)
            deleted++
          } catch {
            failed++
          }
        }
        refetch()
        if (deleted > 0) toast.success(`${deleted} customer(s) deleted successfully.`)
        if (failed > 0) toast.error(`${failed} customer(s) could not be deleted (active loans present).`)
      },
    })
    setConfirmOpen(true)
  }

  return (
    <div className="space-y-4">
      <PanelDataTable
        title={groupId ? 'Group members' : kycLabel}
        description="Open a customer to see KYC, centre, loans, collections and receipt slips together"
        data={customerItems}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        columns={columns}
        searchPlaceholder="Search by customer name, ID, phone, Aadhaar, PAN..."
        searchFields={['fullName', 'customerId', 'mobileNumber', 'aadhaarNumber', 'panNumber', 'centreName', 'groupName']}
        filters={filters}
        onAdd={() => navigate('/customers/new')}
        addLabel="Add Customer"
        bulkActions={bulkActions}
        onBulkDelete={currentRole === 'SUPER_ADMIN' ? handleBulkDelete : undefined}
        exportFilename="etyon_customers_master"
      />

      {/* Confirmation Modal (ConfirmDialog) */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmDetails.title}
        description={confirmDetails.description}
        confirmLabel="Yes, Proceed"
        destructive={confirmDetails.destructive}
        onConfirm={confirmDetails.action}
      />

      {/* Quick View Modal using PanelFormDialog (Fixed Header, Scrollable Body, Fixed Footer) */}
      {selectedCustomer && (
        <PanelFormDialog
          open={profileModalOpen}
          onOpenChange={setProfileModalOpen}
          size="lg"
          title={`Customer Snapshot: ${selectedCustomer.fullName} (${selectedCustomer.customerId})`}
          description="Summary of KYC documents, contact info, and centre assignment"
          cancelLabel="Close"
          footer={
            <div className="flex items-center justify-between w-full">
              <span className="text-xs text-slate-500">
                Registered on {selectedCustomer.registrationDate}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setProfileModalOpen(false)
                    navigate(`/customers/profile/${selectedCustomer.id}`)
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  Open Full File
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Customer Header Card */}
            <div className="flex items-center gap-3.5 p-3.5 bg-white rounded-xl border border-slate-200">
              <div className="h-12 w-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-base">
                {selectedCustomer.fullName.charAt(0)}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-slate-900 text-sm">{selectedCustomer.fullName}</h3>
                <p className="text-xs text-slate-500">
                  {selectedCustomer.gender} • {selectedCustomer.age} Years • S/O, W/O {selectedCustomer.fatherSpouseName}
                </p>
              </div>
              <StatusBadge status={selectedCustomer.kycStatus} />
            </div>

            {/* Two-column Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-semibold text-slate-800 border-b border-slate-100 pb-1">
                  Contact & Identification
                </h4>
                <div className="space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mobile:</span>
                    <span className="font-semibold text-slate-800">{selectedCustomer.mobileNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Aadhaar No:</span>
                    <span className="font-mono text-slate-800">{selectedCustomer.aadhaarNumber || 'Not provided'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">PAN No:</span>
                    <span className="font-mono text-slate-800">{selectedCustomer.panNumber || 'Not provided'}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-semibold text-slate-800 border-b border-slate-100 pb-1">
                  Centre & Branch
                </h4>
                <div className="space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Centre:</span>
                    <span className="font-semibold text-slate-800">{selectedCustomer.centreName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Group:</span>
                    <span className="text-slate-800">{selectedCustomer.groupName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Field Officer:</span>
                    <span className="text-slate-800">{selectedCustomer.fieldOfficerName}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Address */}
            <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1">
              <span className="font-semibold text-slate-800 block">Residential Address:</span>
              <p className="text-slate-600">
                {[
                  selectedCustomer.addressLine1 || selectedCustomer.address,
                  selectedCustomer.addressLine2,
                  selectedCustomer.blockName,
                  selectedCustomer.districtName,
                  selectedCustomer.stateName,
                  selectedCustomer.pincode,
                ]
                  .filter(Boolean)
                  .join(', ') || '—'}
              </p>
            </div>
          </div>
        </PanelFormDialog>
      )}

      {/* Edit Customer Modal */}
      <EditCustomerModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        customer={customerToEdit}
        onSuccess={refetch}
      />
    </div>
  )
}

export default AllCustomers
