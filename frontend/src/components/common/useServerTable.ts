import { useState, useEffect, useCallback, useRef } from 'react'
import { toast } from 'sonner'

export interface ServerTableParams {
  page: number
  limit: number
  search: string
  filters: Record<string, string>
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface UseServerTableOptions<T> {
  fetchFn: (params: Record<string, any>) => Promise<any>
  defaultLimit?: number
  initialFilters?: Record<string, string>
  extraParams?: Record<string, any>
  dependencies?: any[]
  transform?: (rawItem: any) => T
}

export interface UseServerTableReturn<T> {
  data: T[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
    hasPrevPage?: boolean
    hasNextPage?: boolean
  }
  loading: boolean
  error: string | null
  handleQueryChange: (params: ServerTableParams) => void
  refetch: () => void
  queryParams: ServerTableParams
}

export function useServerTable<T extends Record<string, any>>({
  fetchFn,
  defaultLimit = 10,
  initialFilters = {},
  extraParams = {},
  dependencies = [],
  transform,
}: UseServerTableOptions<T>): UseServerTableReturn<T> {
  const [data, setData] = useState<T[]>([])
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: defaultLimit,
    totalPages: 1,
    hasPrevPage: false,
    hasNextPage: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [queryParams, setQueryParams] = useState<ServerTableParams>({
    page: 1,
    limit: defaultLimit,
    search: '',
    filters: initialFilters,
  })

  // Prevent race conditions with request tracking
  const activeReqId = useRef(0)

  const loadData = useCallback(
    async (params: ServerTableParams) => {
      const reqId = ++activeReqId.current
      setLoading(true)
      setError(null)
      try {
        const apiParams: Record<string, any> = {
          page: params.page,
          limit: params.limit,
          ...extraParams,
        }

        if (params.search && params.search.trim()) {
          apiParams.search = params.search.trim()
        }

        if (params.sortBy) {
          apiParams.sortBy = params.sortBy
          apiParams.sortOrder = params.sortOrder || 'asc'
        }

        if (params.filters) {
          Object.entries(params.filters).forEach(([key, val]) => {
            if (val && val !== 'all' && val !== 'ALL') {
              apiParams[key] = val
            }
          })
        }

        const res = await fetchFn(apiParams)
        if (reqId !== activeReqId.current) return // Ignore stale response

        if (res && res.items && res.pagination) {
          const items = transform ? res.items.map(transform) : res.items
          setData(items)
          setPagination(res.pagination)
        } else if (Array.isArray(res)) {
          const items = transform ? res.map(transform) : res
          setData(items)
          setPagination({
            total: items.length,
            page: params.page,
            limit: params.limit,
            totalPages: Math.ceil(items.length / params.limit) || 1,
            hasPrevPage: params.page > 1,
            hasNextPage: params.page * params.limit < items.length,
          })
        } else {
          setData([])
          setPagination({
            total: 0,
            page: 1,
            limit: params.limit,
            totalPages: 1,
            hasPrevPage: false,
            hasNextPage: false,
          })
        }
      } catch (err: any) {
        console.error('Server table fetch failed:', err)
        const errMsg = err?.message || 'Failed to load records from server'
        setError(errMsg)
        setData([])
        toast.error(errMsg)
      } finally {
        if (reqId === activeReqId.current) {
          setLoading(false)
        }
      }
    },
    [fetchFn, transform, extraParams]
  )

  // Trigger load when dependencies change
  useEffect(() => {
    loadData(queryParams)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies)

  const handleQueryChange = useCallback(
    (newParams: ServerTableParams) => {
      setQueryParams(newParams)
      loadData(newParams)
    },
    [loadData]
  )

  const refetch = useCallback(() => {
    loadData(queryParams)
  }, [loadData, queryParams])

  return {
    data,
    pagination,
    loading,
    error,
    handleQueryChange,
    refetch,
    queryParams,
  }
}
