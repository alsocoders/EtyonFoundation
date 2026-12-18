import React, { useEffect, useState } from 'react'
import { useStore, usePageData } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  PanelFormDialog,
  ApnaSelect,
  PanelRowActions,
  ConfirmDialog,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Group } from '@/types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Users, Download, CheckCircle2, Power } from 'lucide-react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import { hierarchyFilters, fieldOfficerFilter } from '@/lib/hierarchyFilters'
import {
  useChildOptions,
  fetchCentresForBranch,
  fetchMembersForGroup,
} from '@/hooks/useChildOptions'

export const GroupsPage: React.FC = () => {
  usePageData(['branches'])
  const { branches, currentUser, currentRole, addGroup, updateGroup, deleteGroup } = useStore()
  const navigate = useNavigate()

  const {
    data: groupItems,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<Group>({
    fetchFn: api.groups.getAll,
    defaultLimit: 10,
    transform: (g: any) => ({
      ...g,
      id: g.groupId || (g._id ? String(g._id) : g.id),
    }),
  })

  const canManage = currentRole === 'SUPER_ADMIN' || currentRole === 'BRANCH_MANAGER'

  const bulkActions: BulkActionItem<Group>[] = [
    ...(canManage
      ? [
          {
            id: 'bulk-activate-groups',
            label: 'Activate Selected Groups',
            icon: CheckCircle2,
            onSelect: async (selected: Group[]) => {
              try {
                await Promise.all(
                  selected.map((g) =>
                    api.groups.update(g.groupId || g.id || (g as any)._id, { status: 'ACTIVE' })
                  )
                )
                toast.success(`Activated ${selected.length} group(s)`)
                refetch()
              } catch (err: any) {
                toast.error(err?.message || 'Failed to activate groups')
              }
            },
          },
          {
            id: 'bulk-deactivate-groups',
            label: 'Deactivate Selected Groups',
            icon: Power,
            destructive: true,
            onSelect: async (selected: Group[]) => {
              try {
                await Promise.all(
                  selected.map((g) =>
                    api.groups.update(g.groupId || g.id || (g as any)._id, { status: 'INACTIVE' })
                  )
                )
                toast.error(`Deactivated ${selected.length} group(s)`)
                refetch()
              } catch (err: any) {
                toast.error(err?.message || 'Failed to deactivate groups')
              }
            },
          },
        ]
      : []),
    {
      id: 'bulk-export-groups',
      label: 'Export Selected Groups',
      icon: Download,
      onSelect: (selected: Group[]) => {
        toast.success(`Exporting ${selected.length} group record(s)`)
      },
    },
  ]

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null)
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
    centreId: '',
    collectionDay: 'Monday',
  })

  const [editFormData, setEditFormData] = useState({
    name: '',
    branchId: '',
    centreId: '',
    groupLeaderId: '',
    groupLeaderName: '',
    collectionDay: 'Monday',
  })

  const {
    options: createCentreOptions,
    loading: createCentresLoading,
    enabled: createCentreEnabled,
  } = useChildOptions(createFormData.branchId, fetchCentresForBranch)

  const {
    options: editCentreOptions,
    loading: editCentresLoading,
    enabled: editCentreEnabled,
  } = useChildOptions(editFormData.branchId, fetchCentresForBranch)

  const {
    options: memberOptions,
    loading: membersLoading,
    enabled: membersEnabled,
  } = useChildOptions(
    editModalOpen ? selectedGroup?.groupId || selectedGroup?.id : '',
    fetchMembersForGroup
  )

  useEffect(() => {
    if (!createModalOpen) return
    if (!createFormData.centreId) return
    const stillValid = createCentreOptions.some((c) => c.value === createFormData.centreId)
    if (!stillValid && createCentreOptions.length >= 0 && !createCentresLoading) {
      setCreateFormData((prev) => ({ ...prev, centreId: '' }))
    }
  }, [createCentreOptions, createCentresLoading, createFormData.centreId, createModalOpen])

  const handleBranchChangeCreate = (branchId: string) => {
    setCreateFormData((prev) => ({
      ...prev,
      branchId,
      centreId: '',
    }))
  }

  const handleBranchChangeEdit = (branchId: string) => {
    setEditFormData((prev) => ({
      ...prev,
      branchId,
      centreId: '',
    }))
  }

  const handleOpenCreate = () => {
    setCreateFormData({
      name: '',
      branchId: lockedBranchId,
      centreId: '',
      collectionDay: 'Monday',
    })
    setCreateModalOpen(true)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createFormData.name.trim()) {
      toast.error('Group name is required')
      return
    }
    if (!createFormData.branchId) {
      toast.error('Select a branch first')
      return
    }
    if (!createFormData.centreId) {
      toast.error('Select a centre for this group')
      return
    }

    try {
      const centreRes = await api.centres.getById(createFormData.centreId)
      const selectedCentre = centreRes
      if (!selectedCentre) {
        toast.error('Selected centre not found')
        return
      }
      const effectiveBranchId =
        currentRole !== 'SUPER_ADMIN'
          ? currentUser?.branchId || selectedCentre.branchId
          : createFormData.branchId || selectedCentre.branchId
      const branch = branches.find((b) => b.id === effectiveBranchId || b.branchId === effectiveBranchId)
      const now = new Date()
      const formationDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`

      const foId =
        currentRole === 'FIELD_OFFICER'
          ? currentUser.id
          : selectedCentre?.fieldOfficerId || currentUser.id
      const foName =
        currentRole === 'FIELD_OFFICER'
          ? currentUser.name
          : selectedCentre?.fieldOfficerName || currentUser.name

      await addGroup({
        name: createFormData.name.trim(),
        centreId: selectedCentre.centreId || selectedCentre.id,
        centreName: selectedCentre.name,
        branchId: effectiveBranchId,
        branchName: branch?.name || selectedCentre?.branchName || '',
        groupLeaderId: '',
        groupLeaderName: '',
        membersCount: 0,
        formationDate,
        collectionDay: createFormData.collectionDay || selectedCentre?.collectionDay || 'Monday',
        fieldOfficerId: foId,
        fieldOfficerName: foName,
      })

      refetch()
      toast.success(`Group "${createFormData.name}" saved. Add members, then set a group leader from Edit.`)
      setCreateModalOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create group')
    }
  }

  const handleOpenEdit = (group: Group) => {
    setSelectedGroup(group)
    setEditFormData({
      name: group.name,
      branchId: group.branchId,
      centreId: group.centreId,
      groupLeaderId: group.groupLeaderId || '',
      groupLeaderName: group.groupLeaderName || '',
      collectionDay: group.collectionDay || 'Monday',
    })
    setEditModalOpen(true)
  }

  const handleLeaderChange = (customerId: string) => {
    const member = memberOptions.find((m) => m.value === customerId)
    setEditFormData((prev) => ({
      ...prev,
      groupLeaderId: customerId,
      groupLeaderName: member?.label || '',
    }))
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGroup) return
    if (!editFormData.name.trim()) {
      toast.error('Group name is required')
      return
    }
    if (!editFormData.branchId || !editFormData.centreId) {
      toast.error('Select branch and centre')
      return
    }

    try {
      const centreRes = await api.centres.getById(editFormData.centreId)
      const selectedCentre = centreRes
      const effectiveBranchId =
        currentRole !== 'SUPER_ADMIN'
          ? currentUser?.branchId || selectedGroup.branchId
          : editFormData.branchId
      const branch = branches.find((b) => b.id === effectiveBranchId || b.branchId === effectiveBranchId)

      const targetId = selectedGroup.id || selectedGroup.groupId
      await updateGroup(targetId, {
        name: editFormData.name.trim(),
        branchId: effectiveBranchId,
        branchName: branch?.name || selectedCentre?.branchName || selectedGroup.branchName,
        centreId: selectedCentre?.centreId || selectedCentre?.id || editFormData.centreId,
        centreName: selectedCentre?.name || selectedGroup.centreName,
        groupLeaderId: editFormData.groupLeaderId || '',
        groupLeaderName: editFormData.groupLeaderName || '',
        collectionDay: editFormData.collectionDay,
      })
      refetch()
      toast.success(`Group "${editFormData.name}" saved`)
      setEditModalOpen(false)
      setSelectedGroup(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update group')
    }
  }

  const handleConfirmDelete = (group: Group) => {
    setConfirmDetails({
      title: `Delete Group "${group.name}"?`,
      description: `Are you sure you want to permanently delete group ${group.groupId}? It must not contain active borrower records.`,
      action: async () => {
        try {
          const targetId = group.id || group.groupId
          await deleteGroup(targetId)
          refetch()
          toast.success(`Group "${group.name}" deleted successfully.`)
        } catch (err: any) {
          toast.error(err?.message || 'Failed to delete group')
        }
      },
    })
    setConfirmOpen(true)
  }

  const openDetails = (group: Group) => {
    navigate(`/groups/${group.groupId || group.id}`)
  }

  const columns: DataTableColumn<Group>[] = [
    {
      header: 'Group ID',
      accessorKey: 'groupId',
      cell: (row) => (
        <button
          type="button"
          className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs whitespace-nowrap hover:underline"
          onClick={() => openDetails(row)}
        >
          {row.groupId}
        </button>
      ),
    },
    {
      header: 'Group Name',
      accessorKey: 'name',
      cell: (row) => (
        <button type="button" className="text-left whitespace-nowrap hover:underline" onClick={() => openDetails(row)}>
          <div className="font-bold text-foreground text-xs">{row.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.centreName}</div>
        </button>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs text-foreground/80 font-medium whitespace-nowrap">{row.branchName}</span>
      ),
    },
    {
      header: 'Group Leader',
      accessorKey: 'groupLeaderName',
      cell: (row) => (
        <span className="text-xs font-semibold text-foreground whitespace-nowrap">
          {row.groupLeaderName || 'Not assigned'}
        </span>
      ),
    },
    {
      header: 'Members',
      accessorKey: 'membersCount',
      cell: (row) => (
        <span className="font-bold text-foreground text-xs whitespace-nowrap">
          {row.membersCount || 0} Members
        </span>
      ),
    },
    {
      header: 'Collection Day',
      accessorKey: 'collectionDay',
      cell: (row) => <span className="text-xs text-muted-foreground whitespace-nowrap">{row.collectionDay}</span>,
    },
    {
      header: 'Field Officer',
      accessorKey: 'fieldOfficerName',
      cell: (row) => <span className="text-xs text-foreground/80 whitespace-nowrap">{row.fieldOfficerName}</span>,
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
            extraActions={[
              {
                label: 'View Members',
                icon: Users,
                onClick: () => navigate(`/groups/${row.groupId || row.id}`),
              },
            ]}
          />
        </div>
      ),
    },
  ]

  const filters = [
    ...hierarchyFilters(branches),
    fieldOfficerFilter(),
    {
      key: 'collectionDay',
      label: 'Collection Day',
      options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => ({
        value: d,
        label: d,
      })),
    },
  ]

  const branchOptions = branches.map((b) => ({
    value: b.branchId || b.id,
    label: b.name,
  }))
  const dayOptions = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => ({
    value: d,
    label: d,
  }))

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Groups"
        description="Groups under a centre"
        data={groupItems}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        columns={columns}
        searchPlaceholder="Search groups by name, leader, ID or branch..."
        searchFields={['name', 'groupId', 'groupLeaderName', 'centreName', 'branchName']}
        filters={filters}
        bulkActions={bulkActions}
        onAdd={canManage ? handleOpenCreate : undefined}
        addLabel="Create Group"
      />

      <PanelFormDialog
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="New group"
        description="Select branch first, then centre. Leader is chosen later from members."
        onSubmit={handleCreateSubmit}
        submitLabel="Register Group"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="create-group-name" className="text-xs font-semibold">
              Group Name *
            </Label>
            <Input
              id="create-group-name"
              value={createFormData.name}
              onChange={(e) => setCreateFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Durga Mahila Sangha"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Branch *</Label>
              <ApnaSelect
                value={createFormData.branchId}
                onChange={handleBranchChangeCreate}
                options={branchOptions}
                placeholder="Select branch"
                triggerClassName="h-9 text-xs"
                disabled={currentRole !== 'SUPER_ADMIN'}
                searchable={branchOptions.length > 8}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Centre *</Label>
              <ApnaSelect
                value={createFormData.centreId}
                onChange={(val) => {
                  const centre = createCentreOptions.find((c) => c.value === val)
                  setCreateFormData((p) => ({
                    ...p,
                    centreId: val,
                    collectionDay: centre?.meta || p.collectionDay,
                  }))
                }}
                options={createCentreOptions}
                triggerClassName="h-9 text-xs"
                placeholder={
                  !createCentreEnabled
                    ? 'Select branch first'
                    : createCentresLoading
                      ? 'Loading centres...'
                      : createCentreOptions.length === 0
                        ? 'No centres in this branch'
                        : 'Select centre'
                }
                disabled={!createCentreEnabled || createCentresLoading}
                searchable={createCentreOptions.length > 5}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Collection Day *</Label>
            <ApnaSelect
              value={createFormData.collectionDay}
              onChange={(val: any) => setCreateFormData((p) => ({ ...p, collectionDay: val }))}
              options={dayOptions}
              triggerClassName="h-9 text-xs"
              placement="top"
            />
          </div>

          <div className="p-3 rounded-lg border border-blue-100 bg-blue-50/50 text-[11px] text-blue-800 flex items-start gap-2">
            <Users className="size-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              Group starts with 0 members — no leader yet. After members are onboarded, open Edit and pick the
              group leader from those members.
            </span>
          </div>
        </div>
      </PanelFormDialog>

      <PanelFormDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title="Edit group"
        description={
          selectedGroup
            ? `Update details for ${selectedGroup.name} (${selectedGroup.groupId})`
            : 'Update group details'
        }
        onSubmit={handleEditSubmit}
        submitLabel="Save Changes"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="edit-group-name" className="text-xs font-semibold">
              Group Name *
            </Label>
            <Input
              id="edit-group-name"
              value={editFormData.name}
              onChange={(e) => setEditFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Durga Mahila Sangha"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Branch *</Label>
              <ApnaSelect
                value={editFormData.branchId}
                onChange={handleBranchChangeEdit}
                options={branchOptions}
                placeholder="Select branch"
                triggerClassName="h-9 text-xs"
                disabled={currentRole !== 'SUPER_ADMIN'}
                searchable={branchOptions.length > 8}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Centre *</Label>
              <ApnaSelect
                value={editFormData.centreId}
                onChange={(val) => setEditFormData((p) => ({ ...p, centreId: val }))}
                options={editCentreOptions}
                triggerClassName="h-9 text-xs"
                placeholder={
                  !editCentreEnabled
                    ? 'Select branch first'
                    : editCentresLoading
                      ? 'Loading centres...'
                      : editCentreOptions.length === 0
                        ? 'No centres in this branch'
                        : 'Select centre'
                }
                disabled={!editCentreEnabled || editCentresLoading}
                searchable={editCentreOptions.length > 5}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Group Leader</Label>
              <ApnaSelect
                value={editFormData.groupLeaderId}
                onChange={handleLeaderChange}
                options={memberOptions}
                triggerClassName="h-9 text-xs"
                clearable
                placeholder={
                  !membersEnabled
                    ? 'Open group with members'
                    : membersLoading
                      ? 'Loading members...'
                      : memberOptions.length === 0
                        ? 'No members yet — add customers first'
                        : 'Select member as leader'
                }
                disabled={!membersEnabled || membersLoading || memberOptions.length === 0}
                searchable={memberOptions.length > 5}
                placement="top"
              />
              <p className="text-[10px] text-slate-500">Leader must be an existing member of this group.</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Collection Day *</Label>
              <ApnaSelect
                value={editFormData.collectionDay}
                onChange={(val: any) => setEditFormData((p) => ({ ...p, collectionDay: val }))}
                options={dayOptions}
                triggerClassName="h-9 text-xs"
                placement="top"
              />
            </div>
          </div>
        </div>
      </PanelFormDialog>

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

export default GroupsPage
