import React, { useState } from 'react'
import { FileText, Plus, X, Eye, Check } from 'lucide-react'
import { MediaLibraryModal } from './MediaLibraryModal'
import { MediaItem, MediaPreviewDialog } from './MediaPreviewDialog'
import { cn } from '@/lib/utils'

export interface MediaPickerProps {
  value?: string | null
  fileName?: string
  onChange?: (url: string) => void
  label?: string
  placeholder?: string
  category?: 'all' | 'kyc' | 'photo' | 'document' | 'receipt'
  className?: string
}

export function MediaPicker({
  value,
  fileName,
  onChange,
  label = 'Document / Photo',
  placeholder = 'Select from Media Library',
  category = 'all',
  className,
}: MediaPickerProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const isImage = value
    ? value.match(/\.(jpeg|jpg|gif|png|webp)/i) || value.includes('photo') || value.startsWith('data:image') || value.includes('unsplash')
    : false

  const rawName = fileName || (value ? value.split('/').pop()?.split('?')[0] : '') || 'Document'
  const displayFileName = rawName.length > 30 ? `${rawName.substring(0, 27)}...` : rawName
  const ext = rawName.includes('.') ? rawName.split('.').pop()?.toUpperCase() : isImage ? 'JPG' : 'PDF'

  const handleSelect = (item: MediaItem) => {
    onChange?.(item.url)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange?.('')
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">{label}</label>
          {value && (
            <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1">
              <Check className="h-3 w-3 stroke-[3]" />
              Attached
            </span>
          )}
        </div>
      )}

      {value ? (
        <div className="relative group flex items-center justify-between p-3 rounded-xl border border-slate-200/90 bg-white shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all">
          {/* Thumbnail preview & Details */}
          <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
            <div className="relative h-12 w-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center border border-slate-200/80 shadow-2xs">
              {isImage ? (
                <img
                  src={value}
                  alt={displayFileName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    // Fallback to icon if remote URL error
                    ;(e.target as HTMLElement).style.display = 'none'
                  }}
                />
              ) : (
                <FileText className="h-6 w-6 text-rose-500" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-800 truncate" title={rawName}>
                {displayFileName}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200/60">
                  <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                  Uploaded & Verified
                </span>
                <span className="text-[10px] text-slate-400 uppercase font-mono bg-slate-50 px-1 py-0.5 rounded border border-slate-200/60">
                  {ext}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Preview document"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-2.5 py-1 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50/80 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              Change
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Remove document"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex h-16 w-full items-center justify-between rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-left transition-all hover:border-indigo-400 hover:bg-indigo-50/20 group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-200/70 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-xs font-semibold text-slate-700 group-hover:text-indigo-700 transition-colors">
                {placeholder}
              </span>
              <span className="block text-[10px] text-slate-400">PDF, JPG, PNG (Max 5MB)</span>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity pr-1">
            Attach &rarr;
          </span>
        </button>
      )}

      {/* Library Modal */}
      <MediaLibraryModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSelect={handleSelect}
        category={category}
        title={`Select ${label.replace(/\*/g, '').trim()}`}
      />

      {/* Preview Dialog */}
      {value && (
        <MediaPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          item={{
            id: 'temp-preview',
            name: rawName || 'Document Preview',
            url: value,
            type: isImage ? 'image/jpeg' : 'application/pdf',
            size: '250 KB',
            uploadedAt: 'Active Record',
          }}
        />
      )}
    </div>
  )
}

export default MediaPicker
