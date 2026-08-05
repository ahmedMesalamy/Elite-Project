import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the editable copyright line to Site Settings → Footer.
 *
 * Localized, so like every other translated field on the global it lives in
 * `site_settings_locales` (one row per language) rather than on the parent
 * table. Nullable on purpose: an empty value means the storefront falls back
 * to the wording in `src/i18n/dictionaries`, which is exactly what the footer
 * showed before this field existed.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" ADD COLUMN "footer_copyright" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" DROP COLUMN "footer_copyright";`)
}
