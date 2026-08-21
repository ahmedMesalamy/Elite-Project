'use client'

import { Button, useForm, useTranslation } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'

/**
 * A "put this section back" button, rendered inside a group of appearance
 * fields in Site Settings.
 *
 * Every one of those fields is a choice with no wrong answer and no obvious way
 * back — an editor who tries five heading fonts, three accents and a corner
 * style has no record of where they started, and "square corners, Playfair,
 * amber, spacious" is not a state anyone can undo by memory. This restores the
 * values the storefront ships with, per section, so experimenting is cheap.
 *
 * It fills the form rather than saving it. Payload's Save button then lights up
 * as it would for any other edit, which means the restore is previewable, and
 * abandonable — navigate away and nothing happened. A button that wrote
 * straight to the database would be a second, invisible way to change the site.
 *
 * Registered as a `ui` field, with the defaults for its own section passed
 * through `clientProps` — so this file knows how to restore a group of fields
 * without knowing which fields any particular group has.
 */

export type RestoreDefaultsProps = {
  /** Field name → the value the storefront ships with. */
  defaults: Record<string, boolean | number | string>
  /** What this button restores, in both admin languages. */
  label: { ar: string; en: string }
}

export function RestoreDefaults({ defaults, label }: RestoreDefaultsProps) {
  const { dispatchFields, setModified } = useForm()
  const { i18n } = useTranslation()
  const [restored, setRestored] = useState(false)
  // Clearing the confirmation on a timer, so the button does not sit there
  // claiming a restore that happened two minutes and several edits ago.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => (timer.current ? clearTimeout(timer.current) : undefined), [])

  const arabic = i18n.language === 'ar'

  const restore = () => {
    for (const [path, value] of Object.entries(defaults)) {
      dispatchFields({ type: 'UPDATE', path, value })
    }
    // Payload tracks whether the form differs from what was loaded; without
    // this the fields would change on screen and Save would stay disabled.
    setModified(true)
    setRestored(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setRestored(false), 6000)
  }

  return (
    <div style={{ alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
      <Button buttonStyle="secondary" onClick={restore} size="small" type="button">
        {arabic ? `استعادة ${label.ar}` : `Restore ${label.en}`}
      </Button>
      <span
        // `aria-live` rather than a toast: the change it announces is on this
        // screen, a few fields above, and a shopper-style notification would be
        // reporting it somewhere other than where it happened.
        aria-live="polite"
        style={{ fontSize: '0.8rem', opacity: restored ? 0.8 : 0 }}
      >
        {restored
          ? arabic
            ? 'أُعيدت القيم الافتراضية — اضغط «حفظ» لتطبيقها.'
            : 'Defaults filled in — press Save to apply.'
          : ''}
      </span>
    </div>
  )
}
