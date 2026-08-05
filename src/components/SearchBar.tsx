'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

export function SearchBar() {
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
    <form onSubmit={handleSubmit} role="search" className="flex w-full max-w-md gap-2">
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={dict.search.placeholder}
        aria-label={dict.search.label}
        className="min-h-11 w-full min-w-0 rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 dark:placeholder:text-antique focus:border-stone-900 focus:outline-none sm:min-h-0 dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200"
      />
      <button
        type="submit"
        className="min-h-11 shrink-0 rounded-sm bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800 sm:min-h-0 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
      >
        {dict.search.submit}
      </button>
    </form>
  )
}
