import React from 'react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function DashCard({
  title,
  extra,
  children,
  className,
  bodyClassName,
}: {
  title: string
  extra?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {extra}
      </div>
      <div className={cn('px-4 py-3', bodyClassName)}>{children}</div>
    </Card>
  )
}

export function DashRows({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  if (!loading) return <>{children}</>
  return (
    <div className="space-y-3 px-4 py-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  )
}

export function DashChart({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  if (loading) return <Skeleton className="h-48 w-full" />
  return <>{children}</>
}

export function DashLink({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
    >
      <span className="truncate">{label}</span>
      <span className="shrink-0 text-xs text-slate-400">Open</span>
    </button>
  )
}
