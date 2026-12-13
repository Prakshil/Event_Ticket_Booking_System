import type { SearchQuery } from '../api/client'

/**
 * Filters live in form state as strings because that is what inputs produce. They are
 * converted to the API's query shape once, at the boundary, so no component has to parse.
 */
export interface EventFilters {
  name: string
  venue: string
  category: string
  priceMin: string
  priceMax: string
  dateFrom: string
  dateTo: string
}

export const EMPTY_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  priceMin: '',
  priceMax: '',
  dateFrom: '',
  dateTo: '',
}

/** An empty box means "do not filter", so blank values are dropped rather than sent. */
export function toSearchQuery(filters: EventFilters): SearchQuery {
  const query: SearchQuery = {}

  const text = (value: string) => value.trim()
  if (text(filters.name)) query.name = text(filters.name)
  if (text(filters.venue)) query.venue = text(filters.venue)
  if (text(filters.category)) query.category = text(filters.category)
  if (text(filters.priceMin)) query.priceMin = text(filters.priceMin)
  if (text(filters.priceMax)) query.priceMax = text(filters.priceMax)
  if (text(filters.dateFrom)) query.dateFrom = text(filters.dateFrom)
  if (text(filters.dateTo)) query.dateTo = text(filters.dateTo)

  return query
}

/** Drives "no filters yet" copy and the Clear button's disabled state. */
export function countActiveFilters(filters: EventFilters): number {
  return Object.keys(toSearchQuery(filters)).length
}

/**
 * A date-only "to" value covers the whole day. The API already does this, but saying it
 * out loud in the UI copy is what makes the range feel predictable.
 */
export function describeFilters(filters: EventFilters): string {
  return countActiveFilters(filters) === 0 ? 'All upcoming events' : 'Matching events'
}
