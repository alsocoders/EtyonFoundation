import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelFormDialog,
  PanelRowActions,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Branch } from '@/types'
import { AddressFields, addressError, addressFrom, emptyAddress } from '@/components/common/AddressFields'
import { locationFilters } from '@/lib/hierarchyFilters'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Building2,
  Phone,
  Mail,
  Power,
  MapPin,
  Download,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

export const BranchesPage: React.FC = () => {
  const navigate = useNavigate()
  const {
    addBranch,
    updateBranch,
    toggleBranchStatus,
    currentUser,
  } = useStore()

  const {
    data: branches,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<Branch>({
    fetchFn: api.branches.getAll,
  })

  const bulkActions: BulkActionItem<Branch>[] = [
    {
      id: 'bulk-activate-branches',
      label: 'Activate Selected Branches',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((b) =>
              api.branches.updateStatus(b.id || b.branchId || (b as any)._id, 'ACTIVE')
            )
          )
          toast.success(`Activated ${selected.length} branch office(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk activate branches')
        }
      },
    },
    {
      id: 'bulk-deactivate-branches',
      label: 'Deactivate Selected Branches',
      icon: XCircle,
      destructive: true,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((b) =>
              api.branches.updateStatus(b.id || b.branchId || (b as any)._id, 'INACTIVE')
            )
          )
          toast.error(`Deactivated ${selected.length} branch office(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to bulk deactivate branches')
        }
      },
    },
    {
      id: 'bulk-export-branches',
      label: 'Export Selected Branches',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} branch location(s)`)
      },
    },
  ]

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)

  // Pure branch details without staff mixing
  const blankBranchForm = () => ({
    name: '',
    code: '',
    ...emptyAddress(),
    contactNumber: '',
    email: '',
  })

  const [formData, setFormData] = useState(blankBranchForm)
  const [editFormData, setEditFormData] = useState(blankBranchForm)

  const handleOpenEdit = (branch: Branch) => {
    setSelectedBranch(branch)
    setEditFormData({
      name: branch.name || '',
      code: branch.code || branch.branchId || '',
      ...addressFrom(branch),
      contactNumber: branch.contactNumber || (branch as any).phone || '',
      email: branch.email || '',
    })
    setEditModalOpen(true)
  }

  const openDetails = (branch: Branch) => {
    navigate(`/branches/${branch.branchId || branch.id}`)
  }

  const handleToggleStatus = async (branch: Branch) => {
    const current = branch.status || 'ACTIVE'
    const newStatus = current === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    await toggleBranchStatus(branch.id || branch.branchId || '', newStatus)
    toast.info(`Branch "${branch.name}" updated to ${newStatus}`)
    refetch()
  }

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault()
    const placeError = addressError(formData)
    if (!formData.name.trim() || placeError) {
      toast.error(placeError || 'Branch name is required')
      return
    }

    try {
      const created = await addBranch({
        ...formData,
        address: formData.addressLine1,
        district: formData.districtName,
        state: formData.stateName,
      })
      toast.success(`Branch "${created.name}" created successfully!`)
      setCreateModalOpen(false)
      setFormData(blankBranchForm())
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create branch')
    }
  }

  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedBranch) return
    const placeError = addressError(editFormData)
    if (!editFormData.name.trim() || placeError) {
      toast.error(placeError || 'Branch name is required')
      return
    }

    try {
      await updateBranch(selectedBranch.id || selectedBranch.branchId || '', {
        ...editFormData,
        address: editFormData.addressLine1,
        district: editFormData.districtName,
        state: editFormData.stateName,
      })
      toast.success(`Branch "${editFormData.name}" updated successfully.`)
      setEditModalOpen(false)
      refetch()
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update branch')
    }
  }

  const columns: DataTableColumn<Branch>[] = [
    {
      header: 'Branch Name & Code',
      accessorKey: 'name',
      cell: (row) => (
        <button type="button" className="text-left whitespace-nowrap hover:underline" onClick={() => openDetails(row)}>
          <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
            <Building2 className="size-3.5 text-blue-600 shrink-0" />
            <span>{row.name}</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
            Code: {row.code || row.branchId || row.id}
          </div>
        </button>
      ),
    },
    {
      header: 'District & State',
      cell: (row) => (
        <div className="text-xs text-slate-700 whitespace-nowrap">
          <div className="font-medium whitespace-nowrap">{row.district || row.city || 'Patna'}</div>
          <div className="text-[11px] text-slate-400 whitespace-nowrap">{row.state || 'Bihar'}</div>
        </div>
      ),
    },
    {
      header: 'Location / Address',
      cell: (row) => (
        <div className="text-xs text-slate-600 whitespace-nowrap" title={row.address || 'Address not listed'}>
          <div className="flex items-center gap-1 text-[11px] whitespace-nowrap">
            <MapPin className="size-3 text-slate-400 shrink-0" />
            <span>{row.address || 'Address not listed'}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'Contact Details',
      cell: (row) => (
        <div className="text-xs text-slate-600 space-y-0.5 whitespace-nowrap">
          {(row.contactNumber || (row as any).phone) && (
            <div className="flex items-center gap-1 text-[11px] whitespace-nowrap">
              <Phone className="size-3 text-slate-400 shrink-0" />
              <span>{row.contactNumber || (row as any).phone}</span>
            </div>
          )}
          {row.email && (
            <div className="flex items-center gap-1 text-[11px] text-slate-500 whitespace-nowrap">
              <Mail className="size-3 text-slate-400 shrink-0" />
              <span>{row.email}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status || 'ACTIVE'} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            onView={() => openDetails(row)}
            onEdit={currentUser?.role === 'SUPER_ADMIN' ? () => handleOpenEdit(row) : undefined}
            extraActions={
              currentUser?.role === 'SUPER_ADMIN'
                ? [
                    {
                      label: row.status === 'ACTIVE' ? 'Deactivate Branch' : 'Activate Branch',
                      icon: Power,
                      destructive: row.status === 'ACTIVE',
                      onClick: () => handleToggleStatus(row),
                    },
                  ]
                : []
            }
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'status',
      label: 'Branch Status',
      options: [
        { value: 'ACTIVE', label: 'Active Branches' },
        { value: 'INACTIVE', label: 'Inactive Branches' },
      ],
    },
    ...locationFilters({ block: false }),
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Branches"
        description="Each branch has its own staff, centres and customers"
        data={branches}
        columns={columns}
        searchPlaceholder="Search branches by name, district, or code..."
        searchFields={['name', 'district', 'city', 'code']}
        filters={filters}
        onAdd={currentUser?.role === 'SUPER_ADMIN' ? () => setCreateModalOpen(true) : undefined}
        addLabel="Create New Branch"
        exportFilename="etyon_branches_directory"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />

      {/* Clean Create Branch Modal - Pure Branch Data without Staff clutter */}
      <PanelFormDialog
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="New branch"
        description="Add a branch"
        onSubmit={handleCreateBranch}
        submitLabel="Create Branch"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="branch-name" className="text-xs font-semibold">
                Branch Name *
              </Label>
              <Input
                id="branch-name"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Gaya Central Branch"
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="branch-code" className="text-xs font-semibold">
                Branch Code *
              </Label>
              <Input
                id="branch-code"
                value={formData.code}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. GAY01"
                className="h-8 text-xs font-mono uppercase"
                required
              />
            </div>

            <div className="col-span-2">
              <AddressFields value={formData} onChange={(next) => setFormData((prev) => ({ ...prev, ...next }))} />
            </div>

            <div className="space-y-1">
              <Label htmlFor="branch-phone" className="text-xs font-semibold">
                Official Contact Phone
              </Label>
              <Input
                id="branch-phone"
                value={formData.contactNumber}
                onChange={(e) => setFormData((p) => ({ ...p, contactNumber: e.target.value }))}
                placeholder="e.g. 0631-2255667"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="branch-email" className="text-xs font-semibold">
                Official Branch Email
              </Label>
              <Input
                id="branch-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="e.g. gaya@etyonfoundation.org"
                className="h-8 text-xs"
              />
            </div>

          </div>
        </div>
      </PanelFormDialog>

      {/* Clean Edit Branch Modal */}
      <PanelFormDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title={`Edit Branch: ${selectedBranch?.name || ''}`}
        description="Update branch location details and contact information"
        onSubmit={handleUpdateBranch}
        submitLabel="Save Changes"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Branch Name *</Label>
              <Input
                value={editFormData.name}
                onChange={(e) => setEditFormData((p) => ({ ...p, name: e.target.value }))}
                placeholder="Branch name"
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Branch Code *</Label>
              <Input
                value={editFormData.code}
                onChange={(e) =>
                  setEditFormData((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. GAY01"
                className="h-8 text-xs font-mono uppercase"
                required
              />
            </div>

            <div className="col-span-2">
              <AddressFields value={editFormData} onChange={(next) => setEditFormData((prev) => ({ ...prev, ...next }))} />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Contact Phone</Label>
              <Input
                value={editFormData.contactNumber}
                onChange={(e) =>
                  setEditFormData((p) => ({ ...p, contactNumber: e.target.value }))
                }
                placeholder="Contact number"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Branch Email</Label>
              <Input
                type="email"
                value={editFormData.email}
                onChange={(e) => setEditFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="Email address"
                className="h-8 text-xs"
              />
            </div>

          </div>
        </div>
      </PanelFormDialog>

    </div>
  )
}

export default BranchesPage
