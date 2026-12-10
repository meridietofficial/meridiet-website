import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Search } from 'lucide-react'

export type SelectOption = {
  value: string
  label: string
  isGroup?: boolean   // true → renders as a non-clickable section header
}

type Props = {
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  disabled?: boolean
  hasError?: boolean
}

const SearchableSelect = ({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  disabled = false,
  hasError = false,
}: Props) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({})
  const wrapRef  = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Calculate fixed position for the portal dropdown
  useEffect(() => {
    if (!open || !wrapRef.current) return
    const rect = wrapRef.current.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const spaceBelow = viewportHeight - rect.bottom
    const dropdownMaxHeight = 260 // matches ss-list max-height + search row

    // Flip above if not enough space below
    const showAbove = spaceBelow < dropdownMaxHeight && rect.top > dropdownMaxHeight
    setDropdownStyle({
      position: 'fixed',
      top: showAbove ? rect.top - dropdownMaxHeight - 4 : rect.bottom + 4,
      left: rect.left,
      minWidth: rect.width,
      maxWidth: Math.min(340, window.innerWidth - rect.left - 12),
      zIndex: 9999,
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    setTimeout(() => inputRef.current?.focus(), 0)

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (wrapRef.current?.contains(target)) return
      const portal = document.getElementById('ss-portal')
      if (portal?.contains(target)) return
      setOpen(false)
      setSearch('')
    }

    // Close on scroll only when scrolling happens OUTSIDE the dropdown portal
    const handleScroll = (e: Event) => {
      const portal = document.getElementById('ss-portal')
      if (portal?.contains(e.target as Node)) return
      setOpen(false)
      setSearch('')
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('scroll', handleScroll, true)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('scroll', handleScroll, true)
    }
  }, [open])

  // When searching, keep group headers only if they precede at least one match
  const filtered: SelectOption[] = (() => {
    if (!search.trim()) return options
    const q = search.toLowerCase()
    const result: SelectOption[] = []
    let pendingGroup: SelectOption | null = null
    for (const opt of options) {
      if (opt.isGroup) {
        pendingGroup = opt
      } else if (opt.label.toLowerCase().includes(q)) {
        if (pendingGroup) { result.push(pendingGroup); pendingGroup = null }
        result.push(opt)
      }
    }
    return result
  })()

  const selectedLabel = options.find(o => !o.isGroup && o.value === value)?.label ?? ''

  return (
    <div className={`ss-wrap${disabled ? ' ss-wrap--disabled' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className={`ss-trigger${open ? ' ss-trigger--open' : ''}${hasError ? ' ss-trigger--err' : ''}`}
        onClick={() => { if (!disabled) setOpen(p => !p) }}
      >
        <span className={selectedLabel ? 'ss-value' : 'ss-placeholder'}>
          {selectedLabel || placeholder}
        </span>
        {selectedLabel && !disabled && (
          <span
            role="button"
            className="ss-trigger-clear"
            onClick={e => { e.stopPropagation(); onChange(''); setOpen(false); setSearch('') }}
          >
            ×
          </span>
        )}
        <ChevronDown size={14} className={`ss-chevron${open ? ' rotated' : ''}`} />
      </button>

      {open && createPortal(
        <div id="ss-portal" className="ss-dropdown" style={dropdownStyle}>
          <div className="ss-search-wrap">
            <Search size={13} className="ss-search-icon" />
            <input
              ref={inputRef}
              className="ss-search-input"
              type="text"
              placeholder={searchPlaceholder}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button type="button" className="ss-clear" onClick={() => setSearch('')}>×</button>
            )}
          </div>

          <div className="ss-list">
            {filtered.length > 0 ? (
              filtered.map((o, i) =>
                o.isGroup ? (
                  <div key={`g-${i}`} className="ss-group-header">{o.label}</div>
                ) : (
                  <button
                    key={o.value}
                    type="button"
                    className={`ss-option${o.value === value ? ' sel' : ''}`}
                    onClick={() => { onChange(o.value); setOpen(false); setSearch('') }}
                  >
                    {o.label}
                    {o.value === value && <span className="ss-option-check">✓</span>}
                  </button>
                )
              )
            ) : (
              <p className="ss-empty">No results for "{search}"</p>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

export default SearchableSelect
