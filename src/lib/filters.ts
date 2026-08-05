// Pure helpers for reading/writing shop filters to the URL query string.
// Kept free of server-only imports so both pages and components can use them.

export type ProductFilters = {
  search?: string // free-text query, matched against title/description
  category?: string // category slug
  sizes: string[] // variant size values, e.g. ['m', 'l']
  colors: string[] // variant color names, e.g. ['Navy']
  sort: SortKey // how the grid is ordered
  page: number // 1-based
}

/**
 * The orderings offered in the UI, mapped to Payload `sort` expressions.
 *
 * A closed set rather than a free-text parameter: `sort` goes straight into the
 * database query, so accepting arbitrary strings from the URL would let anyone
 * order by — and therefore probe — any column on the collection.
 */
export const SORT_OPTIONS = {
  newest: '-createdAt',
  priceAsc: 'price',
  priceDesc: '-price',
} as const

export type SortKey = keyof typeof SORT_OPTIONS

export const DEFAULT_SORT: SortKey = 'newest'

/** Products per page. */
export const PAGE_SIZE = 24

const toSortKey = (value: string | undefined): SortKey =>
  value && value in SORT_OPTIONS ? (value as SortKey) : DEFAULT_SORT

type SearchParams = Record<string, string | string[] | undefined>

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function listValue(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value.join(',') : (value ?? '')
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

/** Read filters out of Next.js searchParams. */
export function parseFilters(searchParams: SearchParams): ProductFilters {
  return {
    search: firstValue(searchParams.q)?.trim() || undefined,
    category: firstValue(searchParams.category) || undefined,
    sizes: listValue(searchParams.size),
    colors: listValue(searchParams.color),
    sort: toSortKey(firstValue(searchParams.sort)),
    page: Math.max(1, Math.floor(Number(firstValue(searchParams.page)) || 1)),
  }
}

/** Serialise filters back into a query string (e.g. "?category=hoodies&size=m,l"). */
export function filtersToQuery(filters: ProductFilters): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('q', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.sizes.length) params.set('size', filters.sizes.join(','))
  if (filters.colors.length) params.set('color', filters.colors.join(','))
  if (filters.sort !== DEFAULT_SORT) params.set('sort', filters.sort)
  // Page 1 is implied; keeping it out of the URL means changing a filter and
  // landing back on page 1 produces the same link the nav already points at.
  if (filters.page > 1) params.set('page', String(filters.page))
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function hasAnyFilter(filters: ProductFilters): boolean {
  return (
    Boolean(filters.search) ||
    Boolean(filters.category) ||
    filters.sizes.length > 0 ||
    filters.colors.length > 0
  )
}

function toggleInList(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

// Each of these returns a NEW filters object with one value toggled — used to
// build the href for a filter link (clicking adds it, clicking again removes it).
// They all reset to page 1: page 3 of the previous result set describes nothing
// in the new one, and usually doesn't exist in it.
export function toggleCategory(filters: ProductFilters, slug: string): ProductFilters {
  return { ...filters, category: filters.category === slug ? undefined : slug, page: 1 }
}

export function toggleSize(filters: ProductFilters, size: string): ProductFilters {
  return { ...filters, sizes: toggleInList(filters.sizes, size), page: 1 }
}

export function toggleColor(filters: ProductFilters, color: string): ProductFilters {
  return { ...filters, colors: toggleInList(filters.colors, color), page: 1 }
}

export function withSort(filters: ProductFilters, sort: SortKey): ProductFilters {
  return { ...filters, sort, page: 1 }
}

export function withPage(filters: ProductFilters, page: number): ProductFilters {
  return { ...filters, page }
}
