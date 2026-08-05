import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Somewhere to put the shop's Facebook, Instagram and TikTok addresses.
 *
 * Not localized, unlike almost everything else in Site Settings: a page has one
 * address whatever language the storefront is being read in, so a per-locale
 * column here would only invite two answers to a question with one.
 *
 * All three are nullable. A blank field means "we are not on this network", and
 * the footer drops that icon entirely rather than rendering a link to nowhere —
 * so an empty column is a real state, not a missing value waiting to be filled.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "facebook_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "instagram_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "tiktok_url" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "facebook_url";
  ALTER TABLE "site_settings" DROP COLUMN "instagram_url";
  ALTER TABLE "site_settings" DROP COLUMN "tiktok_url";`)
}
