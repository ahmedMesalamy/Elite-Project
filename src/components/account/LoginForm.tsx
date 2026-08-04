'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

const fieldClass =
  'w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

export function LoginForm() {
  const router = useRouter()
  const { dict, href } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Payload's built-in login endpoint sets the auth cookie for us.
      const response = await fetch('/api/customers/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!response.ok) throw new Error(dict.account.invalidCredentials)
      router.push(href('/account'))
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.account.loginFailed)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.email}
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          // Email addresses are always Latin — keep the field LTR even in Arabic
          // so the caret and the text start on the same side the user expects.
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="password" className="text-sm text-stone-600 dark:text-antique">
            {dict.account.password}
          </label>
          <Link
            href={href('/account/forgot-password')}
            className="text-xs text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
          >
            {dict.account.forgotPassword}
          </Link>
        </div>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
        {loading ? dict.account.signingIn : dict.account.signInTitle}
      </button>

      <p className="text-center text-sm text-stone-500 dark:text-antique">
        {dict.account.newHere}{' '}
        <Link
          href={href('/account/register')}
          className="underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
        >
          {dict.account.createOne}
        </Link>
      </p>
    </form>
  )
}
