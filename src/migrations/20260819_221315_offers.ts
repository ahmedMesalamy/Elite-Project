import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Makes the shop's two offers real, and configurable.
 *
 * Free delivery over a threshold was already the storefront's promise — written
 * into the announcement bar and repeated under every add-to-bag button — but the
 * figure lived in a constant, so nobody could change it without a deploy. The
 * buy-several-get-one-free offer did not exist at all.
 *
 * Every column carries the value the site already behaved as if it had, so this
 * runs without changing what any shopper sees: `free_delivery_enabled` starts
 * true at the same 75 the copy quoted, over the same 8 flat rate, and the
 * free-item offer starts *off* — an offer that gives stock away should begin
 * when somebody decides it does, not because a column defaulted that way.
 *
 * `orders.discount` is nullable rather than defaulted to zero: an order placed
 * before this ran had no offer to discount, which is a different fact from one
 * that qualified for nothing. The receipt reads it as zero either way.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_free_item_style" AS ENUM('strip', 'gradient', 'card', 'ribbon', 'ticker');
  CREATE TYPE "public"."enum_site_settings_free_item_accent" AS ENUM('amber', 'emerald', 'rose', 'violet', 'ink');
  CREATE TYPE "public"."enum_site_settings_free_item_placement" AS ENUM('everywhere', 'bag');
  CREATE TYPE "public"."enum_site_settings_free_delivery_style" AS ENUM('strip', 'gradient', 'card', 'ribbon', 'ticker');
  CREATE TYPE "public"."enum_site_settings_free_delivery_accent" AS ENUM('amber', 'emerald', 'rose', 'violet', 'ink');
  CREATE TYPE "public"."enum_site_settings_free_delivery_placement" AS ENUM('everywhere', 'bag');
  ALTER TABLE "orders" ADD COLUMN "discount" numeric;
  ALTER TABLE "site_settings" ADD COLUMN "free_item_enabled" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "free_item_buy_quantity" numeric DEFAULT 4;
  ALTER TABLE "site_settings" ADD COLUMN "free_item_free_quantity" numeric DEFAULT 1;
  ALTER TABLE "site_settings" ADD COLUMN "free_item_style" "enum_site_settings_free_item_style" DEFAULT 'gradient';
  ALTER TABLE "site_settings" ADD COLUMN "free_item_accent" "enum_site_settings_free_item_accent" DEFAULT 'violet';
  ALTER TABLE "site_settings" ADD COLUMN "free_item_placement" "enum_site_settings_free_item_placement" DEFAULT 'everywhere';
  ALTER TABLE "site_settings" ADD COLUMN "free_delivery_enabled" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "free_delivery_threshold" numeric DEFAULT 75;
  ALTER TABLE "site_settings" ADD COLUMN "free_delivery_style" "enum_site_settings_free_delivery_style" DEFAULT 'strip';
  ALTER TABLE "site_settings" ADD COLUMN "free_delivery_accent" "enum_site_settings_free_delivery_accent" DEFAULT 'emerald';
  ALTER TABLE "site_settings" ADD COLUMN "free_delivery_placement" "enum_site_settings_free_delivery_placement" DEFAULT 'everywhere';
  ALTER TABLE "site_settings" ADD COLUMN "delivery_rate" numeric DEFAULT 8;
  ALTER TABLE "site_settings_locales" ADD COLUMN "free_item_text" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "free_delivery_text" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "discount";
  ALTER TABLE "site_settings" DROP COLUMN "free_item_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "free_item_buy_quantity";
  ALTER TABLE "site_settings" DROP COLUMN "free_item_free_quantity";
  ALTER TABLE "site_settings" DROP COLUMN "free_item_style";
  ALTER TABLE "site_settings" DROP COLUMN "free_item_accent";
  ALTER TABLE "site_settings" DROP COLUMN "free_item_placement";
  ALTER TABLE "site_settings" DROP COLUMN "free_delivery_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "free_delivery_threshold";
  ALTER TABLE "site_settings" DROP COLUMN "free_delivery_style";
  ALTER TABLE "site_settings" DROP COLUMN "free_delivery_accent";
  ALTER TABLE "site_settings" DROP COLUMN "free_delivery_placement";
  ALTER TABLE "site_settings" DROP COLUMN "delivery_rate";
  ALTER TABLE "site_settings_locales" DROP COLUMN "free_item_text";
  ALTER TABLE "site_settings_locales" DROP COLUMN "free_delivery_text";
  DROP TYPE "public"."enum_site_settings_free_item_style";
  DROP TYPE "public"."enum_site_settings_free_item_accent";
  DROP TYPE "public"."enum_site_settings_free_item_placement";
  DROP TYPE "public"."enum_site_settings_free_delivery_style";
  DROP TYPE "public"."enum_site_settings_free_delivery_accent";
  DROP TYPE "public"."enum_site_settings_free_delivery_placement";`)
}
