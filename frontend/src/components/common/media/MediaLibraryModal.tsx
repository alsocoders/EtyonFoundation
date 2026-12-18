import React, { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Upload,
  Search,
  Check,
  FileText,
  Trash2,
  Eye,
  Plus,
  Image as ImageIcon,
  FolderOpen,
} from 'lucide-react'
import { MediaItem, MediaPreviewDialog } from './MediaPreviewDialog'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { toast } from 'sonner'

export interface MediaLibraryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (item: MediaItem) => void
  category?: 'all' | 'kyc' | 'photo' | 'document' | 'receipt'
  title?: string
}

// Initial default preloaded library items for Etyon Foundation microfinance records
const DEFAULT_MEDIA_ITEMS: MediaItem[] = [
  {
    id: 'm-1',
    name: 'aadhaar_card_front.jpg',
    url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&q=80',
    type: 'image/jpeg',
    size: '184 KB',
    uploadedAt: 'Today, 10:15 AM',
    category: 'kyc',
  },
  {
    id: 'm-2',
    name: 'pan_card_document.jpg',
    url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
    type: 'image/jpeg',
    size: '220 KB',
    uploadedAt: 'Yesterday',
    category: 'kyc',
  },
  {
    id: 'm-3',
    name: 'customer_passport_photo.jpg',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
    type: 'image/jpeg',
    size: '95 KB',
    uploadedAt: '01/10/2026',
    category: 'photo',
  },
  {
    id: 'm-4',
    name: 'loan_agreement_signed.pdf',
    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    type: 'application/pdf',
    size: '410 KB',
    uploadedAt: '30/09/2026',
    category: 'document',
  },
  {
    id: 'm-5',
    name: 'bank_passbook_copy.jpg',
    url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80',
    type: 'image/jpeg',
    size: '315 KB',
    uploadedAt: '28/09/2026',
    category: 'document',
  },
  {
    id: 'm-6',
    name: 'bank_deposit_challan_sbi.jpg',
    url: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?auto=format&fit=crop&w=600&q=80',
    type: 'image/jpeg',
    size: '142 KB',
    uploadedAt: '27/09/2026',
    category: 'receipt',
  },
]

export function MediaLibraryModal({
  open,
  onOpenChange,
  onSelect,
  category = 'all',
  title = 'Media & Document Library',
}: MediaLibraryModalProps) {
  const [items, setItems] = useState<MediaItem[]>(DEFAULT_MEDIA_ITEMS)
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'all' | 'kyc' | 'photo' | 'document' | 'receipt'>(category)
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Reset category tab and fetch server uploaded files when modal opens
  React.useEffect(() => {
    if (open) {
      setActiveTab(category)
      setSelectedItem(null)
      setSearchQuery('')
      api.upload.list().then((serverFiles) => {
        if (serverFiles && serverFiles.length > 0) {
          setItems((prev) => {
            const existingIds = new Set(prev.map((i) => i.id))
            const newFiles = serverFiles.filter((sf: any) => !existingIds.has(sf.id))
            return [...newFiles, ...prev]
          })
        }
      }).catch(() => {})
    }
  }, [open, category])

  // Filter items
  const filteredItems = items.filter((item) => {
    if (activeTab !== 'all' && item.category !== activeTab) {
      return false
    }
    if (searchQuery.trim()) {
      return item.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
    }
    return true
  })

  // Handle server and local file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    Array.from(files).forEach(async (file) => {
      const isImg = file.type.startsWith('image/')
      const cat = isImg ? (activeTab === 'kyc' ? 'kyc' : 'photo') : (activeTab === 'kyc' ? 'kyc' : 'document')
      try {
        const uploadRes = await api.upload.file(file, cat)
        const newItem: MediaItem = {
          id: `upload-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          name: uploadRes.fileName || file.name,
          url: uploadRes.fullUrl || uploadRes.fileUrl,
          type: file.type || 'application/octet-stream',
          size: uploadRes.size || `${Math.round(file.size / 1024)} KB`,
          uploadedAt: 'Just now',
          category: cat,
        }
        setItems((prev) => [newItem, ...prev])
        setSelectedItem(newItem)
        toast.success(`Uploaded: ${file.name}`)
      } catch (err: any) {
        toast.error(err?.message || `Failed to upload ${file.name}. Please try again.`)
      }
    })
  }

  const handleDeleteItem = async (e: React.MouseEvent, item: MediaItem) => {
    e.stopPropagation()
    setItems((prev) => prev.filter((i) => i.id !== item.id))
    if (selectedItem?.id === item.id) {
      setSelectedItem(null)
    }
    try {
      await api.upload.delete(item.name)
      toast.success(`Deleted ${item.name}`)
    } catch {
      toast.success(`Removed ${item.name}`)
    }
  }

  const handleConfirmSelect = () => {
    if (selectedItem) {
      onSelect(selectedItem)
      onOpenChange(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col h-[85vh] max-h-[820px]">
          {/* 1. FIXED HEADER */}
          <DialogHeader className="shrink-0 border-b border-slate-200/80 bg-white px-5 sm:px-6 py-3.5 pr-12 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <FolderOpen className="h-5 w-5 text-indigo-600" />
                  {title}
                </DialogTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select existing KYC files or upload new identity documents & photos
                </p>
              </div>

              {/* Upload trigger button */}
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <Button
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Document
                </Button>
              </div>
            </div>

            {/* Sub-toolbar: Search & Category Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 mt-1 border-t border-slate-100">
              {/* Category tabs */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                {(['all', 'kyc', 'photo', 'document', 'receipt'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      'px-2.5 py-1 text-xs rounded-lg font-medium capitalize cursor-pointer transition-colors whitespace-nowrap',
                      activeTab === tab
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    )}
                  >
                    {tab === 'all' ? 'All Files' : tab === 'kyc' ? 'KYC Proofs' : tab}
                  </button>
                ))}
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search file name..."
                  className="h-7 pl-8 text-xs bg-slate-50 border-slate-200"
                />
              </div>
            </div>
          </DialogHeader>

          {/* 2. SCROLLABLE BODY */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50/50">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {/* Upload Drop Tile */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white p-3 text-center transition-all hover:border-indigo-500 hover:bg-indigo-50/20 cursor-pointer"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                  <Plus className="h-5 w-5 text-slate-500 group-hover:text-indigo-600" />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-700 group-hover:text-indigo-700">
                    Upload
                  </span>
                  <span className="block text-[10px] text-slate-400">PDF, JPG, PNG</span>
                </div>
              </button>

              {/* File Cards */}
              {filteredItems.map((item) => {
                const isSelected = selectedItem?.id === item.id
                const isImage = item.type.startsWith('image/')
                const ext = item.name.split('.').pop()?.toUpperCase() || 'FILE'

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={cn(
                      'group relative flex aspect-square flex-col overflow-hidden rounded-xl border bg-white p-1.5 transition-all cursor-pointer shadow-2xs',
                      isSelected
                        ? 'border-indigo-600 ring-2 ring-indigo-500/30 shadow-md bg-indigo-50/10'
                        : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    )}
                  >
                    {/* Thumbnail area */}
                    <div className="relative flex-1 overflow-hidden rounded-lg bg-slate-100 flex items-center justify-center">
                      {isImage ? (
                        <img
                          src={item.url}
                          alt={item.name}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center">
                          <FileText className="h-8 w-8 text-rose-500" />
                          <span className="text-[10px] font-bold text-slate-500 uppercase mt-1">
                            {ext}
                          </span>
                        </div>
                      )}

                      {/* Extension Badge */}
                      <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/80 px-1 py-0.5 text-[9px] font-bold text-white uppercase backdrop-blur-xs">
                        {ext}
                      </span>

                      {/* Selected Checkmark Badge */}
                      {isSelected && (
                        <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xs">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </div>
                      )}

                      {/* Hover Overlay Actions */}
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setPreviewItem(item)
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 hover:bg-slate-100 shadow-xs cursor-pointer"
                          title="Preview"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteItem(e, item)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-rose-600 hover:bg-rose-50 shadow-xs cursor-pointer"
                          title="Delete file"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Metadata Footer */}
                    <div className="p-1.5">
                      <p className="truncate text-[11px] font-medium text-slate-800" title={item.name}>
                        {item.name}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                        <span>{item.size}</span>
                        <span>{item.uploadedAt}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 3. FIXED FOOTER */}
          <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/90 px-5 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {selectedItem ? (
                <span className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800 truncate max-w-xs">
                    {selectedItem.name}
                  </span>
                  <span className="text-slate-400">({selectedItem.size})</span>
                </span>
              ) : (
                <span>No document selected</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-8 text-xs cursor-pointer border-slate-200"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!selectedItem}
                onClick={handleConfirmSelect}
                className="h-8 gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                Select Document
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Media Preview Dialog */}
      <MediaPreviewDialog
        open={Boolean(previewItem)}
        onOpenChange={(isOpen) => !isOpen && setPreviewItem(null)}
        item={previewItem}
      />
    </>
  )
}

export default MediaLibraryModal
