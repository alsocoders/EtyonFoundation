import React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface PanelEmptyStateProps {
  title?: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function PanelEmptyState({
  title = 'No items yet',
  description = 'Get started by adding your first item.',
  actionLabel,
  onAction,
  className,
}: PanelEmptyStateProps) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 py-3', className)}>
      <div className="min-w-0">
        <p className="text-sm text-slate-700">{title}</p>
        {description ? <p className="text-xs text-slate-500">{description}</p> : null}
      </div>
      {actionLabel && onAction ? (
        <Button className="h-8 shrink-0 gap-1.5 text-xs font-semibold" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}

export default PanelEmptyState
