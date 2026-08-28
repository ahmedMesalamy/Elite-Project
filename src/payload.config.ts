import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { ar as arAdmin } from '@payloadcms/translations/languages/ar'
import { en as enAdmin } from '@payloadcms/translations/languages/en'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { Products } from './collections/Products'
import { Orders } from './collections/Orders'
import { Governorates } from './collections/Governorates'
import { Collections } from './collections/Collections'
import { Customers } from './collections/Customers'
import { ContactMessages } from './collections/ContactMessages'
import { SiteSettings } from './globals/SiteSettings'
import { buildEmailAdapter, SERVER_URL } from './lib/email'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  // Absolute base for links Payload generates outside of a request — most
  // importantly the password-reset URL in transactional email.
  serverURL: SERVER_URL,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      // Top-right of every admin view. Payload supports light and dark out of
      // the box (`theme` below) but only exposes the choice on the account
      // screen; this puts it one click away, matching the storefront header.
      actions: ['/components/admin/ThemeToggle#AdminThemeToggle'],
      // Ties the panel's interface language to the locale switcher, so staff
      // have one language control rather than two. See the component for why
      // this needs a cookie plus a refresh rather than plain client state.
      providers: ['/components/admin/AdminLanguageSync#AdminLanguageSync'],
    },
    // The default, spelled out: staff pick light, dark, or follow the OS.
    // Setting this to 'light' or 'dark' would pin the panel and hide the
    // toggle above.
    theme: 'all',
  },
  // Without an email adapter Payload falls back to a console stub that logs
  // the message instead of sending it, so "forgot password" appears to work
  // but no mail ever arrives. Configure the SMTP_* env vars to enable it.
  email: buildEmailAdapter(),
  // Content localization. Fields marked `localized: true` get one value per
  // locale, and the admin panel grows a locale switcher for editing them.
  // `fallback` means an empty Arabic value falls back to the English one, so
  // the storefront never renders a blank title while translation is in progress.
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'العربية', code: 'ar', rtl: true },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  // Interface localization — a different axis to `localization` above. That one
  // translates the *content* staff type in; this one translates the admin panel
  // itself: the nav, the buttons, the validation messages. Each staff member
  // picks their language under Account → Language, and Payload flips the whole
  // panel to RTL on Arabic. Our own labels (collection names, field labels)
  // are written as `{ en, ar }` records throughout `src/collections` so they
  // follow the same switch instead of staying stuck in English.
  i18n: {
    supportedLanguages: { en: enAdmin, ar: arAdmin },
    fallbackLanguage: 'en',
  },
  collections: [
    Users,
    Media,
    Categories,
    Products,
    Collections,
    Orders,
    Customers,
    Governorates,
    ContactMessages,
  ],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
  plugins: [
    /**
     * Where uploaded files actually live.
     *
     * `upload: true` on the Media collection writes to `media/` on disk, which
     * works on a machine with a disk and nowhere else. On Vercel the filesystem
     * is ephemeral and per-invocation: an upload appears to succeed, is written
     * into a container that is discarded, and the row survives pointing at a
     * file that no longer exists. Nothing errors — the images simply go missing.
     *
     * The token is what decides. Vercel injects `BLOB_READ_WRITE_TOKEN` into
     * every environment a Blob store is linked to; the plugin treats an absent
     * token as "disabled" and hands uploads back to local disk. So this stays
     * off in development — no token in `.env`, no behaviour change, `media/`
     * keeps working — and switches on wherever the store is attached, without a
     * second config or an environment check written here.
     */
    vercelBlobStorage({
      token: process.env.BLOB_READ_WRITE_TOKEN,
      collections: { media: true },
      /**
       * Add the plugin's `prefix` column whether or not the plugin is live.
       *
       * Otherwise the schema forks: the column exists in production, where the
       * token is set, and not in development, where it isn't — so migrations
       * generated against the local database would be missing a column
       * production's tables have. Payload v4 makes this the default.
       */
      alwaysInsertFields: true,
    }),
  ],
})
