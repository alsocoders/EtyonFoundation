import React from 'react'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  BulkActionItem,
  PanelDataTableProps,
} from '@/components/common/PanelDataTable'

// Re-export PanelDataTable as DataTable for backward compatibility and enhanced usage
export type { DataTableColumn as Column, DataTableFilterConfig, BulkActionItem }

export interface LegacyDataTableProps<T extends Record<string, any>> {
  data: T[]
  columns: DataTableColumn<T>[]
  searchPlaceholder?: string
  searchFields?: (keyof T)[]
  pageSize?: number
  actions?: React.ReactNode
  emptyMessage?: string
  title?: string
  description?: string
  filters?: DataTableFilterConfig[]
  onAdd?: () => void
  addLabel?: string
  onBulkDelete?: (rows: T[]) => void | Promise<void>
  bulkActions?: BulkActionItem<T>[]
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder,
  searchFields,
  pageSize,
  actions,
  emptyMessage,
  title,
  description,
  filters,
  onAdd,
  addLabel,
  onBulkDelete,
  bulkActions,
}: LegacyDataTableProps<T>) {
  return (
    <PanelDataTable
      data={data}
      columns={columns}
      title={title}
      description={description}
      searchPlaceholder={searchPlaceholder}
      searchFields={searchFields}
      pageSize={pageSize}
      toolbarExtra={actions}
      emptyTitle={emptyMessage}
      filters={filters}
      onAdd={onAdd}
      addLabel={addLabel}
      onBulkDelete={onBulkDelete}
      bulkActions={bulkActions}
    />
  )
}

export { PanelDataTable }
export default DataTable
