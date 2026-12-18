import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronDown,
  Trash2,
  Download,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ApnaSelect } from '@/components/common/ApnaSelect'
import { PanelEmptyState } from '@/components/common/PanelEmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface DataTableColumn<T> {
  header: string
  accessorKey?: keyof T | string
  cell?: (row: T) => React.ReactNode
  render?: (row: T) => React.ReactNode
  key?: string
  sortable?: boolean
  align?: 'left' | 'right' | 'center'
  className?: string
}

export interface DataTableFilterOption {
  value: string
  label: string
}

export interface DataTableFilterConfig {
  key: string
  label: string
  type?: 'select' | 'text' | 'date'
  options?: DataTableFilterOption[]
  value?: string
  onChange?: (val: string) => void
  allValue?: string
  allLabel?: string
  placeholder?: string
  defaultValue?: string
  /** Parent filter key. Options stay empty until that parent has a value. */
  dependsOn?: string
  /** Load options from the server for the selected parent value. */
  loadOptions?: (parentValue: string) => Promise<DataTableFilterOption[]>
}

export interface BulkActionItem<T> {
  id: string
  label: string
  icon?: React.ComponentType<{ className?: string }>
  destructive?: boolean
  disabled?: boolean
  onSelect: (selectedRows: T[]) => void | Promise<void>
}

export interface ServerPaginationConfig {
  total: number
  page: number
  limit: number
  totalPages: number
  hasPrevPage?: boolean
  hasNextPage?: boolean
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  isLoading?: boolean
}

export interface PanelDataTableProps<T extends Record<string, any>> {
  data: T[]
  columns: DataTableColumn<T>[]
  title?: string
  cardTitle?: string
  description?: string
  cardDescription?: string
  searchPlaceholder?: string
  searchFields?: (keyof T)[]
  searchable?: boolean
  filters?: DataTableFilterConfig[]
  onAdd?: () => void
  addLabel?: string
  onBulkDelete?: (selectedRows: T[]) => void | Promise<void>
  bulkActions?: BulkActionItem<T>[]
  onExport?: (rows: T[]) => void
  exportFilename?: string
  pageSize?: number
  pageSizeOptions?: number[]
  getRowId?: (row: T) => string | number
  emptyTitle?: string
  emptyDescription?: string
  toolbarExtra?: React.ReactNode
  toolbarPrefix?: React.ReactNode
  className?: string
  tableClassName?: string
  tableMinWidth?: string
  countLabel?: string
  serverPagination?: ServerPaginationConfig
  searchValue?: string
  onSearchChange?: (term: string) => void
  onQueryChange?: (params: {
    page: number
    limit: number
    search: string
    filters: Record<string, string>
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }) => void
  defaultSortBy?: string
  defaultSortOrder?: 'asc' | 'desc'
  isLoading?: boolean
  debounceMs?: number
}

export function PanelDataTable<T extends Record<string, any>>({
  data = [],
  columns = [],
  title,
  cardTitle,
  description,
  cardDescription,
  searchPlaceholder = 'Search records...',
  searchFields,
  searchable = true,
  searchValue,
  filters = [],
  onAdd,
  addLabel = 'Add New',
  onBulkDelete,
  bulkActions = [],
  onExport,
  exportFilename = 'export_records',
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  getRowId = (row) => row.id ?? row._id ?? JSON.stringify(row),
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search query or filters.',
  toolbarExtra,
  toolbarPrefix,
  className,
  tableClassName,
  tableMinWidth,
  countLabel = 'records',
  serverPagination,
  onSearchChange,
  onQueryChange,
  defaultSortBy,
  defaultSortOrder = 'asc',
  isLoading,
  debounceMs = 350,
}: PanelDataTableProps<T>) {
  // Title & description resolution
  const effectiveTitle = cardTitle || title
  const effectiveDescription = cardDescription || description

  // 1. Search state
  const [searchTerm, setSearchTerm] = useState('')

  // 2. Filter drawer state - CLOSED BY DEFAULT matching shish-panel
  const [filterOpen, setFilterOpen] = useState(false)

  // 3. Filter values state
  const defaultFilterValues = useMemo(() => {
    const init: Record<string, string> = {}
    filters.forEach((f) => {
      init[f.key] = f.defaultValue !== undefined ? f.defaultValue : (f.allValue ?? 'all')
    })
    return init
  }, [filters])

  const [filterValues, setFilterValues] = useState<Record<string, string>>(defaultFilterValues)
  const [remoteOptions, setRemoteOptions] = useState<Record<string, DataTableFilterOption[]>>({})
  const filtersRef = useRef(filters)
  filtersRef.current = filters

  const cascadeKey = filters
    .filter((filter) => filter.loadOptions)
    .map((filter) => (filter.dependsOn ? `${filter.key}:${filterValues[filter.dependsOn] || ''}` : `${filter.key}:root`))
    .join('|')

  useEffect(() => {
    let cancelled = false
    filtersRef.current.forEach((filter) => {
      if (!filter.loadOptions) return
      if (filter.dependsOn) {
        const parent = filterValues[filter.dependsOn]
        if (!parent || parent === 'all' || parent === 'ALL') {
          setRemoteOptions((prev) => ({ ...prev, [filter.key]: [] }))
          return
        }
        filter.loadOptions(parent).then((options) => {
          if (!cancelled) setRemoteOptions((prev) => ({ ...prev, [filter.key]: options }))
        }).catch(() => {
          if (!cancelled) setRemoteOptions((prev) => ({ ...prev, [filter.key]: [] }))
        })
        return
      }
      filter.loadOptions('').then((options) => {
        if (!cancelled) setRemoteOptions((prev) => ({ ...prev, [filter.key]: options }))
      }).catch(() => {
        if (!cancelled) setRemoteOptions((prev) => ({ ...prev, [filter.key]: [] }))
      })
    })
    return () => {
      cancelled = true
    }
  }, [cascadeKey])

  // 4. Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set())

  // 5. Sorting state
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(
    defaultSortBy ? { key: defaultSortBy, direction: defaultSortOrder } : null
  )

  // 6. Pagination state
  const isServer = Boolean(serverPagination || onQueryChange)
  const [pageSize, setPageSize] = useState(serverPagination?.limit || initialPageSize)
  const [currentPage, setCurrentPage] = useState(serverPagination?.page || 1)

  // Sync internal page & size when serverPagination updates
  useEffect(() => {
    if (serverPagination) {
      if (serverPagination.page !== currentPage) setCurrentPage(serverPagination.page)
      if (serverPagination.limit !== pageSize) setPageSize(serverPagination.limit)
    }
  }, [serverPagination?.page, serverPagination?.limit])

  // Debounced search trigger for server-side queries
  const searchMountedRef = React.useRef(false)
  useEffect(() => {
    if (!searchMountedRef.current) {
      searchMountedRef.current = true
      return
    }
    const timer = setTimeout(() => {
      if (isServer && onQueryChange) {
        onQueryChange({
          page: 1,
          limit: pageSize,
          search: searchTerm.trim(),
          filters: filterValues,
          sortBy: sortConfig?.key,
          sortOrder: sortConfig?.direction,
        })
      }
      onSearchChange?.(searchTerm.trim())
    }, debounceMs)
    return () => clearTimeout(timer)
  }, [searchTerm, debounceMs])

  // Handler for sorting click
  const handleSort = (col: DataTableColumn<T>) => {
    const colKey = (col.accessorKey ? String(col.accessorKey) : col.key) || ''
    if (!colKey || col.sortable === false) return

    let nextDirection: 'asc' | 'desc' = 'asc'
    if (sortConfig && sortConfig.key === colKey) {
      nextDirection = sortConfig.direction === 'asc' ? 'desc' : 'asc'
    }

    const nextConfig = { key: colKey, direction: nextDirection }
    setSortConfig(nextConfig)

    if (isServer && onQueryChange) {
      onQueryChange({
        page: 1,
        limit: pageSize,
        search: searchTerm.trim(),
        filters: filterValues,
        sortBy: colKey,
        sortOrder: nextDirection,
      })
    }
  }

  // Handler for custom filter change
  const handleFilterChange = (key: string, value: string) => {
    const nextFilters = { ...filterValues, [key]: value }
    const clearChildren = (parentKey: string) => {
      filters.forEach((filter) => {
        if (filter.dependsOn === parentKey) {
          nextFilters[filter.key] = filter.allValue ?? 'all'
          clearChildren(filter.key)
        }
      })
    }
    clearChildren(key)
    setFilterValues(nextFilters)
    if (isServer && onQueryChange) {
      onQueryChange({
        page: 1,
        limit: pageSize,
        search: searchTerm.trim(),
        filters: nextFilters,
        sortBy: sortConfig?.key,
        sortOrder: sortConfig?.direction,
      })
    }
  }

  // Clear individual search
  const handleClearSearch = () => {
    setSearchTerm('')
    onSearchChange?.('')
    if (isServer && onQueryChange) {
      onQueryChange({
        page: 1,
        limit: pageSize,
        search: '',
        filters: filterValues,
        sortBy: sortConfig?.key,
        sortOrder: sortConfig?.direction,
      })
    }
  }

  // Calculate active filters count
  const activeFiltersCount = useMemo(() => {
    return filters.filter((f) => {
      const val = filterValues[f.key]
      const allVal = f.allValue ?? 'all'
      return val && val !== allVal
    }).length
  }, [filters, filterValues])

  const hasSearch = Boolean(searchTerm.trim())
  const totalActiveCount = activeFiltersCount + (hasSearch ? 1 : 0)

  // Filter items based on search and filters
  const filteredData = useMemo(() => {
    if (isServer) return data
    return data.filter((row) => {
      // Check search query
      if (hasSearch) {
        const query = searchTerm.toLowerCase().trim()
        let matchSearch = false

        if (searchFields && searchFields.length > 0) {
          matchSearch = searchFields.some((field) => {
            const val = row[field]
            return val !== undefined && val !== null && String(val).toLowerCase().includes(query)
          })
        } else {
          matchSearch = Object.values(row).some((val) => {
            if (typeof val === 'string' || typeof val === 'number') {
              return String(val).toLowerCase().includes(query)
            }
            return false
          })
        }

        if (!matchSearch) return false
      }

      // Check each custom filter
      for (const filter of filters) {
        const selectedVal = filterValues[filter.key]
        const allVal = filter.allValue ?? 'all'

        if (!selectedVal || selectedVal === allVal) continue

        const rowVal = String(row[filter.key] ?? '')

        if (filter.type === 'date') {
          if (rowVal && !rowVal.startsWith(selectedVal)) {
            return false
          }
        } else {
          if (rowVal.toLowerCase() !== selectedVal.toLowerCase()) {
            return false
          }
        }
      }

      return true
    })
  }, [isServer, data, searchTerm, searchFields, hasSearch, filters, filterValues])

  // Reset page when filters or search change (client-side only)
  useEffect(() => {
    if (!isServer) {
      setCurrentPage(1)
    }
  }, [isServer, searchTerm, filterValues, pageSize])

  // Client-side sorting fallback when not server-side
  const sortedData = useMemo(() => {
    if (isServer || !sortConfig) return filteredData
    return [...filteredData].sort((a, b) => {
      const valA = a[sortConfig.key]
      const valB = b[sortConfig.key]
      if (valA === valB) return 0
      if (valA === null || valA === undefined) return 1
      if (valB === null || valB === undefined) return -1
      const cmp = String(valA).localeCompare(String(valB), undefined, { numeric: true })
      return sortConfig.direction === 'asc' ? cmp : -cmp
    })
  }, [isServer, filteredData, sortConfig])

  // Pagination calculations
  const totalRecords = isServer ? (serverPagination?.total ?? data.length) : data.length
  const filteredCount = isServer ? (serverPagination?.total ?? data.length) : sortedData.length
  const totalPages = isServer
    ? (serverPagination?.totalPages ?? (Math.ceil(totalRecords / pageSize) || 1))
    : (Math.ceil(filteredCount / pageSize) || 1)
  const tableLoading = Boolean(isLoading || serverPagination?.isLoading)
  const paginatedData = useMemo(() => {
    if (isServer) return data
    const start = (currentPage - 1) * pageSize
    return sortedData.slice(start, start + pageSize)
  }, [isServer, data, sortedData, currentPage, pageSize])

  const handlePageChange = (newPage: number) => {
    if (isServer) {
      if (onQueryChange) {
        onQueryChange({
          page: newPage,
          limit: pageSize,
          search: searchTerm.trim(),
          filters: filterValues,
          sortBy: sortConfig?.key,
          sortOrder: sortConfig?.direction,
        })
      } else {
        serverPagination?.onPageChange?.(newPage)
      }
    } else {
      setCurrentPage(newPage)
    }
  }

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize)
    if (isServer) {
      if (onQueryChange) {
        onQueryChange({
          page: 1,
          limit: newSize,
          search: searchTerm.trim(),
          filters: filterValues,
          sortBy: sortConfig?.key,
          sortOrder: sortConfig?.direction,
        })
      } else {
        serverPagination?.onPageSizeChange?.(newSize)
      }
    } else {
      setCurrentPage(1)
    }
  }

  // Selection handlers
  const currentPageIds = useMemo(() => {
    return paginatedData.map((row) => getRowId(row))
  }, [paginatedData, getRowId])

  const isAllCurrentPageSelected =
    currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.has(id))
  const isSomeCurrentPageSelected =
    currentPageIds.some((id) => selectedIds.has(id)) && !isAllCurrentPageSelected

  const toggleSelectAll = () => {
    const next = new Set(selectedIds)
    if (isAllCurrentPageSelected) {
      currentPageIds.forEach((id) => next.delete(id))
    } else {
      currentPageIds.forEach((id) => next.add(id))
    }
    setSelectedIds(next)
  }

  const toggleSelectRow = (id: string | number) => {
    const next = new Set(selectedIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setSelectedIds(next)
  }

  const selectedCount = selectedIds.size

  const getSelectedRows = (): T[] => {
    return data.filter((row) => selectedIds.has(getRowId(row)))
  }

  // Clear filters
  const clearFilters = () => {
    setSearchTerm('')
    onSearchChange?.('')
    setFilterValues(defaultFilterValues)
    setSelectedIds(new Set())
    setSortConfig(defaultSortBy ? { key: defaultSortBy, direction: defaultSortOrder } : null)
    if (isServer && onQueryChange) {
      onQueryChange({
        page: 1,
        limit: pageSize,
        search: '',
        filters: defaultFilterValues,
        sortBy: defaultSortBy,
        sortOrder: defaultSortOrder,
      })
    }
  }

  // Export handler
  const handleExport = (rowsToExport: T[]) => {
    if (onExport) {
      onExport(rowsToExport)
      return
    }

    const rows = rowsToExport.length > 0 ? rowsToExport : filteredData
    if (!rows.length) return

    const headers = columns.map((col) => `"${col.header.replace(/"/g, '""')}"`).join(',')
    const csvRows = rows.map((row) =>
      columns
        .map((col) => {
          const val = col.accessorKey ? row[col.accessorKey] : ''
          return `"${String(val ?? '').replace(/"/g, '""')}"`
        })
        .join(',')
    )
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...csvRows].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `${exportFilename}_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const selectable = Boolean(onBulkDelete) || bulkActions.length > 0

  const resolvedMinWidth = useMemo(() => {
    if (tableMinWidth) return tableMinWidth
    const totalCols = columns.length + (selectable ? 1 : 0)
    if (totalCols >= 9) return 'min-w-[1200px]'
    if (totalCols >= 7) return 'min-w-[1050px]'
    if (totalCols >= 5) return 'min-w-[850px]'
    return 'min-w-full'
  }, [tableMinWidth, columns.length, selectable])

  return (
    <Card className={cn('overflow-hidden rounded-xl border border-slate-200/90 bg-white', className)}>
      {/* 1. Standard CardHeader matching shish-panel */}
      {(effectiveTitle || effectiveDescription || onAdd || filters.length > 0) && (
        <CardHeader className="border-b border-slate-200/80 bg-slate-50/40 px-4 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              {effectiveTitle && (
                <CardTitle className="text-sm font-semibold text-slate-900 tracking-tight">
                  {effectiveTitle}
                </CardTitle>
              )}
              {effectiveDescription && (
                <CardDescription className="text-xs text-slate-500 mt-0.5">
                  {effectiveDescription}
                </CardDescription>
              )}
            </div>

            {/* Header Right Actions Toolbar */}
            <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              {/* Clear filters button */}
              {totalActiveCount > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2.5 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              )}

              {/* Bulk Actions Dropdown (when items selected) */}
              {selectable && selectedCount > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1.5 px-2.5 text-xs font-semibold border-indigo-200 bg-indigo-50/60 text-indigo-700 cursor-pointer hover:bg-indigo-100"
                    >
                      Actions
                      <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[10px] font-bold leading-none text-white">
                        {selectedCount}
                      </span>
                      <ChevronDown className="size-3.5 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-44 p-1 rounded-xl shadow-lg border-slate-200">
                    <DropdownMenuItem
                      onClick={() => {
                        handleExport(getSelectedRows())
                        setSelectedIds(new Set())
                      }}
                      className="cursor-pointer gap-2 text-xs py-2"
                    >
                      <Download className="size-3.5 text-slate-500" />
                      Export Selected
                    </DropdownMenuItem>

                    {bulkActions.map((action) => {
                      const Icon = action.icon
                      return (
                        <DropdownMenuItem
                          key={action.id}
                          disabled={action.disabled}
                          onClick={() => {
                            action.onSelect(getSelectedRows())
                            setSelectedIds(new Set())
                          }}
                          className={cn(
                            'cursor-pointer gap-2 text-xs py-2',
                            action.destructive && 'text-rose-600 focus:text-rose-600 focus:bg-rose-50'
                          )}
                        >
                          {Icon && <Icon className="size-3.5" />}
                          {action.label}
                        </DropdownMenuItem>
                      )
                    })}

                    {onBulkDelete && (
                      <DropdownMenuItem
                        onClick={() => {
                          onBulkDelete(getSelectedRows())
                          setSelectedIds(new Set())
                        }}
                        className="cursor-pointer gap-2 text-xs py-2 text-rose-600 focus:text-rose-600 focus:bg-rose-50 font-medium"
                      >
                        <Trash2 className="size-3.5 text-rose-600" />
                        Delete ({selectedCount})
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {toolbarPrefix}
              {toolbarExtra}

              {/* Filters Toggle Button */}
              {filters.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant={filterOpen || activeFiltersCount > 0 ? 'default' : 'outline'}
                  className={cn(
                    'h-8 gap-1.5 px-2.5 text-xs font-medium cursor-pointer transition-colors',
                    filterOpen || activeFiltersCount > 0
                      ? 'bg-slate-900 text-white hover:bg-slate-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  )}
                  onClick={() => setFilterOpen((prev) => !prev)}
                >
                  {filterOpen ? (
                    <>
                      <X className="size-3.5" />
                      Close filters
                    </>
                  ) : (
                    <>
                      <SlidersHorizontal className="size-3.5" />
                      Filters
                      {activeFiltersCount > 0 && (
                        <span className="rounded-full bg-white/20 px-1.5 py-px text-[10px] font-semibold leading-none text-white">
                          {activeFiltersCount}
                        </span>
                      )}
                    </>
                  )}
                </Button>
              )}

              {/* Add New Button */}
              {onAdd && (
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1 px-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-2xs"
                  onClick={onAdd}
                >
                  <Plus className="size-3.5" />
                  {addLabel}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      )}

      {/* 2. Default Search Bar Row (visible when filter drawer is closed) */}
      {searchable && !filterOpen && (
        <div className="border-b border-slate-200/60 px-3.5 sm:px-4 py-2.5 bg-white">
          <div className="relative w-full sm:w-80 md:w-96 max-w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                onSearchChange?.(e.target.value)
              }}
              placeholder={searchPlaceholder}
              className="h-8.5 pl-9 pr-8 text-xs w-full bg-slate-50/60 border-slate-200 focus-visible:bg-white focus-visible:ring-1 focus-visible:ring-blue-500 rounded-lg"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-200/60 transition-colors"
                title="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Inline Filter Grid (visible when Filters button is toggled open) */}
      {filterOpen && filters.length > 0 && (
        <div className="border-b border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4 duration-150 animate-in fade-in-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {searchable && (
              <div className="space-y-1">
                <Label className="text-xs text-slate-500 font-medium">Search</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value)
                      onSearchChange?.(e.target.value)
                    }}
                    placeholder={searchPlaceholder}
                    className="h-8.5 pl-9 pr-8 text-xs w-full bg-white border-slate-200 focus-visible:ring-1 focus-visible:ring-blue-500 rounded-lg"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-200/60 transition-colors"
                      title="Clear search"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {filters.map((filter) => {
              const currentVal = filterValues[filter.key] ?? (filter.allValue ?? 'all')
              const allValue = filter.allValue ?? 'all'
              const allLabel = filter.allLabel ?? 'All'

              if (filter.type === 'date') {
                return (
                  <div key={filter.key} className="space-y-1">
                    <Label className="text-xs text-slate-500 font-medium">{filter.label}</Label>
                    <Input
                      type="date"
                      value={currentVal === allValue ? '' : currentVal}
                      onChange={(e) => handleFilterChange(filter.key, e.target.value || allValue)}
                      className="h-8.5 w-full bg-white text-xs border-slate-200 rounded-lg"
                    />
                  </div>
                )
              }

              const parentValue = filter.dependsOn ? filterValues[filter.dependsOn] : 'ready'
              const waitingForParent = Boolean(filter.dependsOn) && (!parentValue || parentValue === 'all' || parentValue === 'ALL')
              const loaded = filter.loadOptions ? remoteOptions[filter.key] || [] : filter.options ?? []
              const optionsList = waitingForParent
                ? [{ value: allValue, label: filter.placeholder || 'Select the previous filter first' }]
                : [{ value: allValue, label: allLabel }, ...loaded]

              return (
                <div key={filter.key} className="space-y-1">
                  <Label className="text-xs text-slate-500 font-medium">{filter.label}</Label>
                  <ApnaSelect
                    value={waitingForParent ? allValue : currentVal}
                    onChange={(next) => handleFilterChange(filter.key, next)}
                    options={optionsList}
                    disabled={waitingForParent}
                    placeholder={waitingForParent ? filter.placeholder || 'Select the previous filter first' : filter.placeholder ?? filter.label}
                    searchable={loaded.length > 6}
                    triggerClassName="h-8.5 bg-white text-xs border-slate-200 rounded-lg"
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* 4. Data Table Body & Empty State */}
      <div className="space-y-0 relative">
        {tableLoading && paginatedData.length > 0 && (
          <div className="h-0.5 w-full bg-blue-100 overflow-hidden">
            <div className="h-full bg-blue-600 animate-pulse w-full" />
          </div>
        )}
        {paginatedData.length === 0 && !tableLoading ? (
          <div>
            <PanelEmptyState
              title={totalActiveCount > 0 ? 'No matching records' : emptyTitle}
              description={
                totalActiveCount > 0
                  ? 'Try clearing or adjusting your search query and filters.'
                  : emptyDescription
              }
              actionLabel={totalActiveCount > 0 ? 'Clear all filters' : onAdd ? addLabel : undefined}
              onAction={totalActiveCount > 0 ? clearFilters : onAdd}
            />
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className={cn('w-full caption-bottom text-sm', resolvedMinWidth, tableClassName)}>
              <TableHeader className="bg-slate-50/60 border-b border-slate-200/80">
                <TableRow className="hover:bg-transparent">
                  {selectable && (
                    <TableHead className="w-10 px-3">
                      <Checkbox
                        checked={isAllCurrentPageSelected ? true : isSomeCurrentPageSelected ? 'indeterminate' : false}
                        onCheckedChange={toggleSelectAll}
                        aria-label="Select all current page rows"
                      />
                    </TableHead>
                  )}
                  {columns.map((col, idx) => {
                    const colKey = (col.accessorKey ? String(col.accessorKey) : col.key) || ''
                    const isSortable = Boolean(colKey && col.sortable !== false)
                    const isCurrentSort = sortConfig?.key === colKey

                    return (
                      <TableHead
                        key={colKey || idx}
                        onClick={() => isSortable && handleSort(col)}
                        className={cn(
                          'text-xs font-semibold text-slate-600 uppercase tracking-wider py-2.5 px-3.5 whitespace-nowrap select-none',
                          isSortable && 'cursor-pointer hover:bg-slate-100/90 hover:text-slate-900 transition-colors',
                          col.className
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{col.header}</span>
                          {isSortable && (
                            <span className="inline-flex shrink-0">
                              {isCurrentSort ? (
                                sortConfig.direction === 'asc' ? (
                                  <ArrowUp className="size-3.5 text-blue-600 font-bold" />
                                ) : (
                                  <ArrowDown className="size-3.5 text-blue-600 font-bold" />
                                )
                              ) : (
                                <ArrowUpDown className="size-3 opacity-35 hover:opacity-100" />
                              )}
                            </span>
                          )}
                        </div>
                      </TableHead>
                    )
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableLoading && paginatedData.length === 0
                  ? Array.from({ length: 8 }).map((_, index) => (
                      <TableRow key={`skeleton-${index}`} className="border-b border-slate-100">
                        {selectable && (
                          <TableCell className="w-10 px-3">
                            <Skeleton className="size-4" />
                          </TableCell>
                        )}
                        {columns.map((col, cIdx) => (
                          <TableCell key={cIdx} className={cn('px-3.5 py-3', col.className)}>
                            <Skeleton className={cn('h-4', ['w-28', 'w-40', 'w-24', 'w-32', 'w-20'][cIdx % 5])} />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : null}
                {paginatedData.map((row, index) => {
                  const rowId = getRowId(row)
                  const isSelected = selectedIds.has(rowId)

                  return (
                    <TableRow
                      key={String(rowId) || index}
                      data-state={isSelected ? 'selected' : undefined}
                      className={cn(
                        'hover:bg-slate-50/70 border-b border-slate-100 transition-colors',
                        isSelected && 'bg-blue-50/40'
                      )}
                    >
                      {selectable && (
                        <TableCell className="w-10 px-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelectRow(rowId)}
                            aria-label="Select row"
                          />
                        </TableCell>
                      )}
                      {columns.map((col, cIdx) => {
                        const cellRenderer = col.cell || (col as any).render
                        const accessor = col.accessorKey || (col as any).key
                        return (
                          <TableCell
                            key={accessor ? String(accessor) : cIdx}
                            className={cn('text-xs text-slate-700 py-3 px-3.5 whitespace-nowrap align-middle', col.className)}
                          >
                            {cellRenderer
                              ? cellRenderer(row)
                              : accessor
                              ? String(row[accessor] ?? '')
                              : null}
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  )
                })}
              </TableBody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Pagination Footer */}
      {(isServer ? serverPagination!.total > 0 : filteredCount > 0) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200/80 px-3.5 sm:px-4 py-2.5 bg-slate-50/30">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <span className="font-semibold text-slate-700">{filteredCount === 0 ? 0 : Math.min((currentPage - 1) * pageSize + 1, filteredCount)}</span> to{' '}
              <span className="font-semibold text-slate-700">{Math.min(currentPage * pageSize, filteredCount)}</span> of{' '}
              <span className="font-semibold text-slate-700">{filteredCount}</span> {countLabel}
            </span>
            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1.5">
              Page <span className="font-semibold text-slate-700">{currentPage}</span> of{' '}
              <span className="font-semibold text-slate-700">{totalPages}</span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || Boolean(serverPagination?.isLoading)}
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              className="h-7 w-7 p-0 cursor-pointer border-slate-200"
              title="Previous Page"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages || Boolean(serverPagination?.isLoading)}
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              className="h-7 w-7 p-0 cursor-pointer border-slate-200"
              title="Next Page"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}

export default PanelDataTable
