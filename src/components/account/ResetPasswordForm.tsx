'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

const fieldClass =
  'w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

export function ResetPasswordForm() {
  const router = useRouter()
  const { dict, href } = useI18n()
  const token = useSearchParams().get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Landing here without the emailed token — nothing to submit against.
  if (!token) {
    return (
      <div className="space-y-6 text-center">
        <p className="text-sm text-red-600 dark:text-red-400">{dict.account.resetTokenMissing}</p>
        <Link
          href={href('/account/forgot-password')}
          className="inline-block text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
        >
          {dict.account.requestNewLink}
        </Link>
      </div>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password !== confirm) {
      setError(dict.account.passwordsDoNotMatch)
      return
    }
    setLoading(true)
    setError(null)
    try {
      // On success Payload clears the token and returns a fresh auth cookie,
      // so the customer lands on their account already signed in.
      const response = await fetch('/api/customers/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data?.errors?.[0]?.message ?? dict.account.resetFailed)
      }
      router.push(href('/account'))
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.account.resetFailed)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="password" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.newPassword}
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
        <p className="mt-1 text-xs text-stone-400 dark:text-antique">{dict.account.passwordHint}</p>
      </div>
      <div>
        <label htmlFor="confirmPassword" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.confirmPassword}
        </label>
        <input
          id="confirmPassword"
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

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-sm bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.account.updatingPassword : dict.account.updatePassword}
      </button>

      <p className="text-center text-sm text-stone-500 dark:text-antique">
        <Link
          href={href('/account/login')}
          className="underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
        >
          {dict.account.backToSignIn}
        </Link>
      </p>
    </form>
  )
}
