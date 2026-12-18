import React, { useState, useEffect, useCallback } from 'react'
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
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Layers, Pencil, Trash2, Eye, Tag, Download, CheckCircle2, Power } from 'lucide-react'
import { api } from '@/services/api'
import { toast } from 'sonner'

interface CategoryItem {
  _id?: string
  categoryId: string
  name: string
  code: string
  description?: string
  status: 'ACTIVE' | 'INACTIVE'
  productCount?: number
  createdAt?: string
}

export const ProductCategoriesPage: React.FC = () => {
  const {
    data: categories,
    pagination,
    loading,
    handleQueryChange,
    refetch: loadCategories,
  } = useServerTable<CategoryItem>({
    fetchFn: api.products.getCategories,
    transform: (c: any) => ({
      ...c,
      id: c.categoryId || (c._id ? String(c._id) : c.id),
    }),
  })

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null)

  // View modal state
  const [viewModalOpen, setViewModalOpen] = useState(false)
  const [selectedCategoryForView, setSelectedCategoryForView] = useState<CategoryItem | null>(null)

  // Confirm delete dialog state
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

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  })

  const handleOpenCreate = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      status: 'ACTIVE',
    })
    setCreateModalOpen(true)
  }

  const handleOpenEdit = (category: CategoryItem) => {
    setSelectedCategory(category)
    setFormData({
      name: category.name || '',
      code: category.code || '',
      description: category.description || '',
      status: category.status || 'ACTIVE',
    })
    setEditModalOpen(true)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      toast.error('Category Name is required')
      return
    }

    try {
      await api.products.createCategory(formData)
      toast.success(`Category "${formData.name}" created successfully`)
      setCreateModalOpen(false)
      loadCategories()
    } catch (err: any) {
      toast.error(err.message || 'Failed to create category')
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCategory) return
    if (!formData.name.trim()) {
      toast.error('Category Name is required')
      return
    }

    try {
      await api.products.updateCategory(selectedCategory.categoryId, formData)
      toast.success(`Category "${formData.name}" updated successfully`)
      setEditModalOpen(false)
      setSelectedCategory(null)
      loadCategories()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update category')
    }
  }

  const handleOpenView = (category: CategoryItem) => {
    setSelectedCategoryForView(category)
    setViewModalOpen(true)
  }

  const handleDelete = (category: CategoryItem) => {
    setConfirmDetails({
      title: `Delete Category "${category.name}"?`,
      description: `Are you sure you want to delete category "${category.name}" (${category.code})? It must not have linked active products.`,
      action: async () => {
        try {
          await api.products.deleteCategory(category.categoryId)
          toast.success(`Category "${category.name}" deleted successfully`)
          loadCategories()
        } catch (err: any) {
          toast.error(err.message || 'Failed to delete category')
        }
      },
    })
    setConfirmOpen(true)
  }

  const columns: DataTableColumn<CategoryItem>[] = [
    {
      key: 'code',
      header: 'Category Code',
      sortable: true,
      render: (cat) => (
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
          {cat.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Category Name',
      sortable: true,
      render: (cat) => (
        <div>
          <p className="font-semibold text-slate-900">{cat.name}</p>
          {cat.description && (
            <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{cat.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'productCount',
      header: 'Linked Products',
      sortable: true,
      render: (cat) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
          <Layers className="size-3 text-blue-600" />
          {cat.productCount ?? 0} Products
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (cat) => (
        <StatusBadge
          status={cat.status}
          variant={cat.status === 'ACTIVE' ? 'success' : 'default'}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (cat) => (
        <PanelRowActions
          onView={() => handleOpenView(cat)}
          onEdit={() => handleOpenEdit(cat)}
          onDelete={() => handleDelete(cat)}
        />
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

  const bulkActions: BulkActionItem<CategoryItem>[] = [
    {
      id: 'bulk-activate-categories',
      label: 'Activate Selected Categories',
      icon: CheckCircle2,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((c) =>
              api.products.updateCategory(c.categoryId || c._id || '', { status: 'ACTIVE' })
            )
          )
          toast.success(`Activated ${selected.length} product category(ies)`)
          loadCategories()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to activate categories')
        }
      },
    },
    {
      id: 'bulk-deactivate-categories',
      label: 'Deactivate Selected Categories',
      icon: Power,
      destructive: true,
      onSelect: async (selected) => {
        try {
          await Promise.all(
            selected.map((c) =>
              api.products.updateCategory(c.categoryId || c._id || '', { status: 'INACTIVE' })
            )
          )
          toast.error(`Deactivated ${selected.length} product category(ies)`)
          loadCategories()
        } catch (err: any) {
          toast.error(err?.message || 'Failed to deactivate categories')
        }
      },
    },
    {
      id: 'bulk-export-categories',
      label: 'Export Selected Categories',
      icon: Download,
      onSelect: (selected) => {
        toast.success(`Exporting ${selected.length} category record(s)`)
      },
    },
  ]

  return (
    <div className="space-y-4">
      <PanelDataTable
        title="Categories"
        description="Groups of products"
        onAdd={handleOpenCreate}
        addLabel="New category"
        data={categories}
        columns={columns}
        filters={filterConfigs}
        serverPagination={pagination}
        onQueryChange={handleQueryChange}
        searchPlaceholder="Search categories by name or code..."
        isLoading={loading}
        bulkActions={bulkActions}
        exportFilename="product_categories_list"
      />

      {/* Create Category Modal */}
      <PanelFormDialog
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="Create Product Category"
        description="Add a new classification for loan products."
        submitLabel="Create Category"
        onSubmit={handleCreateSubmit}
      >
        <div className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Category Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Micro Enterprise Loans"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Category Code (Short)</Label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. MEL (or auto)"
                maxLength={8}
                className="h-9 text-xs uppercase"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(val: 'ACTIVE' | 'INACTIVE') => setFormData({ ...formData, status: val })}
              >
                <SelectTrigger className="h-9 text-xs">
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
            <Label className="text-xs font-semibold text-slate-700">Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of products under this category..."
              rows={3}
              className="text-xs w-full"
            />
          </div>
        </div>
      </PanelFormDialog>

      {/* Edit Category Modal */}
      <PanelFormDialog
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        title="Edit Product Category"
        description="Update category name, code, or status."
        submitLabel="Save Changes"
        onSubmit={handleEditSubmit}
      >
        <div className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Category Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Category Code</Label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                maxLength={8}
                className="h-9 text-xs uppercase"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-slate-700">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(val: 'ACTIVE' | 'INACTIVE') => setFormData({ ...formData, status: val })}
              >
                <SelectTrigger className="h-9 text-xs">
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
            <Label className="text-xs font-semibold text-slate-700">Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="text-xs w-full"
            />
          </div>
        </div>
      </PanelFormDialog>

      {/* READ-ONLY VIEW CATEGORY DETAILS DIALOG */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-xl border border-slate-200">
          <DialogHeader className="p-5 pb-4 bg-slate-50 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Loan Product Category Details
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Category code, classification scope, and linked loan schemes
                </DialogDescription>
              </div>
              {selectedCategoryForView && (
                <StatusBadge status={selectedCategoryForView.status} />
              )}
            </div>
          </DialogHeader>

          {selectedCategoryForView && (
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">
                    Category Name & Code
                  </span>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{selectedCategoryForView.name}</div>
                  <span className="font-mono text-xs text-blue-800 font-semibold">{selectedCategoryForView.code}</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Linked Products</span>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {selectedCategoryForView.productCount ?? 0} Schemes
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1">
                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Tag className="size-3 text-slate-400" />
                  Category Description
                </span>
                <p className="text-slate-700 text-xs">
                  {selectedCategoryForView.description || 'General microfinance lending portfolio category.'}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewModalOpen(false)}
              className="text-xs"
            >
              Close
            </Button>
            {selectedCategoryForView && (
              <Button
                size="sm"
                className="text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => {
                  setViewModalOpen(false)
                  handleOpenEdit(selectedCategoryForView)
                }}
              >
                <Pencil className="size-3.5" />
                Edit Category
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CONFIRM DELETE DIALOG */}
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

export default ProductCategoriesPage
