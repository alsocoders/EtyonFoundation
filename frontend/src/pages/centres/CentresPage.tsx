import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelFormDialog,
  ApnaSelect,
  PanelRowActions,
  ConfirmDialog,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Centre, CollectionFrequency } from '@/types'
import { AddressFields, addressError, addressFrom, emptyAddress } from '@/components/common/AddressFields'
import { locationFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'
import { useChildOptions, fetchFieldOfficersForBranch } from '@/hooks/useChildOptions'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Download,
  CheckCircle2,
  Power,
} from 'lucide-react'
import { toast } from 'sonner'

export const CentresPage: React.FC = () => {
  usePageData(['branches'])
  const navigate = useNavigate()
  const { branches, currentUser, currentRole, addCentre, updateCentre, deleteCentre } = useStore()

  const {
    data: centreItems,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<Centre>({
    fetchFn: api.centres.getAll,
    defaultLimit: 10,
    transform: (c: any) => ({
      ...c,
      id: c.centreId || (c._id ? String(c._id) : c.id),
    }),
  })

  const canManage = currentRole === 'SUPER_ADMIN' || currentRole === 'BRANCH_MANAGER'

  const bulkActions: BulkActionItem<Centre>[] = [
    ...(canManage
      ? [
          {
            id: 'bulk-activate-centres',
            label: 'Activate Selected Centres',
            icon: CheckCircle2,
            onSelect: async (selected: Centre[]) => {
              try {
                await Promise.all(
                  selected.map((c) =>
                    api.centres.update(c.centreId || c.id || (c as any)._id, { status: 'ACTIVE' })
                  )
                )
                toast.success(`Activated ${selected.length} centre(s)`)
                refetch()
              } catch (err: any) {
                toast.error(err?.message || 'Failed to activate centres')
              }
            },
          },
          {
            id: 'bulk-deactivate-centres',
            label: 'Deactivate Selected Centres',
            icon: Power,
            destructive: true,
            onSelect: async (selected: Centre[]) => {
              try {
                await Promise.all(
                  selected.map((c) =>
                    api.centres.update(c.centreId || c.id || (c as any)._id, { status: 'INACTIVE' })
                  )
                )
                toast.error(`Deactivated ${selected.length} centre(s)`)
                refetch()
              } catch (err: any) {
                toast.error(err?.message || 'Failed to deactivate centres')
              }
            },
          },
        ]
      : []),
    {
      id: 'bulk-export-centres',
      label: 'Export Selected Centres',
      icon: Download,
      onSelect: (selected: Centre[]) => {
        toast.success(`Exporting ${selected.length} centre record(s)`)
      },
    },
  ]

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedCentre, setSelectedCentre] = useState<Centre | null>(null)

  // Confirm delete dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmDetails, setConfirmDetails] = useState<{
    title: string
    description: string
    action: () => Promise<void>
  }>({
    title: '',
    description: '',
    action: async () => {},
  })

  const lockedBranchId =
    currentRole !== 'SUPER_ADMIN' && currentUser?.branchId ? currentUser.branchId : ''

  const [createFormData, setCreateFormData] = useState({
    name: '',
    branchId: lockedBranchId,
    collectionDay: 'Monday' as any,
    collectionFrequency: 'WEEKLY' as CollectionFrequency,
    fieldOfficerId: currentRole === 'FIELD_OFFICER' ? (currentUser.employeeId || currentUser.id) : '',
    ...emptyAddress(),
    meetingTime: '10:00 AM',
  })

  const [editFormData, setEditFormData] = useState({
    name: '',
    branchId: '',
    collectionDay: 'Monday' as any,
    collectionFrequency: 'WEEKLY' as CollectionFrequency,
    fieldOfficerId: '',
    ...emptyAddress(),
    meetingTime: '10:00 AM',
  })

  const {
    options: createFoOptions,
    loading: createFoLoading,
    enabled: createFoEnabled,
  } = useChildOptions(createFormData.branchId, fetchFieldOfficersForBranch)

  const {
    options: editFoOptions,
    loading: editFoLoading,
    enabled: editFoEnabled,
  } = useChildOptions(editFormData.branchId, fetchFieldOfficersForBranch)

  const handleOpenCreate = () => {
    setCreateFormData({
      name: '',
      branchId: lockedBranchId,
      collectionDay: 'Monday',
      collectionFrequency: 'WEEKLY',
      fieldOfficerId: currentRole === 'FIELD_OFFICER' ? (currentUser.employeeId || currentUser.id) : '',
      ...emptyAddress(),
      meetingTime: '10:00 AM',
    })
    setCreateModalOpen(true)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createFormData.name.trim()) {
      toast.error('Centre name is required')
      return
    }

    const branch = branches.find((b) => b.id === createFormData.branchId || b.branchId === createFormData.branchId)
    const effectiveBranchId = currentRole !== 'SUPER_ADMIN' ? currentUser.branchId : createFormData.branchId
    const effectiveBranchName = branch?.name || currentUser.branchName || ''
    if (!effectiveBranchId) {
      toast.error('Select a branch before saving the centre')
      return
    }

    let foId = createFormData.fieldOfficerId
    let foName = ''
    if (currentRole === 'FIELD_OFFICER') {
      foId = currentUser.employeeId || currentUser.id
      foName = currentUser.name
    } else {
      const assignedFo = createFoOptions.find((u) => u.value === foId)
      if (!assignedFo) {
        toast.error('Select a field officer for this branch')
        return
      }
      foId = assignedFo.value
      foName = assignedFo.label
    }

    const placeError = addressError(createFormData)
    if (placeError) {
      toast.error(placeError)
      return
    }

    await addCentre({
      name: createFormData.name.trim(),
      branchId: effectiveBranchId,
      branchName: effectiveBranchName,
      collectionDay: createFormData.collectionDay,
      collectionFrequency: createFormData.collectionFrequency,
      fieldOfficerId: foId,
      fieldOfficerName: foName,
      totalGroups: 0,
      totalMembers: 0,
      remarks: createFormData.meetingTime ? `Meeting: ${createFormData.meetingTime}` : '',
      address: createFormData.addressLine1,
      addressLine1: createFormData.addressLine1,
      addressLine2: createFormData.addressLine2,
      stateId: createFormData.stateId,
      stateName: createFormData.stateName,
      districtId: createFormData.districtId,
      districtName: createFormData.districtName,
      blockId: createFormData.blockId,
      blockName: createFormData.blockName,
      pincode: createFormData.pincode,
    })

    refetch()
    toast.success(`Centre "${createFormData.name}" assigned to ${foName} created successfully!`)
    setCreateModalOpen(false)
  }

  const openDetails = (centre: Centre) => {
    navigate(`/centres/${centre.centreId || centre.id}`)
  }

  const handleOpenEdit = (centre: Centre) => {
    setSelectedCentre(centre)
    setEditFormData({
      name: centre.name,
      branchId: centre.branchId,
      collectionDay: centre.collectionDay,
      collectionFrequency: centre.collectionFrequency,
      fieldOfficerId: centre.fieldOfficerId,
      ...addressFrom(centre),
      meetingTime: (centre as any).meetingTime || '10:00 AM',
    })
    setEditModalOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCentre) return
    const placeError = addressError(editFormData)
    if (!editFormData.name.trim() || placeError) {
      toast.error(placeError || 'Centre name is required')
      return
    }

    const effectiveBranchId = currentRole !== 'SUPER_ADMIN' ? (currentUser.branchId || selectedCentre.branchId) : editFormData.branchId
    const branch = branches.find((b) => b.id === effectiveBranchId || b.branchId === effectiveBranchId)
    const assignedFo = editFoOptions.find((u) => u.value === editFormData.fieldOfficerId)
    const foId =
      currentRole === 'FIELD_OFFICER'
        ? currentUser.employeeId || currentUser.id
        : assignedFo?.value || selectedCentre.fieldOfficerId
    const foName =
      currentRole === 'FIELD_OFFICER'
        ? currentUser.name
        : assignedFo?.label || selectedCentre.fieldOfficerName

    try {
      const targetId = selectedCentre.id || selectedCentre.centreId
      await updateCentre(targetId, {
        name: editFormData.name.trim(),
        branchId: effectiveBranchId,
        branchName: branch?.name || selectedCentre.branchName,
        collectionDay: editFormData.collectionDay,
        collectionFrequency: editFormData.collectionFrequency,
        fieldOfficerId: foId,
        fieldOfficerName: foName,
        remarks: editFormData.meetingTime ? `Meeting: ${editFormData.meetingTime}` : '',
        address: editFormData.addressLine1,
        addressLine1: editFormData.addressLine1,
        addressLine2: editFormData.addressLine2,
        stateId: editFormData.stateId,
        stateName: editFormData.stateName,
        districtId: editFormData.districtId,
        districtName: editFormData.districtName,
        blockId: editFormData.blockId,
        blockName: editFormData.blockName,
        pincode: editFormData.pincode,
      })
      refetch()
      toast.success(`Centre "${editFormData.name}" updated successfully.`)
      setEditModalOpen(false)
      setSelectedCentre(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update centre')
    }
  }

  const handleConfirmDelete = (centre: Centre) => {
    setConfirmDetails({
      title: `Delete centre "${centre.name}"?`,
      description: `Are you sure you want to permanently delete centre ${centre.centreId}? It must not contain active groups or members.`,
      action: async () => {
        try {
          const targetId = centre.id || centre.centreId
          await deleteCentre(targetId)
          refetch()
          toast.success(`Centre "${centre.name}" deleted successfully.`)
        } catch (err: any) {
          toast.error(err?.message || 'Failed to delete centre')
        }
      },
    })
    setConfirmOpen(true)
  }

  const columns: DataTableColumn<Centre>[] = [
    {
      header: 'Centre ID',
      accessorKey: 'centreId',
      cell: (row) => (
        <button
          type="button"
          className="font-mono font-semibold text-blue-600 dark:text-blue-400 text-xs whitespace-nowrap hover:underline"
          onClick={() => openDetails(row)}
        >
          {row.centreId}
        </button>
      ),
    },
    {
      header: 'Centre Name',
      accessorKey: 'name',
      cell: (row) => (
        <button type="button" className="text-left whitespace-nowrap hover:underline" onClick={() => openDetails(row)}>
          <div className="font-bold text-foreground text-xs">{row.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.branchName}</div>
        </button>
      ),
    },
    {
      header: 'Frequency',
      accessorKey: 'collectionFrequency',
      cell: (row) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 whitespace-nowrap">
          {row.collectionFrequency.replace('_', ' ')}
        </span>
      ),
    },
    {
      header: 'Collection day',
      accessorKey: 'collectionDay',
      cell: (row) => <span className="text-xs font-medium text-foreground whitespace-nowrap">{row.collectionDay}</span>,
    },
    {
      header: 'Assigned FO',
      accessorKey: 'fieldOfficerName',
      cell: (row) => <span className="text-xs text-foreground/80 whitespace-nowrap">{row.fieldOfficerName}</span>,
    },
    {
      header: 'Groups / Members',
      cell: (row) => (
        <span className="text-xs text-muted-foreground font-medium whitespace-nowrap">
          {row.totalGroups || 0} Groups • {row.totalMembers || 0} Members
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
        <div className="flex justify-end">
          <PanelRowActions
            onView={() => openDetails(row)}
            onEdit={canManage ? () => handleOpenEdit(row) : undefined}
            onDelete={canManage ? () => handleConfirmDelete(row) : undefined}
          />
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchId',
      label: 'Branch',
      options: branches
        .map((b) => ({ value: b.branchId || b.id || '', label: b.name }))
        .filter((b) => b.value),
    },
    fieldOfficerFilter(),
    ...locationFilters(),
    {
      key: 'collectionFrequency',
      label: 'Frequency',
      options: [
        { value: 'WEEKLY', label: 'Weekly' },
        { value: 'HALF_MONTHLY', label: 'Half-Monthly' },
        { value: 'MONTHLY', label: 'Monthly' },
      ],
    },
    {
      key: 'collectionDay',
      label: 'Collection day',
      options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => ({
        value: d,
        label: d,
      })),
    },
  ]

  const branchOptions = branches.map((b) => ({ value: b.branchId || b.id, label: b.name }))
  const frequencyOptions = [
    { value: 'WEEKLY', label: 'Weekly' },
    { value: 'HALF_MONTHLY', label: 'Half-Monthly' },
    { value: 'MONTHLY', label: 'Monthly' },
  ]
  const dayOptions = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => ({
    value: d,
    label: d,
  }))

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Centres"
        description="Centres under a branch"
        data={centreItems}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        columns={columns}
        searchPlaceholder="Search centres by name, ID or branch..."
        searchFields={['name', 'centreId', 'branchName', 'fieldOfficerName']}
        filters={filters}
        bulkActions={bulkActions}
        onAdd={handleOpenCreate}
        addLabel="Create Centre"
      />

      <PanelFormDialog
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="New centre"
        description="Select branch first, then field officer"
        onSubmit={handleCreateSubmit}
        submitLabel="Create Centre"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="create-centre-name" className="text-xs font-semibold">
              Centre Name *
            </Label>
            <Input
              id="create-centre-name"
              value={createFormData.name}
              onChange={(e) => setCreateFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Danapur Rural Centre"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Assigned Branch *</Label>
              <ApnaSelect
                value={createFormData.branchId}
                onChange={(val) => setCreateFormData((p) => ({ ...p, branchId: val, fieldOfficerId: '' }))}
                options={branchOptions}
                placeholder="Select branch"
                triggerClassName="h-9 text-xs"
                disabled={currentRole !== 'SUPER_ADMIN'}
                searchable={branchOptions.length > 8}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Field officer *</Label>
              <ApnaSelect
                value={
                  currentRole === 'FIELD_OFFICER'
                    ? currentUser.employeeId || currentUser.id
                    : createFormData.fieldOfficerId
                }
                onChange={(val) => setCreateFormData((p) => ({ ...p, fieldOfficerId: val }))}
                options={
                  currentRole === 'FIELD_OFFICER'
                    ? [{ value: currentUser.employeeId || currentUser.id, label: `${currentUser.name} (You)` }]
                    : createFoOptions
                }
                triggerClassName="h-9 text-xs"
                placeholder={
                  !createFoEnabled
                    ? 'Select branch first'
                    : createFoLoading
                      ? 'Loading officers...'
                      : createFoOptions.length === 0
                        ? 'No FO in this branch'
                        : 'Select field officer'
                }
                disabled={currentRole === 'FIELD_OFFICER' || !createFoEnabled || createFoLoading}
                searchable={createFoOptions.length > 5}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Collection Frequency *</Label>
              <ApnaSelect
                value={createFormData.collectionFrequency}
                onChange={(val: any) => setCreateFormData((p) => ({ ...p, collectionFrequency: val }))}
                options={frequencyOptions}
                triggerClassName="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Collection day *</Label>
              <ApnaSelect
                value={createFormData.collectionDay}
                onChange={(val: any) => setCreateFormData((p) => ({ ...p, collectionDay: val }))}
                options={dayOptions}
                triggerClassName="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-centre-time" className="text-xs font-semibold">
                Collection time
              </Label>
              <Input
                id="create-centre-time"
                value={createFormData.meetingTime}
                onChange={(e) => setCreateFormData((p) => ({ ...p, meetingTime: e.target.value }))}
                placeholder="e.g. 10:00 AM"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <AddressFields value={createFormData} onChange={(next) => setCreateFormData((prev) => ({ ...prev, ...next }))} />
        </div>
      </PanelFormDialog>

      {/* 3. EDIT MEETING CENTRE MODAL */}
      <PanelFormDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title="Edit centre"
        description={selectedCentre ? `Update details for ${selectedCentre.name} (${selectedCentre.centreId})` : 'Update centre details'}
        onSubmit={handleEditSubmit}
        submitLabel="Save Changes"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="edit-centre-name" className="text-xs font-semibold">
              Centre Name *
            </Label>
            <Input
              id="edit-centre-name"
              value={editFormData.name}
              onChange={(e) => setEditFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Danapur Rural Centre"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Assigned Branch *</Label>
              <ApnaSelect
                value={editFormData.branchId}
                onChange={(val) => setEditFormData((p) => ({ ...p, branchId: val, fieldOfficerId: '' }))}
                options={branchOptions}
                triggerClassName="h-9 text-xs"
                disabled={currentRole !== 'SUPER_ADMIN'}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Field officer *</Label>
              <ApnaSelect
                value={editFormData.fieldOfficerId}
                onChange={(val) => setEditFormData((p) => ({ ...p, fieldOfficerId: val }))}
                options={editFoOptions}
                triggerClassName="h-9 text-xs"
                placeholder={
                  !editFoEnabled
                    ? 'Select branch first'
                    : editFoLoading
                      ? 'Loading officers...'
                      : editFoOptions.length === 0
                        ? 'No FO in this branch'
                        : 'Select field officer'
                }
                disabled={currentRole === 'FIELD_OFFICER' || !editFoEnabled || editFoLoading}
                searchable={editFoOptions.length > 5}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Collection Frequency *</Label>
              <ApnaSelect
                value={editFormData.collectionFrequency}
                onChange={(val: any) => setEditFormData((p) => ({ ...p, collectionFrequency: val }))}
                options={frequencyOptions}
                triggerClassName="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Collection day *</Label>
              <ApnaSelect
                value={editFormData.collectionDay}
                onChange={(val: any) => setEditFormData((p) => ({ ...p, collectionDay: val }))}
                options={dayOptions}
                triggerClassName="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-centre-time" className="text-xs font-semibold">
                Collection time
              </Label>
              <Input
                id="edit-centre-time"
                value={editFormData.meetingTime}
                onChange={(e) => setEditFormData((p) => ({ ...p, meetingTime: e.target.value }))}
                placeholder="e.g. 10:00 AM"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <AddressFields value={editFormData} onChange={(next) => setEditFormData((prev) => ({ ...prev, ...next }))} />
        </div>
      </PanelFormDialog>

      {/* 4. CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmDetails.title}
        description={confirmDetails.description}
        destructive
        onConfirm={confirmDetails.action}
      />
    </div>
  )
}

export default CentresPage
