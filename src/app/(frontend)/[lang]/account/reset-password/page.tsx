import { Suspense } from 'react'

import { ResetPasswordForm } from '@/components/account/ResetPasswordForm'
import { getDictionary, toLocale } from '@/i18n'

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params) {
  const dict = getDictionary(toLocale((await params).lang))
  return { title: dict.account.resetMeta }
}

export default async function ResetPasswordPage({ params }: Params) {
  const dict = getDictionary(toLocale((await params).lang))

  return (
    <div className="mx-auto max-w-sm py-8">
      <h1 className="text-center font-serif text-3xl text-stone-900 dark:text-stone-50">
        {dict.account.resetTitle}
      </h1>
      <p className="mt-2 mb-8 text-center text-sm text-stone-500 dark:text-antique">
        {dict.account.resetSubtitle}
      </p>
      {/* The form reads the `?token=` param, which forces a client render. */}
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
