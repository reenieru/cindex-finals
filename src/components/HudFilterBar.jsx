import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';

export default function HudFilterBar({
  searchId,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filteredCount,
  totalCount,
  hasActiveFilters = false,
  onReset,
  viewMode,
  onViewModeChange,
  compact = false,
  className = '',
  children,
}) {
  return (
    <div
      className={`hud-card-light border border-[#0A0A0C]/15 hud-chamfer-sm ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      } ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 bg-[#F7F8FA] border border-[#0A0A0C]/18 focus-within:border-[#E10600] transition-colors flex items-center gap-2.5 px-3 min-h-[40px]">
          <Search size={15} aria-hidden="true" className="text-[#E10600] shrink-0" />
          <label htmlFor={searchId} className="sr-only">
            {searchPlaceholder}
          </label>
          <input
            id={searchId}
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            autoComplete="off"
            className="w-full bg-transparent text-sm text-[#0A0A0C] placeholder:text-[#555963]/70 focus:outline-none py-1.5"
          />
          {searchValue !== '' && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search query"
              className="p-1 text-[#555963] hover:text-[#E10600] transition-colors cursor-pointer shrink-0"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#555963] whitespace-nowrap">
            <SlidersHorizontal size={13} className="text-[#E10600]" aria-hidden="true" />
            <span className="font-numeral tracking-[0.12em] text-[#0A0A0C] tabular-nums">
              {String(filteredCount).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
            </span>
          </div>

          {typeof onViewModeChange === 'function' && (
            <div
              className="inline-flex items-center bg-[#F7F8FA] border border-[#0A0A0C]/15 p-0.5 hud-chamfer-sm"
              role="group"
              aria-label="View layout mode"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-display tracking-[0.1em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-[#0A0A0C] text-white'
                    : 'text-[#555963] hover:text-[#0A0A0C]'
                }`}
              >
                <LayoutGrid size={12} aria-hidden="true" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-display tracking-[0.1em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'list'
                    ? 'bg-[#0A0A0C] text-white'
                    : 'text-[#555963] hover:text-[#0A0A0C]'
                }`}
              >
                <List size={12} aria-hidden="true" />
                <span>List</span>
              </button>
            </div>
          )}

          {hasActiveFilters && typeof onReset === 'function' && (
            <button
              type="button"
              onClick={onReset}
              className="px-3 py-1.5 border border-[#0A0A0C]/20 bg-white hover:border-[#E10600] hover:text-[#E10600] text-[11px] font-display tracking-[0.12em] uppercase text-[#0A0A0C] transition-colors cursor-pointer whitespace-nowrap hud-chamfer-sm"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {children && (
        <div className="mt-3 pt-3 border-t border-[#0A0A0C]/10 flex flex-wrap items-center gap-2.5">
          {children}
        </div>
      )}
    </div>
  );
}
