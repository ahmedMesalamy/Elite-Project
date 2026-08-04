import { redirect } from 'next/navigation'

import { RegisterForm } from '@/components/account/RegisterForm'
import { getDictionary, toLocale, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params) {
  const dict = getDictionary(toLocale((await params).lang))
  return { title: dict.account.registerMeta }
}

export default async function RegisterPage({ params }: Params) {
  const lang = toLocale((await params).lang)
  const dict = getDictionary(lang)

  if (await getCurrentCustomer()) redirect(withLocale(lang, '/account'))

  return (
    <div className="mx-auto max-w-sm py-8">
      <h1 className="text-center font-serif text-3xl text-stone-900 dark:text-stone-50">
        {dict.account.registerTitle}
      </h1>
      <p className="mt-2 mb-8 text-center text-sm text-stone-500 dark:text-antique">
        {dict.account.registerSubtitle}
      </p>
      <RegisterForm />
    </div>
  )
}
