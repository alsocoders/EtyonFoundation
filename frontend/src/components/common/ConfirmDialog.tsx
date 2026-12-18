import React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  destructive?: boolean
  loading?: boolean
  className?: string
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title = 'Are you sure?',
  description = 'This action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  destructive = false,
  loading = false,
  className,
}: ConfirmDialogProps) {
  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault()
    try {
      await onConfirm()
      onOpenChange(false)
    } catch {
      // Keep open if error handled in caller
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className={cn('sm:max-w-md p-0 overflow-hidden rounded-2xl border border-slate-200/90 shadow-2xl', className)}>
        <AlertDialogHeader className="px-4 py-3 text-left">
          <AlertDialogTitle className="text-sm font-semibold text-slate-900">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-slate-500 leading-relaxed mt-1">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:flex-row sm:justify-end">
          <AlertDialogCancel
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="cursor-pointer border-slate-200 hover:bg-slate-100 text-slate-700"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={handleConfirm}
            className={cn(
              'cursor-pointer gap-2 font-medium shadow-xs',
              destructive
                ? 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-500'
                : 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500'
            )}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default ConfirmDialog
