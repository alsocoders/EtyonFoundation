import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '@/services/api'
import {
  PanelDataTable,
  DataTableColumn,
  StatusBadge,
  useServerTable,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger, sectionTabClass, sectionTabListClass } from '@/components/ui/tabs'
import { formatINR } from '@/lib/utils'
import { ArrowLeft, Percent, Wallet } from 'lucide-react'
import { ListRowsSkeleton } from '@/components/common/PageSkeletons'

type Product = {
  productId: string
  name: string
  code: string
  minAmount: number
  maxAmount: number
  interestRate: number
  interestMethod: string
  defaultTenure: number
  processingFeePercent: number
  supportedFrequencies?: string[]
  supportedPaymentModes?: string[]
  description?: string
  status: string
}

function totalOf(res: any) {
  if (res?.pagination?.total != null) return Number(res.pagination.total) || 0
  if (Array.isArray(res)) return res.length
  return res?.items?.length || 0
}

function LoansByProduct({ productName }: { productName: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.loans.getActive({ ...params, loanProduct: productName }),
    dependencies: [productName],
    transform: (l) => ({ ...l, id: l.loanCode || l.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Loan',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/loans/details/${row.loanCode || row.applicationNumber}`)}
        >
          <div className="text-xs font-mono font-semibold text-blue-600">{row.loanCode}</div>
          <div className="text-[11px] text-slate-500">{row.customerName}</div>
        </button>
      ),
    },
    {
      header: 'Customer',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/customers/profile/${row.customerId}`)}
        >
          <div className="text-xs font-semibold">{row.customerName}</div>
          <div className="text-[11px] font-mono text-slate-500">{row.customerId}</div>
        </button>
      ),
    },
    {
      header: 'Amount',
      cell: (row) => <span className="text-xs font-semibold">{formatINR(row.loanAmount || 0)}</span>,
    },
    {
      header: 'Outstanding',
      cell: (row) => <span className="text-xs">{formatINR(row.outstanding || 0)}</span>,
    },
    { header: 'Branch', accessorKey: 'branchName' },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Active loans on this product"
      description="Customers currently holding this product"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search loans or customers..."
    />
  )
}

function ApplicationsByProduct({ productName }: { productName: string }) {
  const navigate = useNavigate()
  const { data, pagination, loading, handleQueryChange } = useServerTable<any>({
    fetchFn: (params) => api.loans.getApplications({ ...params, loanProduct: productName }),
    dependencies: [productName],
    transform: (a) => ({ ...a, id: a.applicationNumber || a.id }),
  })

  const columns: DataTableColumn<any>[] = [
    {
      header: 'Application',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/loans/details/${row.applicationNumber}`)}
        >
          <div className="text-xs font-mono font-semibold text-blue-600">{row.applicationNumber}</div>
          <div className="text-[11px] text-slate-500">{row.customerName}</div>
        </button>
      ),
    },
    {
      header: 'Customer',
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => navigate(`/customers/profile/${row.customerId}`)}
        >
          <div className="text-xs font-semibold">{row.customerName}</div>
          <div className="text-[11px] font-mono text-slate-500">{row.customerId}</div>
        </button>
      ),
    },
    {
      header: 'Requested',
      cell: (row) => <span className="text-xs font-semibold">{formatINR(row.requestedAmount || 0)}</span>,
    },
    { header: 'Date', accessorKey: 'applicationDate' },
    { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <PanelDataTable
      title="Applications"
      description="Loan applications using this product"
      data={data}
      columns={columns}
      isLoading={loading}
      serverPagination={pagination}
      onQueryChange={handleQueryChange}
      searchPlaceholder="Search applications..."
    />
  )
}

export const ProductDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [counts, setCounts] = useState({ loans: 0, apps: 0 })
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    if (!id || id === 'undefined') {
      setMissing(true)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    api.products
      .getById(id)
      .then(async (res) => {
        if (cancelled) return
        if (!res) {
          setMissing(true)
          return
        }
        setProduct(res)
        const [loanRes, appRes] = await Promise.all([
          api.loans.getActive({ loanProduct: res.name, limit: 1 }),
          api.loans.getApplications({ loanProduct: res.name, limit: 1 }),
        ])
        if (cancelled) return
        setCounts({ loans: totalOf(loanRes), apps: totalOf(appRes) })
      })
      .catch(() => {
        if (!cancelled) setMissing(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const productName = useMemo(() => product?.name || '', [product])

  if (loading) {
    return (
      <div className="space-y-4 p-1">
        <ListRowsSkeleton rows={6} />
      </div>
    )
  }

  if (missing || !product) {
    return (
      <div className="text-center py-16 space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Product Not Found</h3>
        <Button onClick={() => navigate('/products')}>Back to Products</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Button variant="ghost" size="sm" className="h-8 px-2 text-xs -ml-2" onClick={() => navigate('/products')}>
          <ArrowLeft className="size-3.5 mr-1" />
          Products
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold text-slate-900">{product.name}</h1>
          <StatusBadge status={product.status} />
        </div>
        <p className="text-xs text-slate-500 font-mono">
          {product.productId} · {product.code}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Wallet className="size-3" /> Active loans
            </div>
            <div className="text-sm font-bold text-slate-900">{counts.loans}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500">Applications</div>
            <div className="text-sm font-bold text-slate-900">{counts.apps}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <Percent className="size-3" /> Interest
            </div>
            <div className="text-sm font-bold text-slate-900">
              {product.interestRate}% {product.interestMethod === 'REDUCING' ? 'reducing' : 'flat'}
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-none">
          <CardContent className="p-3.5 space-y-1">
            <div className="text-[11px] text-slate-500">Limits</div>
            <div className="text-sm font-bold text-slate-900">
              {formatINR(product.minAmount)} – {formatINR(product.maxAmount)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className={sectionTabListClass}>
          <TabsTrigger value="overview" className={sectionTabClass}>
            Overview
          </TabsTrigger>
          <TabsTrigger value="loans" className={sectionTabClass}>
            Loans ({counts.loans})
          </TabsTrigger>
          <TabsTrigger value="applications" className={sectionTabClass}>
            Applications ({counts.apps})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-3">
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="text-slate-500">Default tenure</div>
                  <div className="font-semibold mt-0.5">{product.defaultTenure} installments</div>
                </div>
                <div>
                  <div className="text-slate-500">Processing fee</div>
                  <div className="font-semibold mt-0.5">{product.processingFeePercent}%</div>
                </div>
                <div>
                  <div className="text-slate-500">Frequencies</div>
                  <div className="font-semibold mt-0.5">
                    {(product.supportedFrequencies || []).join(', ') || '—'}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-slate-500">Payment modes</div>
                <div className="font-semibold mt-0.5">
                  {(product.supportedPaymentModes || []).join(', ') || '—'}
                </div>
              </div>
              {product.description ? (
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-slate-700">
                  {product.description}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="loans" className="mt-3">
          {tab === 'loans' && productName ? <LoansByProduct productName={productName} /> : null}
        </TabsContent>
        <TabsContent value="applications" className="mt-3">
          {tab === 'applications' && productName ? <ApplicationsByProduct productName={productName} /> : null}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default ProductDetailsPage
