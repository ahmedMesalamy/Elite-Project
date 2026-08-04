'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

export function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const { dict, href } = useI18n()

  async function handleLogout() {
    setLoading(true)
    await fetch('/api/customers/logout', { method: 'POST' })
    router.push(href())
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
    >
      {loading ? dict.account.signingOut : dict.account.signOut}
    </button>
  )
}
