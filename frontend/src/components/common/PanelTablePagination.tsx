import React, { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

const DOTS = 'dots'

function range(start: number, end: number) {
  const length = end - start + 1
  return Array.from({ length }, (_, index) => start + index)
}

function getPaginationItems(totalPages: number, page: number, siblingCount = 1) {
  const totalPageNumbers = siblingCount * 2 + 5

  if (totalPageNumbers >= totalPages) {
    return range(1, totalPages)
  }

  const leftSiblingIndex = Math.max(page - siblingCount, 1)
  const rightSiblingIndex = Math.min(page + siblingCount, totalPages)
  const showLeftDots = leftSiblingIndex > 2
  const showRightDots = rightSiblingIndex < totalPages - 1

  if (!showLeftDots && showRightDots) {
    const leftItemCount = 3 + 2 * siblingCount
    return [...range(1, leftItemCount), DOTS, totalPages]
  }

  if (showLeftDots && !showRightDots) {
    const rightItemCount = 3 + 2 * siblingCount
    return [1, DOTS, ...range(totalPages - rightItemCount + 1, totalPages)]
  }

  if (showLeftDots && showRightDots) {
    return [1, DOTS, ...range(leftSiblingIndex, rightSiblingIndex), DOTS, totalPages]
  }

  return range(1, totalPages)
}

export interface PanelTablePaginationProps {
  page: number
  totalPages: number
  totalItems: number
  pageSize?: number
  pageSizeOptions?: number[]
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  className?: string
}

export function PanelTablePagination({
  page,
  totalPages,
  totalItems,
  pageSize = 20,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageChange,
  onPageSizeChange,
  className,
}: PanelTablePaginationProps) {
  const normalizedOptions = useMemo(() => {
    const base = Array.isArray(pageSizeOptions) && pageSizeOptions.length
      ? pageSizeOptions
      : DEFAULT_PAGE_SIZE_OPTIONS
    if (pageSize && !base.includes(pageSize)) {
      return [...base, pageSize].sort((a, b) => a - b)
    }
    return base
  }, [pageSizeOptions, pageSize])

  if (totalItems === 0) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)
  const pages = getPaginationItems(totalPages, page)

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs text-slate-500">
          Showing <span className="font-medium text-slate-900">{start}</span>
          {' – '}
          <span className="font-medium text-slate-900">{end}</span> of{' '}
          <span className="font-medium text-slate-900">{totalItems}</span>
        </p>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>Show:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500/40 cursor-pointer"
            >
              {normalizedOptions.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 w-7 p-0"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-3.5" />
        </Button>

        {pages.map((item, idx) => {
          if (item === DOTS) {
            return (
              <span key={`dots-${idx}`} className="px-1.5 text-xs text-muted-foreground">
                …
              </span>
            )
          }

          const pageNum = Number(item)
          const isCurrent = pageNum === page

          return (
            <Button
              key={pageNum}
              type="button"
              variant={isCurrent ? 'default' : 'outline'}
              size="sm"
              className={cn(
                'h-7 min-w-7 px-2 text-xs',
                isCurrent && 'pointer-events-none'
              )}
              onClick={() => onPageChange(pageNum)}
            >
              {pageNum}
            </Button>
          )
        })}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 w-7 p-0"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

export default PanelTablePagination
