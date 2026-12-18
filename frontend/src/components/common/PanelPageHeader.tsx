import React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export interface PanelPageHeaderProps {
  title: React.ReactNode
  actions?: React.ReactNode
  action?: any
  breadcrumbs?: any[]
  className?: string
  description?: string
}

export function PanelPageHeader({
  title,
  actions,
  action,
  breadcrumbs,
  className,
  description,
}: PanelPageHeaderProps) {
  const ActionIcon = action?.icon
  return (
    <div className={cn('mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            {breadcrumbs.map((b, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span>/</span>}
                {b.href ? (
                  <a href={b.href} className="hover:text-foreground">{b.label}</a>
                ) : (
                  <span>{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
        {typeof title === 'string' ? (
          <h1 className="text-base font-semibold tracking-tight text-slate-900">{title}</h1>
        ) : (
          title
        )}
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {actions}
        {action && (
          <Button size="sm" onClick={action.onClick} className="gap-1.5">
            {ActionIcon && <ActionIcon className="size-4" />}
            {action.label}
          </Button>
        )}
      </div>
    </div>
  )
}

export default PanelPageHeader
