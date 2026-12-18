import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PanelDataTable,
  DataTableColumn,
  DataTableFilterConfig,
  PanelFormDialog,
  PanelRowActions,
  StatusBadge,
  ConfirmDialog,
  BulkActionItem,
  useServerTable,
} from '@/components/common'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Percent, CheckCircle2, Download, Power } from 'lucide-react'
import { api } from '@/services/api'
import { toast } from 'sonner'

interface LoanProductItem {
  _id?: string
  id?: string
  productId: string
  name: string
  code: string
  minAmount: number
  maxAmount: number
  interestRate: number
  interestMethod: 'FLAT' | 'REDUCING'
  defaultTenure: number
  supportedFrequencies: ('WEEKLY' | 'HALF_MONTHLY' | 'MONTHLY')[]
  supportedPaymentModes: ('CASH' | 'UPI' | 'BANK' | 'CHEQUE')[]
  processingFeePercent: number
  description?: string
  status: 'ACTIVE' | 'INACTIVE'
}

const emptyForm = {
  name: '',
  code: '',
  minAmount: 10000,
  maxAmount: 80000,
  interestRate: 22,
  interestMethod: 'FLAT' as 'FLAT' | 'REDUCING',
  defaultTenure: 50,
  supportedFrequencies: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'] as string[],
  supportedPaymentModes: ['CASH', 'UPI', 'BANK'] as string[],
  processingFeePercent: 1.5,
  description: '',
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
}

function ProductFormFields({
  formData,
  setFormData,
  toggleFrequency,
  togglePaymentMode,
}: {
  formData: typeof emptyForm
  setFormData: React.Dispatch<React.SetStateAction<typeof emptyForm>>
  toggleFrequency: (freq: string) => void
  togglePaymentMode: (mode: string) => void
}) {
  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Product Name *</Label>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Women Empowerment JLG Loan"
            className="h-8 text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Product Code *</Label>
          <Input
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            placeholder="e.g. WE-JLG"
            className="h-8 text-xs uppercase"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Min Amount (₹) *</Label>
          <Input
            type="number"
            value={formData.minAmount}
            onChange={(e) => setFormData({ ...formData, minAmount: Number(e.target.value) })}
            className="h-8 text-xs"
            min={1000}
            required
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Max Amount (₹) *</Label>
          <Input
            type="number"
            value={formData.maxAmount}
            onChange={(e) => setFormData({ ...formData, maxAmount: Number(e.target.value) })}
            className="h-8 text-xs"
            min={1000}
            required
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Interest Rate (%) *</Label>
          <Input
            type="number"
            step="0.5"
            value={formData.interestRate}
            onChange={(e) => setFormData({ ...formData, interestRate: Number(e.target.value) })}
            className="h-8 text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Interest Method</Label>
          <Select
            value={formData.interestMethod}
            onValueChange={(val: 'FLAT' | 'REDUCING') => setFormData({ ...formData, interestMethod: val })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="FLAT">Flat Rate</SelectItem>
              <SelectItem value="REDUCING">Reducing Balance</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Default Tenure</Label>
          <Input
            type="number"
            value={formData.defaultTenure}
            onChange={(e) => setFormData({ ...formData, defaultTenure: Number(e.target.value) })}
            className="h-8 text-xs"
            min={1}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Processing Fee (%)</Label>
          <Input
            type="number"
            step="0.1"
            value={formData.processingFeePercent}
            onChange={(e) => setFormData({ ...formData, processingFeePercent: Number(e.target.value) })}
            className="h-8 text-xs"
            min={0}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-slate-700">Status</Label>
          <Select
            value={formData.status}
            onValueChange={(val: 'ACTIVE' | 'INACTIVE') => setFormData({ ...formData, status: val })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">ACTIVE</SelectItem>
              <SelectItem value="INACTIVE">INACTIVE</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-[11px] font-semibold text-slate-700">Collection frequencies</Label>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2">
          {[
            { id: 'WEEKLY', label: 'Weekly' },
            { id: 'HALF_MONTHLY', label: 'Half-monthly' },
            { id: 'MONTHLY', label: 'Monthly' },
          ].map((f) => (
            <label key={f.id} className="flex items-center gap-1.5 cursor-pointer">
              <Checkbox
                checked={formData.supportedFrequencies.includes(f.id)}
                onCheckedChange={() => toggleFrequency(f.id)}
              />
              <span className="text-[11px] text-slate-700">{f.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-[11px] font-semibold text-slate-700">Payment modes</Label>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2">
          {[
            { id: 'CASH', label: 'Cash' },
            { id: 'UPI', label: 'UPI' },
            { id: 'BANK', label: 'Bank' },
            { id: 'CHEQUE', label: 'Cheque' },
          ].map((m) => (
            <label key={m.id} className="flex items-center gap-1.5 cursor-pointer">
              <Checkbox
                checked={formData.supportedPaymentModes.includes(m.id)}
                onCheckedChange={() => togglePaymentMode(m.id)}
              />
              <span className="text-[11px] text-slate-700">{m.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-[11px] font-semibold text-slate-700">Description</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Eligibility notes and purpose..."
          rows={2}
          className="w-full text-xs min-h-[56px]"
        />
      </div>
    </div>
  )
}

export const LoanProductsPage: React.FC = () => {
  const navigate = useNavigate()
  const {
    data: products,
    pagination,
    loading,
    handleQueryChange,
    refetch: loadProducts,
  } = useServerTable<LoanProductItem>({
    fetchFn: api.products.getAll,
    transform: (p: any) => ({
      ...p,
      id: p.productId || (p._id ? String(p._id) : p.id),
    }),
  })

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<LoanProductItem | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmDetails, setConfirmDetails] = useState<{
    title: string
    description: string
    action: () => Promise<void>
  }>({
    title: '',
    description: '',
    action: async () => {},
  })

  const [formData, setFormData] = useState(emptyForm)

  const handleOpenCreate = () => {
    setFormData({ ...emptyForm })
    setCreateModalOpen(true)
  }

  const handleOpenEdit = (prod: LoanProductItem) => {
    setSelectedProduct(prod)
    setFormData({
      name: prod.name || '',
      code: prod.code || '',
      minAmount: prod.minAmount || 10000,
      maxAmount: prod.maxAmount || 80000,
      interestRate: prod.interestRate || 22,
      interestMethod: prod.interestMethod || 'FLAT',
      defaultTenure: prod.defaultTenure || 50,
      supportedFrequencies: prod.supportedFrequencies || ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
      supportedPaymentModes: prod.supportedPaymentModes || ['CASH', 'UPI', 'BANK'],
      processingFeePercent: prod.processingFeePercent ?? 1.5,
      description: prod.description || '',
      status: prod.status || 'ACTIVE',
    })
    setEditModalOpen(true)
  }

  const toggleFrequency = (freq: string) => {
    setFormData((prev) => {
      const exists = prev.supportedFrequencies.includes(freq)
      const updated = exists
        ? prev.supportedFrequencies.filter((f) => f !== freq)
        : [...prev.supportedFrequencies, freq]
      return { ...prev, supportedFrequencies: updated.length > 0 ? updated : [freq] }
    })
  }

  const togglePaymentMode = (mode: string) => {
    setFormData((prev) => {
      const exists = prev.supportedPaymentModes.includes(mode)
      const updated = exists
        ? prev.supportedPaymentModes.filter((m) => m !== mode)
        : [...prev.supportedPaymentModes, mode]
      return { ...prev, supportedPaymentModes: updated.length > 0 ? updated : [mode] }
    })
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.code.trim()) {
      toast.error('Product name and code are required')
      return
    }
    try {
      await api.products.create(formData)
      toast.success(`Loan product "${formData.name}" created`)
      setCreateModalOpen(false)
      loadProducts()
    } catch (err: any) {
      toast.error(err.message || 'Failed to create loan product')
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProduct) return
    if (!formData.name.trim()) {
      toast.error('Product name is required')
      return
    }
    try {
      await api.products.update(selectedProduct.productId, formData)
      toast.success(`Loan product "${formData.name}" saved`)
      setEditModalOpen(false)
      setSelectedProduct(null)
      loadProducts()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update loan product')
    }
  }

  const openDetails = (product: LoanProductItem) => {
    navigate(`/products/${product.productId || product.id}`)
  }

  const handleOpenView = (product: LoanProductItem) => {
    openDetails(product)
  }

  const handleDelete = (prod: LoanProductItem) => {
    setConfirmDetails({
      title: `Delete product "${prod.name}"?`,
      description: `Permanently delete "${prod.name}" (${prod.code})? It must not have active loans.`,
      action: async () => {
        try {
          await api.products.delete(prod.productId)
          toast.success(`Product "${prod.name}" deleted`)
          loadProducts()
        } catch (err: any) {
          toast.error(err.message || 'Failed to delete loan product')
        }
      },
    })
    setConfirmOpen(true)
  }

  const columns: DataTableColumn<LoanProductItem>[] = [
    {
      header: 'Product',
      accessorKey: 'name',
      cell: (prod) => (
        <button type="button" className="text-left hover:underline" onClick={() => openDetails(prod)}>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-900 text-xs">{prod.name}</span>
            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              {prod.code}
            </span>
          </div>
        </button>
      ),
    },
    {
      header: 'Loan Limits',
      cell: (prod) => (
        <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
          ₹{prod.minAmount?.toLocaleString('en-IN')} – ₹{prod.maxAmount?.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      header: 'Interest',
      cell: (prod) => (
        <div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            <Percent className="size-3" />
            {prod.interestRate}% p.a.
          </span>
          <span className="block text-[10px] text-slate-500 font-medium mt-0.5">
            {prod.interestMethod === 'FLAT' ? 'Flat' : 'Reducing'} · Fee {prod.processingFeePercent}%
          </span>
        </div>
      ),
    },
    {
      header: 'Modes',
      cell: (prod) => (
        <div className="flex flex-wrap gap-1 max-w-[200px]">
          {(prod.supportedPaymentModes || ['CASH']).map((mode) => (
            <span
              key={mode}
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200"
            >
              {mode}
            </span>
          ))}
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (prod) => <StatusBadge status={prod.status} />,
    },
    {
      header: 'Actions',
      className: 'w-12 text-right',
      cell: (prod) => (
        <div className="flex justify-end">
          <PanelRowActions
            onView={() => handleOpenView(prod)}
            onEdit={() => handleOpenEdit(prod)}
            onDelete={() => handleDelete(prod)}
          />
        </div>
      ),
    },
  ]

  const filterConfigs: DataTableFilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      options: [
        { label: 'Active', value: 'ACTIVE' },
        { label: 'Inactive', value: 'INACTIVE' },
      ],
    },
  ]

  const bulkActions: BulkActionItem<LoanProductItem>[] = [
    {
      id: 'bulk-activate-products',
      label: 'Activate Selected',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((p) => api.products.update(p.productId || p._id || '', { status: 'ACTIVE' }))
          )
          toast.success(`Activated ${selected.length} product(s)`)
          loadProducts()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to activate products')
        }
      },
    },
    {
      id: 'bulk-deactivate-products',
      label: 'Deactivate Selected',
      icon: Power,
      destructive: true,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((p) => api.products.update(p.productId || p._id || '', { status: 'INACTIVE' }))
          )
          toast.error(`Deactivated ${selected.length} product(s)`)
          loadProducts()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to deactivate products')
        }
      },
    },
    {
      id: 'bulk-export-products',
      label: 'Export Selected',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} product(s)`)
      },
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Loan Products"
        description="Direct products — amount, rate and repayment rules"
        onAdd={handleOpenCreate}
        addLabel="New product"
        data={products}
        columns={columns}
        filters={filterConfigs}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        searchPlaceholder="Search products by name or code..."
        isLoading={loading}
        bulkActions={bulkActions}
        exportFilename="loan_products"
      />

      <PanelFormDialog
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="New loan product"
        description="Set limits, interest and collection rules"
        submitLabel="Create Product"
        onSubmit={handleCreateSubmit}
        size="2xl"
      >
        <ProductFormFields
          formData={formData}
          setFormData={setFormData}
          toggleFrequency={toggleFrequency}
          togglePaymentMode={togglePaymentMode}
        />
      </PanelFormDialog>

      <PanelFormDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title="Edit loan product"
        description="Update interest, limits or payment terms"
        submitLabel="Save Changes"
        onSubmit={handleEditSubmit}
        size="2xl"
      >
        <ProductFormFields
          formData={formData}
          setFormData={setFormData}
          toggleFrequency={toggleFrequency}
          togglePaymentMode={togglePaymentMode}
        />
      </PanelFormDialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmDetails.title}
        description={confirmDetails.description}
        destructive
        onConfirm={confirmDetails.action}
      />
    </div>
  )
}

export default LoanProductsPage
