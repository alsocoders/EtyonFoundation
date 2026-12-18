import React from 'react'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  useServerTable,
  BulkActionItem,
} from '@/components/common'
import { AuditLogItem } from '@/types'
import { ShieldCheck, Download } from 'lucide-react'
import { toast } from 'sonner'

export const AuditLogsPage: React.FC = () => {
  const {
    data: auditLogs,
    pagination,
    loading,
    handleQueryChange,
  } = useServerTable<AuditLogItem>({
    fetchFn: api.auditLogs.getAll,
  })

  const bulkActions: BulkActionItem<AuditLogItem>[] = [
    {
      id: 'bulk-export-audit',
      label: 'Export Selected Audit Trails',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} audit trail record(s)`)
      },
    },
  ]

  const columns: DataTableColumn<AuditLogItem>[] = [
    {
      header: 'Staff User',
      cell: (row) => (
        <div>
          <div className="font-bold text-foreground text-xs">{row.userName}</div>
          <div className="text-[11px] text-muted-foreground font-medium">{row.role.replace(/_/g, ' ')}</div>
        </div>
      ),
    },
    {
      header: 'Module & Action',
      cell: (row) => (
        <div className="text-xs">
          <span className="font-semibold text-foreground">{row.action}</span>
          <span className="text-[11px] text-blue-600 dark:text-blue-400 block">{row.module}</span>
        </div>
      ),
    },
    {
      header: 'Target Record ID',
      accessorKey: 'recordId',
      cell: (row) => (
        <span className="font-mono font-semibold text-foreground text-xs bg-muted px-2 py-0.5 rounded">
          {row.recordId}
        </span>
      ),
    },
    {
      header: 'Audit Description & Values',
      cell: (row) => (
        <div className="text-xs max-w-md">
          <div className="text-foreground font-medium">{row.remarks}</div>
          {row.oldValue && (
            <div className="text-[11px] text-rose-600 line-through mt-0.5">{row.oldValue}</div>
          )}
          {row.newValue && (
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">{row.newValue}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Timestamp',
      cell: (row) => (
        <div className="text-xs text-muted-foreground">
          <div>{row.date}</div>
          <div className="text-[11px] text-muted-foreground/70">{row.time}</div>
        </div>
      ),
    },
  ]

  const filters: DataTableFilterConfig[] = [
    {
      key: 'module',
      label: 'Module',
      options: [
        { value: 'Loan Application', label: 'Loan Applications' },
        { value: 'Cash Verification', label: 'Cash Verification' },
        { value: 'Bank Deposit', label: 'Bank Deposits' },
        { value: 'Customer Registration', label: 'Customer KYC' },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Audit"
        description="Who changed what"
        data={auditLogs}
        columns={columns}
        searchPlaceholder="Search audit logs by user, action, module, or record ID..."
        searchFields={['userName', 'action', 'module', 'recordId', 'remarks']}
        filters={filters}
        toolbarExtra={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
            <ShieldCheck className="size-3.5" />
            <span>Immutable Ledger</span>
          </span>
        }
        exportFilename="audit_compliance_trail"
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        isLoading={loading}
        bulkActions={bulkActions}
      />
    </div>
  )
}

export default AuditLogsPage
