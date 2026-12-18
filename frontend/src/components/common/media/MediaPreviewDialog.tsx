import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Download, ExternalLink, FileText } from 'lucide-react'

export interface MediaItem {
  id: string
  name: string
  url: string
  type: string
  size: string
  uploadedAt: string
  category?: 'document' | 'kyc' | 'photo' | 'receipt'
}

export interface MediaPreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: MediaItem | null
}

export function MediaPreviewDialog({ open, onOpenChange, item }: MediaPreviewDialogProps) {
  if (!item) return null

  const isImage = item.type.startsWith('image/') || item.url.match(/\.(jpeg|jpg|gif|png|webp)/i)
  const isPdf = item.type.includes('pdf') || item.url.match(/\.pdf/i)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-0 overflow-hidden rounded-2xl border border-slate-200">
        <DialogHeader className="px-5 py-3 border-b border-slate-100 flex flex-row items-center justify-between pr-12">
          <div>
            <DialogTitle className="text-base font-bold text-slate-800">{item.name}</DialogTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              {item.size} • Uploaded {item.uploadedAt}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a href={item.url} target="_blank" rel="noreferrer" download={item.name}>
              <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                Download
              </Button>
            </a>
          </div>
        </DialogHeader>

        <div className="flex items-center justify-center p-6 bg-slate-900/5 min-h-[360px] max-h-[70vh] overflow-auto">
          {isImage ? (
            <img
              src={item.url}
              alt={item.name}
              className="max-h-[60vh] max-w-full rounded-lg object-contain shadow-md"
            />
          ) : isPdf ? (
            <div className="flex flex-col items-center justify-center text-center p-8 bg-white rounded-xl shadow-xs border border-slate-200">
              <FileText className="h-16 w-16 text-rose-500 mb-3" />
              <h4 className="font-semibold text-slate-800 text-sm">{item.name}</h4>
              <p className="text-xs text-slate-500 mt-1 mb-4">Adobe Acrobat PDF Document</p>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open PDF in new tab
              </a>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8">
              <FileText className="h-14 w-14 text-indigo-500 mb-2" />
              <p className="text-sm font-medium text-slate-700">{item.name}</p>
              <span className="text-xs text-slate-400 mt-1">{item.type}</span>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default MediaPreviewDialog
