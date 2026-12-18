import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  variant?: 'card' | 'solid'
  color?: 'blue' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate'
  className?: string
  onClick?: () => void
  loading?: boolean
}

const colorBadgeStyles: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-700',
  indigo: 'bg-indigo-100 text-indigo-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  rose: 'bg-rose-100 text-rose-700',
  slate: 'bg-slate-200 text-slate-700',
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'card',
  color = 'blue',
  className,
  onClick,
  loading,
}) => {
  if (variant === 'solid') {
    return (
      <Card
        onClick={onClick}
        className={cn(
          'relative overflow-hidden border-0 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 text-white transition-all duration-200 cursor-default rounded-2xl',
          onClick && 'cursor-pointer hover:opacity-95 hover:-translate-y-0.5',
          className
        )}
      >
        <CardContent className="px-3.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-white/80">{title}</p>
              <div className="mt-0.5 truncate text-xl font-semibold tracking-tight text-white">{value}</div>
              {subtitle && <p className="mt-0.5 truncate text-xs text-white/75">{subtitle}</p>}
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white/20 text-white">
              <Icon className="size-4" />
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const badgeClass = colorBadgeStyles[color] || colorBadgeStyles.blue

  return (
    <Card
      onClick={onClick}
      className={cn(
        'relative overflow-hidden border border-slate-200 bg-white shadow-none transition-all duration-150 cursor-default rounded-xl',
        onClick && 'cursor-pointer hover:border-slate-300 hover:bg-slate-50/50',
        className
      )}
    >
      <CardContent className="px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">{title}</p>
            {loading ? <Skeleton className="mt-1 h-6 w-16" /> : <div className="mt-0.5 truncate text-xl font-semibold tracking-tight text-slate-900">{value}</div>}
            {loading ? <Skeleton className="mt-1 h-3 w-24" /> : subtitle && <p className="mt-0.5 truncate text-xs text-slate-400">{subtitle}</p>}
          </div>
          <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', badgeClass)}>
            <Icon size={18} strokeWidth={2.25} className="shrink-0" color="currentColor" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default StatCard
