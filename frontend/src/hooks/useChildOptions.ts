import { useEffect, useState } from 'react'

export type ChildOption = { value: string; label: string; meta?: string }

/**
 * Load child dropdown options only after a parent id is chosen.
 * Empty parent → empty options (never dump the full child list).
 */
export function useChildOptions(
  parentId: string | undefined | null,
  fetcher: (parentId: string) => Promise<ChildOption[]>,
  deps: unknown[] = []
) {
  const [options, setOptions] = useState<ChildOption[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const id = String(parentId || '').trim()
    if (!id || id === 'all' || id === 'ALL') {
      setOptions([])
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    fetcher(id)
      .then((rows) => {
        if (!cancelled) setOptions(rows || [])
      })
      .catch(() => {
        if (!cancelled) setOptions([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentId, ...deps])

  return {
    options,
    loading,
    enabled: Boolean(parentId && String(parentId).trim() && parentId !== 'all' && parentId !== 'ALL'),
  }
}

function rowsOf(result: any) {
  if (Array.isArray(result)) return result
  return result?.items || []
}

export async function fetchCentresForBranch(branchId: string): Promise<ChildOption[]> {
  const { api } = await import('@/services/api')
  const result = await api.centres.getAll({ branchId, limit: 500, paginate: 'false' })
  return rowsOf(result).map((c: any) => ({
    value: c.centreId || c.id,
    label: c.name,
    meta: c.collectionDay,
  }))
}

export async function fetchGroupsForCentre(centreId: string): Promise<ChildOption[]> {
  const { api } = await import('@/services/api')
  const result = await api.groups.getAll({ centreId, limit: 500, paginate: 'false' })
  return rowsOf(result).map((g: any) => ({
    value: g.groupId || g.id,
    label: g.name,
  }))
}

export async function fetchMembersForGroup(groupId: string): Promise<ChildOption[]> {
  const { api } = await import('@/services/api')
  const result = await api.customers.getAll({ groupId, limit: 500, paginate: 'false' })
  return rowsOf(result).map((c: any) => ({
    value: c.customerId || c.id,
    label: c.fullName,
    meta: c.mobileNumber,
  }))
}

export async function fetchFieldOfficersForBranch(branchId: string): Promise<ChildOption[]> {
  const { api } = await import('@/services/api')
  const result = await api.users.getAll({
    role: 'FIELD_OFFICER',
    status: 'ACTIVE',
    branchId,
    limit: 200,
    paginate: 'false',
  })
  return rowsOf(result).map((u: any) => ({
    value: u.employeeId || u.id,
    label: u.name,
    meta: u.mobile,
  }))
}
