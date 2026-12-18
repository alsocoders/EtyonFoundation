import React from 'react'
import { ChevronUp } from 'lucide-react'

export function PanelFooter() {
  const currentYear = new Date().getFullYear()

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (document.documentElement) {
      document.documentElement.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/70 px-4 py-2.5 text-xs text-slate-500 backdrop-blur-sm sm:px-6">
      <div className="flex items-center justify-between">
        <div className="text-slate-500 font-medium text-[11px] sm:text-xs">
          © {currentYear} Etyon Foundation. All rights reserved.
        </div>
        <button
          type="button"
          onClick={handleScrollTop}
          aria-label="Back to top"
          title="Back to top"
          className="flex size-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-400 hover:text-slate-700 hover:border-slate-300 transition-colors cursor-pointer"
        >
          <ChevronUp className="size-3.5" />
        </button>
      </div>
    </footer>
  )
}

export default PanelFooter
