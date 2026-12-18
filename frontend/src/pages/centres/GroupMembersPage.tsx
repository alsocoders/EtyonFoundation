import React, { useState } from 'react'
import { useStore } from '@/services/store'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelRowActions,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Customer } from '@/types'
import { Button } from '@/components/ui/button'
import { Eye, Crown, Building2, Download, CheckCircle2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

export const GroupMembersPage: React.FC = () => {
  const { groups, branches, centres } = useStore()
  const navigate = useNavigate()

  const {
    data: customers,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<Customer>({
    fetchFn: api.customers.getAll,
    defaultLimit: 10,
    transform: (c: any) => ({
      ...c,
      id: c.customerId || (c._id ? String(c._id) : c.id),
    }),
  })

  const bulkActions: BulkActionItem<Customer>[] = [
    {
      id: 'bulk-export-members',
      label: 'Export Selected Group Members',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} group member record(s)`)
      },
    },
  ]

  const columns: DataTableColumn<Customer>[] = [
    {
      header: 'Customer ID',
      accessorKey: 'customerId',
      cell: (row) => (
        <span className="font-mono font-bold text-indigo-700 text-xs">
          {row.customerId}
        </span>
      ),
    },
    {
      header: 'Member Name',
      accessorKey: 'fullName',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          {row.fullName === row.groupLeaderName && (
            <span title="Group Leader">
              <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            </span>
          )}
          <div>
            <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
              {row.fullName}
              {row.fullName === row.groupLeaderName && (
                <span className="text-[10px] text-amber-700 font-semibold px-1 rounded bg-amber-50 border border-amber-200">
                  Leader
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">Mobile: {row.mobileNumber}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Branch',
      accessorKey: 'branchName',
      cell: (row) => (
        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {row.branchName || 'Patna Main Branch'}
        </span>
      ),
    },
    {
      header: 'Group Name',
      accessorKey: 'groupName',
      cell: (row) => <span className="font-medium text-slate-800 text-xs">{row.groupName}</span>,
    },
    {
      header: 'Centre',
      accessorKey: 'centreName',
      cell: (row) => <span className="text-slate-600 text-xs">{row.centreName}</span>,
    },
    {
      header: 'KYC Status',
      cell: (row) => <StatusBadge status={row.kycStatus} />,
    },
    {
      header: 'Member Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (row) => (
          <PanelRowActions
            detailHref={`/customers/profile/${row.customerId || row.id || (row as any)._id}`}
          />
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'branchName',
      label: 'Branch',
      options: branches.map((b) => ({ value: b.name, label: b.name })),
    },
    {
      key: 'centreName',
      label: 'Centre',
      options: centres.map((c) => ({ value: c.name, label: c.name })),
    },
    {
      key: 'groupId',
      label: 'Group',
      allValue: 'all',
      options: groups.map((g) => ({ value: g.id, label: g.name })),
    },
    {
      key: 'fieldOfficerName',
      label: 'Field Officer',
      options: Array.from(new Set(customers.map((c) => c.fieldOfficerName).filter(Boolean))).map((fo) => ({
        value: fo,
        label: fo,
      })),
    },
    {
      key: 'kycStatus',
      label: 'KYC Status',
      options: [
        { value: 'VERIFIED', label: 'Verified' },
        { value: 'PENDING', label: 'Pending' },
        { value: 'REJECTED', label: 'Rejected' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Group members"
        description="Customers in a group"
        data={customers}
        columns={columns}
        searchPlaceholder="Search members by name, ID, phone, centre..."
        searchFields={['fullName', 'customerId', 'mobileNumber', 'groupName', 'centreName', 'branchName']}
        filters={filters}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
        exportFilename="shg_group_members_roster"
      />
    </div>
  )
}
