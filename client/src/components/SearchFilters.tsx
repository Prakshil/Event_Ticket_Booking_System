import { EVENT_CATEGORIES } from '../types'
import type { EventFilters } from '../lib/filters'
import { categoryLabel } from '../lib/format'
import { Button } from './ui/Button'
import { Field } from './ui/Field'
import { cardClass, inputClass, selectClass } from './ui/styles'

interface SearchFiltersProps {
  filters: EventFilters
  onChange: (next: EventFilters) => void
  onSubmit: () => void
  onClear: () => void
  activeCount: number
  busy: boolean
}

/**
 * Fully controlled: the page owns the draft filters and decides when they are applied.
 * Submitting is explicit (a button) rather than per-keystroke, so one search request
 * covers all seven fields instead of seven.
 */
export function SearchFilters({
  filters,
  onChange,
  onSubmit,
  onClear,
  activeCount,
  busy,
}: SearchFiltersProps) {
  function set<K extends keyof EventFilters>(key: K, value: string) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className={`${cardClass} space-y-4 p-5`}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Event name" htmlFor="filter-name">
          <input
            id="filter-name"
            type="search"
            value={filters.name}
            onChange={(event) => set('name', event.target.value)}
            placeholder="e.g. Nova"
            maxLength={160}
            className={inputClass}
          />
        </Field>

        <Field label="Venue" htmlFor="filter-venue">
          <input
            id="filter-venue"
            type="search"
            value={filters.venue}
            onChange={(event) => set('venue', event.target.value)}
            placeholder="e.g. Mumbai"
            maxLength={160}
            className={inputClass}
          />
        </Field>

        <Field label="Category" htmlFor="filter-category">
          <select
            id="filter-category"
            value={filters.category}
            onChange={(event) => set('category', event.target.value)}
            className={selectClass}
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {categoryLabel(category)}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From date" htmlFor="filter-date-from">
          <input
            id="filter-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(event) => set('dateFrom', event.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="To date" htmlFor="filter-date-to" hint="Includes the whole day.">
          <input
            id="filter-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(event) => set('dateTo', event.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="Min price (₹)" htmlFor="filter-price-min">
          <input
            id="filter-price-min"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={filters.priceMin}
            onChange={(event) => set('priceMin', event.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </Field>

        <Field label="Max price (₹)" htmlFor="filter-price-max">
          <input
            id="filter-price-max"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={filters.priceMax}
            onChange={(event) => set('priceMax', event.target.value)}
            placeholder="Any"
            className={inputClass}
          />
        </Field>

        <div className="flex items-end gap-2">
          <Button type="submit" busy={busy} className="flex-1">
            Search
          </Button>
          <Button
            variant="secondary"
            onClick={onClear}
            disabled={activeCount === 0 || busy}
          >
            Clear
          </Button>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        {activeCount === 0
          ? 'Showing every upcoming event. Add a filter to narrow the list.'
          : `${activeCount} filter${activeCount === 1 ? '' : 's'} applied.`}
      </p>
    </form>
  )
}
