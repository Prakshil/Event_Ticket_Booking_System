import { useState } from 'react'
import { EVENT_CATEGORIES } from '../types'
import type { EventFilters } from '../lib/filters'
import { categoryLabel } from '../lib/format'
import { Button } from './ui/Button'
import { Field } from './ui/Field'
import { cardClass, inputClass } from './ui/styles'

interface SearchFiltersProps {
  filters: EventFilters
  appliedCategory: string
  onChange: (next: EventFilters) => void
  onSelectCategory: (category: string) => void
  onSubmit: () => void
  onClear: () => void
  activeCount: number
  busy: boolean
}

/**
 * Category pills apply immediately for fast browsing; text, date and price ranges submit
 * together so one search request covers the full set of filters.
 */
export function SearchFilters({
  filters,
  appliedCategory,
  onChange,
  onSelectCategory,
  onSubmit,
  onClear,
  activeCount,
  busy,
}: SearchFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(
    () =>
      filters.dateFrom !== '' ||
      filters.dateTo !== '' ||
      filters.priceMin !== '' ||
      filters.priceMax !== '',
  )

  function set<K extends keyof EventFilters>(key: K, value: string) {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
        <CategoryChip
          label="All events"
          active={appliedCategory === ''}
          onClick={() => onSelectCategory('')}
        />
        {EVENT_CATEGORIES.map((category) => (
          <CategoryChip
            key={category}
            label={categoryLabel(category)}
            active={appliedCategory === category}
            onClick={() => onSelectCategory(category)}
          />
        ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
        className={`${cardClass} space-y-4 p-4 sm:p-5`}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
          <Field label="Event name" htmlFor="filter-name">
            <input
              id="filter-name"
              type="search"
              value={filters.name}
              onChange={(event) => set('name', event.target.value)}
              placeholder="Search by event title…"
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
              placeholder="City, arena, or theatre…"
              maxLength={160}
              className={inputClass}
            />
          </Field>

          <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-1">
            <Button type="submit" busy={busy} className="flex-1 lg:flex-none">
              Search
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowAdvanced((open) => !open)}
              aria-expanded={showAdvanced}
            >
              {showAdvanced ? 'Less filters' : 'Dates & price'}
            </Button>
            {activeCount > 0 ? (
              <Button variant="ghost" onClick={onClear} disabled={busy}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        {showAdvanced ? (
          <div className="grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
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
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
          <span>
            {activeCount === 0
              ? 'Showing every upcoming event, soonest first.'
              : `${activeCount} filter${activeCount === 1 ? '' : 's'} applied.`}
          </span>
        </div>
      </form>
    </div>
  )
}

function CategoryChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        'rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700',
        active
          ? 'bg-teal-700 text-white shadow-xs'
          : 'border border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-100/70',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
