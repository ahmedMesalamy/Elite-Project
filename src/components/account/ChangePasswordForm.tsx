'use client'

import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

const fieldClass =
  'w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

/**
 * Changing the password while signed in.
 *
 * Posts to /account-password rather than Payload's update endpoint, which
 * accepts a new password from any valid session and ignores the current one.
 * That route verifies the current password first; a `beforeChange` hook on the
 * Customers collection refuses every other path.
 */
export function ChangePasswordForm() {
  const { dict, locale } = useI18n()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (next !== confirm) {
      setError(dict.account.passwordsDoNotMatch)
      return
    }
    setLoading(true)
    setError(null)
    setDone(false)
    try {
      // Not Payload's own update endpoint: that one changes a password for
      // anyone with a session and ignores the current one. See the route.
      const response = await fetch('/account-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, password: next, locale }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data?.error ?? dict.account.passwordChangeFailed)
      }
      setDone(true)
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.account.passwordChangeFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 max-w-sm space-y-4">
      <div>
        <label htmlFor="currentPassword" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.currentPassword}
        </label>
        <input
          id="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
      </div>
      <div>
        <label htmlFor="nextPassword" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.newPassword}
        </label>
        <input
          id="nextPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
        <p className="mt-1 text-xs text-stone-400 dark:text-antique">
          {dict.account.passwordHint}
        </p>
      </div>
      <div>
        <label htmlFor="confirmNewPassword" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.confirmPassword}
        </label>
        <input
          id="confirmNewPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {done && (
        <p className="text-sm text-green-700 dark:text-green-400">{dict.account.passwordChanged}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-sm bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.account.updatingPassword : dict.account.updatePassword}
      </button>
    </form>
  )
}
