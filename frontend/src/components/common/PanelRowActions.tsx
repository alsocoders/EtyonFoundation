import React from 'react'
import { Link } from 'react-router-dom'
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export interface RowExtraAction {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  onClick?: () => void
  href?: string
  destructive?: boolean
  disabled?: boolean
}

export interface PanelRowActionsProps {
  onEdit?: () => void
  onDelete?: () => void
  onView?: () => void
  viewHref?: string
  detailHref?: string
  editHref?: string
  extraActions?: RowExtraAction[]
  actions?: (RowExtraAction & { variant?: string })[]
  canEdit?: boolean
  canDelete?: boolean
  className?: string
}

export function PanelRowActions({
  onEdit,
  onDelete,
  onView,
  viewHref,
  detailHref,
  editHref,
  extraActions = [],
  actions = [],
  canEdit = true,
  canDelete = true,
  className,
}: PanelRowActionsProps) {
  const normalizedActions: RowExtraAction[] = [
    ...extraActions,
    ...actions.map((a) => ({
      ...a,
      destructive: a.destructive || a.variant === 'danger',
    })),
  ]

  const showEdit = canEdit && Boolean(editHref || onEdit)
  const showDelete = canDelete && Boolean(onDelete)
  const showDetail = Boolean(detailHref || viewHref || onView)
  const showExtra = normalizedActions.length > 0

  if (!showEdit && !showDelete && !showDetail && !showExtra) {
    return null
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn('size-7 p-0 text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer rounded-lg', className)}
        >
          <MoreHorizontal className="size-4" />
          <span className="sr-only">Actions</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 p-1 rounded-xl shadow-md border-slate-200">
        {detailHref ? (
          <DropdownMenuItem asChild className="cursor-pointer gap-2 text-xs py-2">
            <Link to={detailHref}>
              <Eye className="size-3.5 text-slate-500" />
              View details
            </Link>
          </DropdownMenuItem>
        ) : viewHref ? (
          <DropdownMenuItem asChild className="cursor-pointer gap-2 text-xs py-2">
            <Link to={viewHref}>
              <Eye className="size-3.5 text-slate-500" />
              View details
            </Link>
          </DropdownMenuItem>
        ) : onView ? (
          <DropdownMenuItem onClick={onView} className="cursor-pointer gap-2 text-xs py-2">
            <Eye className="size-3.5 text-slate-500" />
            View details
          </DropdownMenuItem>
        ) : null}

        {showEdit && editHref ? (
          <DropdownMenuItem asChild className="cursor-pointer gap-2 text-xs py-2">
            <Link to={editHref}>
              <Pencil className="size-3.5 text-slate-500" />
              Edit
            </Link>
          </DropdownMenuItem>
        ) : showEdit && onEdit ? (
          <DropdownMenuItem onClick={onEdit} className="cursor-pointer gap-2 text-xs py-2">
            <Pencil className="size-3.5 text-slate-500" />
            Edit
          </DropdownMenuItem>
        ) : null}

        {visibleExtraActions(normalizedActions).map((action) => {
          const Icon = action.icon
          if (action.href) {
            return (
              <DropdownMenuItem
                key={action.label}
                asChild
                disabled={action.disabled}
                className={cn(
                  'cursor-pointer gap-2 text-xs py-2',
                  action.destructive && 'text-rose-600 focus:text-rose-600 focus:bg-rose-50'
                )}
              >
                <Link to={action.href}>
                  {Icon ? <Icon className="size-3.5" /> : null}
                  {action.label}
                </Link>
              </DropdownMenuItem>
            )
          }
          return (
            <DropdownMenuItem
              key={action.label}
              onClick={action.onClick}
              disabled={action.disabled}
              className={cn(
                'cursor-pointer gap-2 text-xs py-2',
                action.destructive && 'text-rose-600 focus:text-rose-600 focus:bg-rose-50'
              )}
            >
              {Icon ? <Icon className="size-3.5" /> : null}
              {action.label}
            </DropdownMenuItem>
          )
        })}

        {showDelete ? (
          <>
            <DropdownMenuSeparator className="my-1 bg-slate-100" />
            <DropdownMenuItem
              onClick={onDelete}
              className="cursor-pointer gap-2 text-xs py-2 text-rose-600 focus:text-rose-600 focus:bg-rose-50 font-medium"
            >
              <Trash2 className="size-3.5 text-rose-600" />
              Delete
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function visibleExtraActions(actions: RowExtraAction[]) {
  return actions.filter(Boolean)
}

export default PanelRowActions
