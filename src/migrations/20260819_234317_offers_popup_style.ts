import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds `popup` to the banner-style choice on both offers.
 *
 * The sixth style is the corner toast — the one presentation that leaves the
 * page flow — so it needed a real enum value rather than being smuggled in as
 * a placement. Nothing selects it yet; every saved row keeps the style it had.
 *
 * `ALTER TYPE ... ADD VALUE` inside a transaction needs Postgres 12 or newer,
 * which every supported release has been since 2019. It is legal here only
 * because nothing in the same transaction goes on to *use* the new value —
 * writing a row set to 'popup' below would fail even on 16.
 *
 * The down leg is the expensive shape rather than a mirror, because Postgres
 * has no `DROP VALUE`: the type is rebuilt without 'popup' and the columns are
 * cast back through it. That cast fails if either offer is actually set to the
 * popup at the time, which is the correct outcome — reverting would otherwise
 * silently blank a shop's chosen style.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_site_settings_free_item_style" ADD VALUE 'popup';
  ALTER TYPE "public"."enum_site_settings_free_delivery_style" ADD VALUE 'popup';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "free_item_style" SET DATA TYPE text;
  ALTER TABLE "site_settings" ALTER COLUMN "free_item_style" SET DEFAULT 'gradient'::text;
  DROP TYPE "public"."enum_site_settings_free_item_style";
  CREATE TYPE "public"."enum_site_settings_free_item_style" AS ENUM('strip', 'gradient', 'card', 'ribbon', 'ticker');
  ALTER TABLE "site_settings" ALTER COLUMN "free_item_style" SET DEFAULT 'gradient'::"public"."enum_site_settings_free_item_style";
  ALTER TABLE "site_settings" ALTER COLUMN "free_item_style" SET DATA TYPE "public"."enum_site_settings_free_item_style" USING "free_item_style"::"public"."enum_site_settings_free_item_style";
  ALTER TABLE "site_settings" ALTER COLUMN "free_delivery_style" SET DATA TYPE text;
  ALTER TABLE "site_settings" ALTER COLUMN "free_delivery_style" SET DEFAULT 'strip'::text;
  DROP TYPE "public"."enum_site_settings_free_delivery_style";
  CREATE TYPE "public"."enum_site_settings_free_delivery_style" AS ENUM('strip', 'gradient', 'card', 'ribbon', 'ticker');
  ALTER TABLE "site_settings" ALTER COLUMN "free_delivery_style" SET DEFAULT 'strip'::"public"."enum_site_settings_free_delivery_style";
  ALTER TABLE "site_settings" ALTER COLUMN "free_delivery_style" SET DATA TYPE "public"."enum_site_settings_free_delivery_style" USING "free_delivery_style"::"public"."enum_site_settings_free_delivery_style";`)
}
