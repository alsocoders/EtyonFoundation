import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export type PanelFormDialogSize =
  | 'sm'
  | 'default'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | 'full'

export interface PanelFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  children: React.ReactNode
  onSubmit?: (e: React.FormEvent) => void | Promise<void>
  submitLabel?: string
  cancelLabel?: string
  loading?: boolean
  className?: string
  size?: PanelFormDialogSize
  footer?: React.ReactNode
  hideFooter?: boolean
}

export function PanelFormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSubmit,
  submitLabel = 'Save changes',
  cancelLabel = 'Cancel',
  loading = false,
  className,
  size = 'default',
  footer,
  hideFooter = false,
}: PanelFormDialogProps) {
  const sizeClass =
    size === '4xl'
      ? 'sm:max-w-4xl'
      : size === '3xl'
      ? 'sm:max-w-3xl'
      : size === '2xl'
      ? 'sm:max-w-2xl'
      : size === 'xl'
      ? 'sm:max-w-xl'
      : size === 'lg'
      ? 'sm:max-w-lg'
      : size === 'sm'
      ? 'sm:max-w-sm'
      : size === 'full'
      ? 'sm:max-w-6xl w-[95vw]'
      : 'sm:max-w-md'

  const content = (
    <div className="flex h-full max-h-[min(90vh,860px)] flex-col overflow-hidden">
      {/* 1. FIXED HEADER */}
      <DialogHeader className="shrink-0 border-b border-slate-200/80 bg-white px-4 py-2.5 pr-12 text-left">
        <DialogTitle className="text-sm font-semibold text-slate-900">
          {title}
        </DialogTitle>
        {description ? (
          <DialogDescription className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-normal">
            {description}
          </DialogDescription>
        ) : null}
      </DialogHeader>

      {/* 2. FORM / SCROLLABLE BODY */}
      {onSubmit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit(e)
          }}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-white px-4 py-3">
            {children}
          </div>

          {/* 3. FIXED OPTIONAL FOOTER */}
          {!hideFooter && (
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-end">
              {footer ? (
                footer
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={() => onOpenChange(false)}
                    className="cursor-pointer border-slate-200 hover:bg-slate-100 text-slate-700"
                  >
                    {cancelLabel}
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="cursor-pointer gap-2 bg-blue-600 font-medium text-white hover:bg-blue-700"
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {submitLabel}
                  </Button>
                </>
              )}
            </div>
          )}
        </form>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-white px-4 py-3">
            {children}
          </div>

          {/* 3. FIXED OPTIONAL FOOTER */}
          {!hideFooter && (
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-end">
              {footer ? (
                footer
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="cursor-pointer border-slate-200 hover:bg-slate-100 text-slate-700"
                >
                  {cancelLabel}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'flex flex-col gap-0 overflow-hidden p-0 rounded-2xl border border-slate-200/90 bg-white shadow-2xl duration-200',
          sizeClass,
          className
        )}
      >
        {content}
      </DialogContent>
    </Dialog>
  )
}

export default PanelFormDialog
