'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent, type SVGProps } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

/**
 * Search, living in the header rather than above the product grid.
 *
 * That move is what makes it work from anywhere: a shopper reading a product
 * page used to have to go back to the shop before they could search. Submitting
 * always lands on the localized shop root with `?q=`, so the grid is what
 * answers, wherever the search was typed.
 */
export function SearchBar({ className = '' }: { className?: string } = {}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [value, setValue] = useState(searchParams.get('q') ?? '')
  const { dict, href } = useI18n()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // Merge the query into the current params so active filters are preserved.
    const params = new URLSearchParams(searchParams.toString())
    const query = value.trim()
    if (query) params.set('q', query)
    else params.delete('q')
    const qs = params.toString()
    // Stay inside the active language when navigating.
    router.push(qs ? `${href()}?${qs}` : href())
  }

  return (
    <form onSubmit={handleSubmit} role="search" className={`relative ${className}`}>
      {/* The magnifier is decorative — the input already carries the label —
          and `pointer-events-none` keeps it from swallowing a click meant for
          the field it sits inside. Logical inset so it leads the text in both
          directions rather than sticking to the left in Arabic. */}
      <SearchIcon className="pointer-events-none absolute inset-s-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-smoke" />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={dict.search.placeholder}
        aria-label={dict.search.label}
        // Whitesmoke for the typed text, the placeholder and the magnifier in
        // the dark theme: against the near-black pill a stone grey was reading
        // as disabled rather than as an empty field waiting for input.
        className="h-11 w-full rounded-full border border-stone-200 bg-stone-100 ps-10 pe-4 text-sm text-stone-900 transition-colors placeholder:text-stone-400 focus:border-stone-400 focus:bg-surface focus:outline-none md:h-10 dark:border-line dark:bg-stone-900 dark:text-smoke dark:placeholder:text-smoke dark:focus:border-stone-500"
      />
      {/* Submitting is Enter, or this button for anyone who would rather press
          something. Hidden from the layout until the field has content, so an
          empty search bar stays a clean pill. */}
      {value.trim() && (
        <button
          type="submit"
          className="absolute inset-e-1 top-1/2 inline-flex h-9 -translate-y-1/2 items-center rounded-full bg-stone-900 px-4 text-xs font-medium text-white transition hover:bg-stone-800 md:h-8 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
        >
          {dict.search.submit}
        </button>
      )}
    </form>
  )
}

function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}
