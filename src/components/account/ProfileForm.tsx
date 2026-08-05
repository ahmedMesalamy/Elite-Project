'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { fieldErrors, isDuplicateEmail } from '@/lib/api-errors'

const fieldClass =
  'w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

/**
 * Name and email, editable by the customer.
 *
 * Password lives in its own form below this one: Payload requires the current
 * password to change it, and mixing "rename yourself" with "prove who you are"
 * in one submit makes both worse.
 */
export function ProfileForm({
  customerId,
  initialFirstName,
  initialLastName,
  initialEmail,
}: {
  customerId: number
  initialFirstName: string
  initialLastName: string
  initialEmail: string
}) {
  const router = useRouter()
  const { dict } = useI18n()
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setSaved(false)
    try {
      const response = await fetch(`/api/customers/${customerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        if (isDuplicateEmail(data)) throw new Error(dict.account.emailTaken)
        const [first] = fieldErrors(data)
        throw new Error(first?.message ?? dict.account.profileFailed)
      }
      setSaved(true)
      // The header greets the customer by name, and it is server-rendered.
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.account.profileFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="firstName" className="text-sm text-stone-600 dark:text-antique">
            {dict.account.firstName}
          </label>
          <input
            id="firstName"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className={`mt-1 ${fieldClass}`}
          />
        </div>
        <div>
          <label htmlFor="lastName" className="text-sm text-stone-600 dark:text-antique">
            {dict.account.lastName}
          </label>
          <input
            id="lastName"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className={`mt-1 ${fieldClass}`}
          />
        </div>
      </div>
      <div>
        <label htmlFor="profileEmail" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.email}
        </label>
        <input
          id="profileEmail"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {saved && <p className="text-sm text-green-700 dark:text-green-400">{dict.account.saved}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-sm bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.account.saving : dict.account.saveChanges}
      </button>
    </form>
  )
}
