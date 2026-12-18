import React, { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal'
import { cn } from '@/lib/utils'

export interface PanelGlobalSearchProps {
  className?: string
  shortcutLabel?: string
}

export function PanelGlobalSearch({
  className,
  shortcutLabel = 'Ctrl K',
}: PanelGlobalSearchProps) {
  const [modalOpen, setModalOpen] = useState(false)

  // Listen for keyboard shortcut (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setModalOpen(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className={cn(
          'relative flex h-9 w-full max-w-md items-center justify-between rounded-lg border border-slate-200/90 bg-slate-50/80 px-3 text-xs text-slate-500 transition-all hover:border-slate-300 hover:bg-slate-100/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500/40 cursor-pointer shadow-2xs',
          className
        )}
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="size-3.5 text-slate-400 shrink-0" />
          <span className="truncate">Search customers, loans, centres, receipts</span>
        </span>
        <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border border-slate-200 bg-white px-1.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline-flex shrink-0">
          {shortcutLabel}
        </kbd>
      </button>

      {/* Global Search Dialog Modal */}
      <GlobalSearchModal open={modalOpen} onOpenChange={setModalOpen} />
    </>
  )
}

export default PanelGlobalSearch
