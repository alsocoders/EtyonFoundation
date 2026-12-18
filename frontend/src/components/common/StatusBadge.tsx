import React from 'react'
import { Badge } from '@/components/ui/badge'

interface StatusBadgeProps {
  status: string
  variant?: string
  className?: string
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant, className = '' }) => {
  const getBadgeVariant = (s: string) => {
    switch (s?.toUpperCase()) {
      case 'ACTIVE':
      case 'VERIFIED':
      case 'PAID':
      case 'FULL':
      case 'MATCHED':
      case 'DISBURSED':
      case 'BM_APPROVED':
        return 'success'

      case 'PENDING':
      case 'PENDING_KYC':
      case 'APPLIED':
      case 'FO_VERIFIED':
      case 'READY':
      case 'READY_FOR_DISBURSEMENT':
      case 'PARTIAL':
      case 'DUE':
      case 'DEPOSITED':
      case 'PENDING_VERIFICATION':
        return 'warning'

      case 'REJECTED':
      case 'OVERDUE':
      case 'MISMATCH':
      case 'INACTIVE':
      case 'FAILED':
        return 'destructive'

      case 'CLOSED':
      case 'UPCOMING':
        return 'secondary'

      case 'QUERY':
        return 'info'

      default:
        return 'outline'
    }
  }

  const formatStatusText = (s: string) => {
    if (!s) return '-'
    return s
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase())
  }

  return (
    <Badge variant={getBadgeVariant(status)} className={`font-medium ${className}`}>
      {formatStatusText(status)}
    </Badge>
  )
}
