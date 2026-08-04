// Pure helpers for reading/writing shop filters to the URL query string.
// Kept free of server-only imports so both pages and components can use them.

export type ProductFilters = {
  search?: string // free-text query, matched against title/description
  category?: string // category slug
  sizes: string[] // variant size values, e.g. ['m', 'l']
  colors: string[] // variant color names, e.g. ['Navy']
}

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
  }
}

/** Serialise filters back into a query string (e.g. "?category=hoodies&size=m,l"). */
export function filtersToQuery(filters: ProductFilters): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('q', filters.search)
  if (filters.category) params.set('category', filters.category)
  if (filters.sizes.length) params.set('size', filters.sizes.join(','))
  if (filters.colors.length) params.set('color', filters.colors.join(','))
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
export function toggleCategory(filters: ProductFilters, slug: string): ProductFilters {
  return { ...filters, category: filters.category === slug ? undefined : slug }
}

export function toggleSize(filters: ProductFilters, size: string): ProductFilters {
  return { ...filters, sizes: toggleInList(filters.sizes, size) }
}

export function toggleColor(filters: ProductFilters, color: string): ProductFilters {
  return { ...filters, colors: toggleInList(filters.colors, color) }
}
