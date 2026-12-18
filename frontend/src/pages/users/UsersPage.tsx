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
import { User, UserRole } from '@/types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  UserX,
  UserCheck,
  Building2,
  Download,
  Shield,
} from 'lucide-react'
import { toast } from 'sonner'

export const UsersPage: React.FC = () => {
  usePageData(['branches'])
  const navigate = useNavigate()
  const { branches, addUser, updateUserStatus, deleteUser, currentUser } = useStore()

  const {
    data: userItems,
    pagination,
    loading,
    handleQueryChange,
    refetch,
  } = useServerTable<User>({
    fetchFn: api.users.getAll,
    defaultLimit: 10,
    transform: (u: any) => ({
      ...u,
      id: u.employeeId || (u._id ? String(u._id) : u.id),
    }),
  })
  const [modalOpen, setModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<User | null>(null)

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

  const defaultBranchId = currentUser?.role !== 'SUPER_ADMIN' && currentUser?.branchId
    ? currentUser.branchId
    : (branches[0]?.id || '')

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    role: 'FIELD_OFFICER' as UserRole,
    branchId: defaultBranchId,
  })

  const [editFormData, setEditFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    role: 'FIELD_OFFICER' as UserRole,
    branchId: branches[0]?.id || '',
    newPassword: '',
    confirmPassword: '',
  })

  const openDetails = (user: User) => {
    navigate(`/users/${user.employeeId || user.id}`)
  }

  const handleConfirmDelete = (user: User) => {
    if (user.id === currentUser?.id || user.employeeId === currentUser?.employeeId) {
      toast.error('You cannot delete your own logged-in account.')
      return
    }

    setConfirmDetails({
      title: `Delete user "${user.name}"?`,
      description: `Are you sure you want to permanently delete account ${user.employeeId} (${user.role})? This user will immediately lose access.`,
      action: async () => {
        try {
          await deleteUser(user.id || user.employeeId)
          refetch()
          toast.success(`User "${user.name}" deleted`)
        } catch (err: any) {
          toast.error(err?.message || 'Failed to delete staff member')
        }
      },
    })
    setConfirmOpen(true)
  }

  const handleOpenEdit = (user: User) => {
    setSelectedUserForEdit(user)
    setEditFormData({
      name: user.name || '',
      mobile: user.mobile || '',
      email: user.email || '',
      role: user.role || 'FIELD_OFFICER',
      branchId: user.branchId || branches[0]?.id || '',
      newPassword: '',
      confirmPassword: '',
    })
    setEditModalOpen(true)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name || !formData.mobile || !formData.email) {
      toast.error('Name, mobile and email are required')
      return
    }

    const effectiveBranchId = currentUser?.role !== 'SUPER_ADMIN' ? currentUser?.branchId : formData.branchId
    const branch = branches.find((b) => b.id === effectiveBranchId || b.branchId === effectiveBranchId)
    const effectiveBranchName = branch?.name || currentUser?.branchName || ''
    if (formData.role !== 'SUPER_ADMIN' && !effectiveBranchId) {
      toast.error('Branch is required for this role')
      return
    }

    await addUser({
      name: formData.name.trim(),
      mobile: formData.mobile.trim(),
      email: formData.email.trim().toLowerCase(),
      role: formData.role,
      branchId: effectiveBranchId,
      branchName: effectiveBranchName,
    })

    refetch()
    toast.success(`User ${formData.name} added`)
    setModalOpen(false)
    setFormData({
      name: '',
      mobile: '',
      email: '',
      role: 'FIELD_OFFICER',
      branchId: defaultBranchId,
    })
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUserForEdit) return
    if (!editFormData.name || !editFormData.mobile || !editFormData.email) {
      toast.error('Name, mobile and email are required')
      return
    }
    if (editFormData.newPassword || editFormData.confirmPassword) {
      if (editFormData.newPassword.length < 6) {
        toast.error('New password must be at least 6 characters')
        return
      }
      if (editFormData.newPassword !== editFormData.confirmPassword) {
        toast.error('Password confirmation does not match')
        return
      }
    }

    const effectiveBranchId =
      currentUser?.role !== 'SUPER_ADMIN'
        ? currentUser?.branchId || selectedUserForEdit.branchId
        : editFormData.branchId
    const branch = branches.find(
      (b) => b.id === effectiveBranchId || b.branchId === effectiveBranchId
    )
    const effectiveBranchName = branch?.name || selectedUserForEdit.branchName || ''
    const targetId = selectedUserForEdit.employeeId || selectedUserForEdit.id

    try {
      await api.users.update(targetId, {
        name: editFormData.name.trim(),
        mobile: editFormData.mobile.trim(),
        email: editFormData.email.trim().toLowerCase(),
        role: editFormData.role,
        branchId: effectiveBranchId,
        branchName: effectiveBranchName,
        ...(editFormData.newPassword ? { password: editFormData.newPassword } : {}),
      })
      refetch()
      toast.success(
        editFormData.newPassword
          ? `Updated ${editFormData.name} and set new password`
          : `Updated staff details for ${editFormData.name}`
      )
      setEditModalOpen(false)
      setSelectedUserForEdit(null)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update user')
    }
  }

  const columns: DataTableColumn<User>[] = [
    {
      header: 'Employee ID',
      accessorKey: 'employeeId',
      cell: (row) => (
        <button
          type="button"
          className="font-mono font-bold text-blue-600 text-xs whitespace-nowrap hover:underline"
          onClick={() => openDetails(row)}
        >
          {row.employeeId}
        </button>
      ),
    },
    {
      header: 'Name',
      accessorKey: 'name',
      cell: (row) => (
        <button type="button" className="flex items-center gap-2.5 whitespace-nowrap text-left hover:underline" onClick={() => openDetails(row)}>
          <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
            {row.avatarUrl ? (
              <img src={row.avatarUrl} alt={row.name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-slate-700">{row.name.charAt(0)}</span>
            )}
          </div>
          <div>
            <div className="font-bold text-slate-900 text-xs whitespace-nowrap">{row.name}</div>
            <div className="text-[11px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
              {row.email} • {row.mobile}
            </div>
          </div>
        </button>
      ),
    },
    {
      header: 'System Role',
      accessorKey: 'role',
      cell: (row) => {
        const roleLabels: Record<string, { label: string; color: string }> = {
          SUPER_ADMIN: { label: 'Super Admin', color: 'bg-purple-50 text-purple-700 border-purple-200' },
          BRANCH_MANAGER: { label: 'Branch Manager', color: 'bg-blue-50 text-blue-700 border-blue-200' },
          ACCOUNTANT: { label: 'Accountant', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          FIELD_OFFICER: { label: 'Field Officer', color: 'bg-amber-50 text-amber-700 border-amber-200' },
        }
        const conf = roleLabels[row.role] || { label: row.role, color: 'bg-slate-100 text-slate-700 border-slate-200' }
        return (
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${conf.color}`}>
            <Shield className="size-3 shrink-0" />
            {conf.label}
          </span>
        )
      },
    },
    {
      header: 'Branch',
      cell: (row) => (
        <div className="text-xs text-slate-800 flex items-center gap-1 whitespace-nowrap">
          <Building2 className="size-3 text-slate-400 shrink-0" />
          <span>{row.branchName || 'Head Office'}</span>
        </div>
      ),
    },
    {
      header: 'Joining Date',
      accessorKey: 'joiningDate',
      cell: (row) => <span className="text-xs text-slate-500 whitespace-nowrap">{row.joiningDate}</span>,
    },
    {
      header: 'Account Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => {
        const canDelete =
          currentUser?.role === 'SUPER_ADMIN' &&
          row.id !== currentUser.id &&
          row.employeeId !== currentUser.employeeId

        return (
          <div className="flex justify-end">
            <PanelRowActions
              onView={() => openDetails(row)}
              onEdit={() => handleOpenEdit(row)}
              onDelete={canDelete ? () => handleConfirmDelete(row) : undefined}
              extraActions={[
                {
                  label: row.status === 'ACTIVE' ? 'Deactivate' : 'Activate',
                  icon: row.status === 'ACTIVE' ? UserX : UserCheck,
                  destructive: row.status === 'ACTIVE',
                  onClick: async () => {
                    const newStatus = row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
                    await updateUserStatus(row.id, newStatus)
                    refetch()
                    toast.info(`${row.name} is now ${newStatus}`)
                  },
                },
              ]}
            />
          </div>
        )
      },
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchId',
      label: 'Branch',
      options: branches
        .map((b) => ({ value: (b as any).branchId || b.id || '', label: b.name }))
        .filter((b) => b.value),
    },
    {
      key: 'role',
      label: 'Role',
      dependsOn: 'branchId',
      placeholder: 'Select branch first',
      options: [
        { value: 'SUPER_ADMIN', label: 'Super Admin' },
        { value: 'BRANCH_MANAGER', label: 'Branch Manager' },
        { value: 'ACCOUNTANT', label: 'Accountant' },
        { value: 'FIELD_OFFICER', label: 'Field Officer' },
      ],
    },
    {
      key: 'status',
      label: 'Status',
      dependsOn: 'branchId',
      placeholder: 'Select branch first',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'INACTIVE', label: 'Inactive' },
      ],
    },
  ]

  const roleOptions =
    currentUser?.role === 'SUPER_ADMIN'
      ? [
          { value: 'SUPER_ADMIN', label: 'Super Admin (Full HQ Access)' },
          { value: 'BRANCH_MANAGER', label: 'Branch Manager (Loan Approvals & Branch Ops)' },
          { value: 'ACCOUNTANT', label: 'Accountant (Cash, Vault & Disbursals)' },
          { value: 'FIELD_OFFICER', label: 'Field Officer (Centres, Groups & Collections)' },
        ]
      : [
          { value: 'BRANCH_MANAGER', label: 'Branch Manager (Additional Manager in Branch)' },
          { value: 'ACCOUNTANT', label: 'Accountant (Cash, Vault & Disbursals)' },
          { value: 'FIELD_OFFICER', label: 'Field Officer (Centres, Groups & Collections)' },
        ]

  const branchOptions =
    currentUser?.role === 'SUPER_ADMIN'
      ? branches.map((b) => ({ value: b.id || b.branchId || '', label: b.name }))
      : branches
          .filter(
            (b) =>
              b.id === currentUser?.branchId ||
              b.branchId === currentUser?.branchId ||
              b.name === currentUser?.branchName
          )
          .map((b) => ({ value: b.id || b.branchId || '', label: b.name }))

  const bulkActions: BulkActionItem<User>[] = [
    {
      id: 'bulk-activate-users',
      label: 'Activate Selected Accounts',
      icon: UserCheck,
      onSelect: async (selected: User[]) => {
        try {
          await Promise.all(
            selected.map((u) =>
              api.users.updateStatus(u.id || (u as any)._id, 'ACTIVE')
            )
          )
          toast.success(`Activated ${selected.length} staff account(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to activate staff accounts')
        }
      },
    },
    {
      id: 'bulk-deactivate-users',
      label: 'Deactivate Selected Accounts',
      icon: UserX,
      destructive: true,
      onSelect: async (selected: User[]) => {
        try {
          await Promise.all(
            selected.map((u) =>
              api.users.updateStatus(u.id || (u as any)._id, 'INACTIVE')
            )
          )
          toast.error(`Deactivated ${selected.length} staff account(s)`)
          refetch()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to deactivate staff accounts')
        }
      },
    },
    {
      id: 'bulk-export-users',
      label: 'Export selected',
      icon: Download,
      onSelect: (selected: User[]) => {
        toast.success(`Exporting ${selected.length} staff record(s)`)
      },
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Users"
        description="People who can log in"
        data={userItems}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        columns={columns}
        searchPlaceholder="Search employees by name, mobile, email, or role..."
        searchFields={['name', 'email', 'mobile', 'employeeId', 'role', 'branchName']}
        filters={filters}
        bulkActions={bulkActions}
        onAdd={() => setModalOpen(true)}
        addLabel="Add user"
        exportFilename="staff_master_directory"
      />

      {/* Add User Modal */}
      <PanelFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add user"
        description="Name, role and branch"
        onSubmit={handleCreateSubmit}
        submitLabel="Save"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="staff-name" className="text-xs font-semibold">Full Name *</Label>
            <Input
              id="staff-name"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Ramesh Kumar"
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="staff-mobile" className="text-xs font-semibold">Mobile Number *</Label>
              <Input
                id="staff-mobile"
                value={formData.mobile}
                onChange={(e) => setFormData((p) => ({ ...p, mobile: e.target.value }))}
                placeholder="10-digit mobile"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="staff-email" className="text-xs font-semibold">Work Email *</Label>
              <Input
                id="staff-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="staff@etyonfoundation.org"
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Operational Role *</Label>
              <ApnaSelect
                value={formData.role}
                onChange={(val: any) => setFormData((p) => ({ ...p, role: val }))}
                options={roleOptions}
                triggerClassName="h-9 text-xs"
                placement="top"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Assigned Branch *</Label>
              <ApnaSelect
                value={formData.branchId}
                onChange={(val) => setFormData((p) => ({ ...p, branchId: val }))}
                options={branchOptions}
                triggerClassName="h-9 text-xs"
                disabled={currentUser?.role !== 'SUPER_ADMIN'}
                placement="top"
              />
            </div>
          </div>
        </div>
      </PanelFormDialog>

      {/* Edit User Modal */}
      <PanelFormDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title={`Edit ${selectedUserForEdit?.name || 'user'}`}
        description="Update staff contact information, role, or change assigned branch"
        onSubmit={handleEditSubmit}
        submitLabel="Save Changes"
        cancelLabel="Cancel"
        size="md"
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Full Name *</Label>
            <Input
              value={editFormData.name}
              onChange={(e) => setEditFormData((p) => ({ ...p, name: e.target.value }))}
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Mobile Number *</Label>
              <Input
                value={editFormData.mobile}
                onChange={(e) => setEditFormData((p) => ({ ...p, mobile: e.target.value }))}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Work Email *</Label>
              <Input
                type="email"
                value={editFormData.email}
                onChange={(e) => setEditFormData((p) => ({ ...p, email: e.target.value }))}
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Operational Role *</Label>
              <ApnaSelect
                value={editFormData.role}
                onChange={(val: any) => setEditFormData((p) => ({ ...p, role: val }))}
                options={roleOptions}
                triggerClassName="h-9 text-xs"
                placement="top"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Assigned Branch *</Label>
              <ApnaSelect
                value={editFormData.branchId}
                onChange={(val) => setEditFormData((p) => ({ ...p, branchId: val }))}
                options={branchOptions}
                triggerClassName="h-9 text-xs"
                disabled={currentUser?.role !== 'SUPER_ADMIN'}
                placement="top"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
            <div>
              <p className="text-xs font-semibold text-slate-800">Change password</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Leave blank to keep the current password. Min 6 characters.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">New password</Label>
                <Input
                  type="password"
                  value={editFormData.newPassword}
                  onChange={(e) => setEditFormData((p) => ({ ...p, newPassword: e.target.value }))}
                  className="h-9 text-xs bg-white"
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Confirm password</Label>
                <Input
                  type="password"
                  value={editFormData.confirmPassword}
                  onChange={(e) => setEditFormData((p) => ({ ...p, confirmPassword: e.target.value }))}
                  className="h-9 text-xs bg-white"
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>
        </div>
      </PanelFormDialog>

      {/* CONFIRM DELETE STAFF DIALOG */}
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

export default UsersPage
