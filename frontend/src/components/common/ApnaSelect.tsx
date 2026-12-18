import React, { useState, useRef, useEffect, useMemo } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ApnaSelectOption {
  value: string | number
  label: string
  disabled?: boolean
  meta?: string
}

export interface ApnaSelectProps {
  options: (ApnaSelectOption | string)[]
  value?: string | number | (string | number)[]
  defaultValue?: string | number | (string | number)[]
  onChange?: (value: any) => void
  multiple?: boolean
  searchable?: boolean
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  className?: string
  triggerClassName?: string
  clearable?: boolean
  placement?: 'auto' | 'top' | 'bottom'
}

export function ApnaSelect({
  options = [],
  value,
  defaultValue,
  onChange,
  multiple = false,
  searchable,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  emptyText = 'No options found',
  disabled = false,
  className,
  triggerClassName,
  clearable = false,
  placement = 'auto',
}: ApnaSelectProps) {
  const [internalValue, setInternalValue] = useState<any>(
    defaultValue !== undefined ? defaultValue : multiple ? [] : ''
  )
  const isControlled = value !== undefined
  const currentValue = isControlled ? value : internalValue

  const [open, setOpen] = useState(false)
  const [openUpwards, setOpenUpwards] = useState(placement === 'top')
  const [searchQuery, setSearchQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const updateDirection = React.useCallback(() => {
    if (placement === 'top') {
      setOpenUpwards(true)
      return
    }
    if (placement === 'bottom') {
      setOpenUpwards(false)
      return
    }
    if (!containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const viewportHeight = window.innerHeight

    const spaceBelowViewport = viewportHeight - rect.bottom
    const spaceAboveViewport = rect.top

    let scrollParent = containerRef.current.parentElement
    let spaceBelowParent = spaceBelowViewport
    let spaceAboveParent = spaceAboveViewport

    while (scrollParent && scrollParent !== document.body) {
      const style = window.getComputedStyle(scrollParent)
      const ov = style.overflowY
      if (ov === 'auto' || ov === 'scroll' || ov === 'hidden') {
        const parentRect = scrollParent.getBoundingClientRect()
        spaceBelowParent = parentRect.bottom - rect.bottom
        spaceAboveParent = rect.top - parentRect.top
        break
      }
      scrollParent = scrollParent.parentElement
    }

    const availableBelow = Math.min(spaceBelowViewport, spaceBelowParent)
    const availableAbove = Math.min(spaceAboveViewport, spaceAboveParent)

    // Standard dropdown needs ~200-240px. If space below is limited and more space above, open upwards!
    const shouldGoUp = availableBelow < 220 && availableAbove > availableBelow
    setOpenUpwards(shouldGoUp)
  }, [placement])

  // Normalize options to object format
  const normalizedOptions: ApnaSelectOption[] = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === 'string' || typeof opt === 'number') {
        return { value: opt, label: String(opt) }
      }
      return opt
    })
  }, [options])

  const shouldSearch = searchable ?? normalizedOptions.length > 5

  // Filter options based on search query
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return normalizedOptions
    const q = searchQuery.toLowerCase().trim()
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.meta && opt.meta.toLowerCase().includes(q))
    )
  }, [normalizedOptions, searchQuery])

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
        setSearchQuery('')
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  // Update direction when opened or when window scrolls/resizes
  useEffect(() => {
    if (open) {
      updateDirection()
    }
  }, [open, updateDirection])

  useEffect(() => {
    if (!open) return
    const handleScrollOrResize = () => {
      updateDirection()
    }
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)
    return () => {
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [open, updateDirection])

  // Focus search input when opened
  useEffect(() => {
    if (open && shouldSearch) {
      setTimeout(() => {
        searchInputRef.current?.focus()
      }, 50)
    }
  }, [open, shouldSearch])

  // Selected label display helper
  const displayLabel = useMemo(() => {
    if (multiple) {
      const arr = Array.isArray(currentValue) ? currentValue : []
      if (arr.length === 0) return placeholder
      const labels = arr.map((val) => {
        const found = normalizedOptions.find((o) => String(o.value) === String(val))
        return found ? found.label : String(val)
      })
      if (labels.length <= 2) return labels.join(', ')
      return `${labels.slice(0, 2).join(', ')} +${labels.length - 2} more`
    }

    if (currentValue === '' || currentValue === undefined || currentValue === null) {
      return placeholder
    }
    const found = normalizedOptions.find((o) => String(o.value) === String(currentValue))
    return found ? found.label : String(currentValue)
  }, [currentValue, multiple, normalizedOptions, placeholder])

  const isSelected = (val: string | number) => {
    if (multiple) {
      return Array.isArray(currentValue) && currentValue.some((v) => String(v) === String(val))
    }
    return String(currentValue) === String(val)
  }

  const handleSelect = (optionVal: string | number) => {
    if (multiple) {
      const arr = Array.isArray(currentValue) ? [...currentValue] : []
      const index = arr.findIndex((v) => String(v) === String(optionVal))
      let next: any[]
      if (index > -1) {
        next = arr.filter((_, i) => i !== index)
      } else {
        next = [...arr, optionVal]
      }
      if (!isControlled) setInternalValue(next)
      onChange?.(next)
    } else {
      if (!isControlled) setInternalValue(optionVal)
      onChange?.(optionVal)
      setOpen(false)
      setSearchQuery('')
    }
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    const next = multiple ? [] : ''
    if (!isControlled) setInternalValue(next)
    onChange?.(next)
  }

  const handleToggle = () => {
    if (disabled) return
    if (!open) {
      updateDirection()
    }
    setOpen((prev) => !prev)
  }

  const hasValue = multiple
    ? Array.isArray(currentValue) && currentValue.length > 0
    : currentValue !== '' && currentValue !== undefined && currentValue !== null

  return (
    <div ref={containerRef} className={cn('relative w-full', open && 'z-30', className)}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={cn(
          'flex h-9 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-normal text-slate-800 shadow-2xs transition-colors hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
          !hasValue && 'text-slate-400',
          open && 'border-indigo-500 ring-2 ring-indigo-500/20',
          triggerClassName
        )}
      >
        <span className="truncate text-left">{displayLabel}</span>
        <div className="flex items-center gap-1 shrink-0 ml-1.5">
          {clearable && hasValue && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              'h-4 w-4 text-slate-400 transition-transform duration-200',
              open && 'rotate-180'
            )}
          />
        </div>
      </button>

      {/* Dropdown Popup (Opens Upwards or Downwards dynamically) */}
      {open && (
        <div
          className={cn(
            'absolute left-0 z-50 max-h-72 w-full min-w-[200px] overflow-hidden rounded-xl border border-slate-200/90 bg-white p-1 text-slate-800 shadow-xl duration-150 animate-in fade-in-0 zoom-in-95',
            openUpwards
              ? 'bottom-full mb-1.5 slide-in-from-bottom-2'
              : 'top-full mt-1.5 slide-in-from-top-2'
          )}
        >
          {/* Search Input when searchable */}
          {shouldSearch && (
            <div className="relative border-b border-slate-100 p-1.5 mb-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-md bg-slate-50 pl-8 pr-7 py-1 text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 border border-slate-200/70"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 py-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const selected = isSelected(opt.value)
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt.value)}
                    className={cn(
                      'relative flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left cursor-pointer transition-colors',
                      selected
                        ? 'bg-indigo-50 font-semibold text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-50',
                      opt.disabled && 'cursor-not-allowed opacity-40'
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                  </button>
                )
              })
            ) : (
              <div className="py-4 text-center text-xs text-slate-400">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ApnaSelect
