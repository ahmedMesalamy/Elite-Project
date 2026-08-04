import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/account/LoginForm'
import { getDictionary, toLocale, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params) {
  const dict = getDictionary(toLocale((await params).lang))
  return { title: dict.account.signInMeta }
}

export default async function LoginPage({ params }: Params) {
  const lang = toLocale((await params).lang)
  const dict = getDictionary(lang)

  // Already signed in? Skip the form.
  if (await getCurrentCustomer()) redirect(withLocale(lang, '/account'))

  return (
    <div className="mx-auto max-w-sm py-8">
      <h1 className="text-center font-serif text-3xl text-stone-900 dark:text-stone-50">
        {dict.account.signInTitle}
      </h1>
      <p className="mt-2 mb-8 text-center text-sm text-stone-500 dark:text-antique">
        {dict.account.signInSubtitle}
      </p>
      <LoginForm />
    </div>
  )
}
