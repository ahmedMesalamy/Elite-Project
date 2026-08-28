'use client'

import { useId, useState } from 'react'

import { getDictionary, type Locale } from '@/i18n'
import {
  CONTACT_MAX,
  type ContactDetails,
  type ContactErrors,
  EMPTY_CONTACT_DETAILS,
  validateContactDetails,
} from '@/lib/contact-form'

const fieldClass =
  'w-full rounded-control border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-line dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

const invalidClass = 'border-red-500 dark:border-red-500'

/**
 * The contact page's form.
 *
 * Validation runs here and again on the server, from the same function in
 * `contact-form.ts` — this pass only saves a round trip and marks the field
 * before anything is sent. The server's answer is the one that decides.
 *
 * Errors appear on submit rather than on every keystroke: marking a field red
 * while somebody is still typing their email address tells them they are wrong
 * before they have finished being right. Once a field has been marked, its
 * error clears as soon as they touch it again.
 *
 * On success the form is replaced by an acknowledgement rather than cleared.
 * A blank form after a submit is ambiguous — it looks equally like "sent" and
 * like "that didn't go through, start again" — and this one is a message to a
 * shop, which nobody wants to send twice.
 */
export function ContactForm({ lang }: { lang: Locale }) {
  const dict = getDictionary(lang)
  const copy = dict.contact

  const [details, setDetails] = useState<ContactDetails>(EMPTY_CONTACT_DETAILS)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const [failure, setFailure] = useState<string | null>(null)

  const ids = useId()
  const idFor = (field: keyof ContactDetails) => `${ids}-${field}`

  const set = (field: keyof ContactDetails) => (value: string) => {
    setDetails((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (status === 'sending') return

    const found = validateContactDetails(details, dict)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setStatus('sending')
    setFailure(null)
    try {
      const response = await fetch('/contact-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: lang, details }),
      })
      const body = (await response.json().catch(() => null)) as {
        ok?: boolean
        errors?: ContactErrors
        message?: string
      } | null

      if (response.ok && body?.ok) {
        setStatus('sent')
        return
      }
      // A 400 carries the server's own per-field verdict, which is the one
      // that counts; anything else is a message about the request as a whole.
      if (body?.errors) setErrors(body.errors)
      setFailure(body?.message ?? copy.errors.failed)
      setStatus('failed')
    } catch {
      // A dropped connection, an offline device. Nothing was saved, so asking
      // them to try again is honest advice rather than a risk of a duplicate.
      setFailure(copy.errors.network)
      setStatus('failed')
    }
  }

  if (status === 'sent') {
    return (
      <div
        // Announced rather than merely shown: submitting replaced the form, and
        // a screen-reader user who cannot see that needs to be told it worked.
        role="status"
        className="rounded-card border border-stone-200 p-6 text-center sm:p-10 dark:border-line"
      >
        <p className="font-serif text-xl text-stone-900 sm:text-2xl dark:text-stone-50">
          {copy.sentHeading}
        </p>
        <p className="mx-auto mt-2 max-w-prose text-sm text-stone-500 dark:text-smoke">
          {copy.sentBody}
        </p>
        <button
          type="button"
          onClick={() => {
            setDetails(EMPTY_CONTACT_DETAILS)
            setErrors({})
            setStatus('idle')
          }}
          className="mt-6 text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
        >
          {copy.sendAnother}
        </button>
      </div>
    )
  }

  const field = (
    name: keyof ContactDetails,
    label: string,
    options: { type?: string; optional?: boolean; textarea?: boolean } = {},
  ) => {
    const id = idFor(name)
    const error = errors[name]
    const shared = {
      id,
      name,
      value: details[name],
      maxLength: CONTACT_MAX[name as keyof typeof CONTACT_MAX],
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${id}-error` : undefined,
      onChange: (event: { target: { value: string } }) => set(name)(event.target.value),
      className: `mt-1 ${fieldClass} ${error ? invalidClass : ''}`,
    }

    return (
      <div>
        <label htmlFor={id} className="text-sm text-stone-600 dark:text-smoke">
          {label}
          {options.optional && (
            <span className="ms-2 text-xs text-stone-400 dark:text-stone-500">{copy.optional}</span>
          )}
        </label>
        {options.textarea ? (
          <textarea {...shared} rows={6} />
        ) : (
          <input {...shared} type={options.type ?? 'text'} />
        )}
        {error && (
          <p id={`${id}-error`} className="mt-1 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field('name', copy.fields.name)}
        {field('email', copy.fields.email, { type: 'email' })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Optional on purpose. Insisting on a phone number to send an email is
            how a contact form stops being used. */}
        {field('phone', copy.fields.phone, { type: 'tel', optional: true })}
        {field('subject', copy.fields.subject)}
      </div>
      {field('message', copy.fields.message, { textarea: true })}

      {/*
        The honeypot: a real field, kept out of everybody's way.

        Off-screen rather than `display:none`, because some bots skip hidden
        inputs and the ones worth catching fill in everything they can reach.
        `aria-hidden` and `tabIndex={-1}` keep it away from screen readers and
        the tab order; `autoComplete="off"` stops a browser helpfully filling it
        in and locking a real shopper out of their own form.
      */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={idFor('website')}>Website</label>
        <input
          id={idFor('website')}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={details.website}
          onChange={(event) => set('website')(event.target.value)}
        />
      </div>

      {failure && (
        <p
          role="alert"
          className="rounded-control border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
        >
          {failure}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="rounded-control btn-primary px-6 py-3 text-sm font-medium tracking-wide uppercase disabled:opacity-60"
      >
        {status === 'sending' ? copy.sending : copy.send}
      </button>
    </form>
  )
}
