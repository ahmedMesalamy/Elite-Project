'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { fieldErrors, isDuplicateEmail } from '@/lib/api-errors'

const fieldClass =
  'w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

export function RegisterForm() {
  const router = useRouter()
  const { dict, href } = useI18n()
  const [firstName, setFirstName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // 1) Create the customer (public sign-up).
      const createResponse = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, email, password }),
      })
      if (!createResponse.ok) {
        const data = await createResponse.json().catch(() => ({}))
        // Payload's top-level message is only ever "The following field is
        // invalid: email", so read the per-field errors underneath it. The
        // duplicate case gets our own translated wording; anything else falls
        // back to Payload's own text, which is at least specific.
        if (isDuplicateEmail(data)) throw new Error(dict.account.emailTaken)
        const [firstFieldError] = fieldErrors(data)
        throw new Error(firstFieldError?.message ?? dict.account.createFailed)
      }
      // 2) Log them straight in.
      const loginResponse = await fetch('/api/customers/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!loginResponse.ok) throw new Error(dict.account.createdPleaseSignIn)
      router.push(href('/account'))
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.account.registrationFailed)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
        <label htmlFor="password" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.password}
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
        <p className="mt-1 text-xs text-stone-400 dark:text-antique">{dict.account.passwordHint}</p>
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-sm bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.account.creatingAccount : dict.account.registerTitle}
      </button>

      <p className="text-center text-sm text-stone-500 dark:text-antique">
        {dict.account.haveAccount}{' '}
        <Link
          href={href('/account/login')}
          className="underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
        >
          {dict.account.signInTitle}
        </Link>
      </p>
    </form>
  )
}
