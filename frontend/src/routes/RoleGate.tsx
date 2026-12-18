import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useStore } from '@/services/store'
import { canAccessPath } from '@/lib/access'

export function RoleGate({ children }: { children: ReactNode }) {
  const { currentRole } = useStore()
  const location = useLocation()
  if (!canAccessPath(currentRole, location.pathname)) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}
