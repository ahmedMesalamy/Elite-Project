import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Nine more appearance decisions, on the same terms as the seven before them:
 * the display face, the brand colour and how it fills a button, the sale
 * badge, the hero's height, the shape of a product frame, what a card does
 * under a pointer, and the announcement bar's own style and colour.
 *
 * Every column defaults to what was hard-coded, so this changes nothing on its
 * own — `brand_accent` starts at `ink`, which is the inverting near-black every
 * primary button already was, and `sale_badge_color` starts at the red the
 * badge already was.
 *
 * The announcement bar's two are the odd ones out: it had no styling fields at
 * all before, because it had no styling to choose. It now draws through the
 * same component the offer banners do, and `strip` + `ink` is the near-black
 * strip it has always been.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_announcement_style" AS ENUM('strip', 'gradient', 'card', 'ribbon', 'ticker');
  CREATE TYPE "public"."enum_site_settings_announcement_accent" AS ENUM('amber', 'emerald', 'rose', 'violet', 'ink');
  CREATE TYPE "public"."enum_site_settings_heading_font" AS ENUM('fraunces', 'playfair', 'grotesk', 'inter');
  CREATE TYPE "public"."enum_site_settings_brand_accent" AS ENUM('ink', 'emerald', 'indigo', 'violet', 'rose', 'amber');
  CREATE TYPE "public"."enum_site_settings_button_style" AS ENUM('solid', 'outline', 'soft');
  CREATE TYPE "public"."enum_site_settings_sale_badge_color" AS ENUM('red', 'accent', 'ink');
  CREATE TYPE "public"."enum_site_settings_hero_size" AS ENUM('compact', 'standard', 'tall');
  CREATE TYPE "public"."enum_site_settings_product_image_shape" AS ENUM('portrait', 'square', 'classic', 'tall');
  CREATE TYPE "public"."enum_site_settings_product_card_hover" AS ENUM('zoom', 'lift', 'fade', 'none');
  ALTER TABLE "site_settings" ADD COLUMN "announcement_style" "enum_site_settings_announcement_style" DEFAULT 'strip';
  ALTER TABLE "site_settings" ADD COLUMN "announcement_accent" "enum_site_settings_announcement_accent" DEFAULT 'ink';
  ALTER TABLE "site_settings" ADD COLUMN "heading_font" "enum_site_settings_heading_font" DEFAULT 'fraunces';
  ALTER TABLE "site_settings" ADD COLUMN "brand_accent" "enum_site_settings_brand_accent" DEFAULT 'ink';
  ALTER TABLE "site_settings" ADD COLUMN "button_style" "enum_site_settings_button_style" DEFAULT 'solid';
  ALTER TABLE "site_settings" ADD COLUMN "sale_badge_color" "enum_site_settings_sale_badge_color" DEFAULT 'red';
  ALTER TABLE "site_settings" ADD COLUMN "hero_size" "enum_site_settings_hero_size" DEFAULT 'standard';
  ALTER TABLE "site_settings" ADD COLUMN "product_image_shape" "enum_site_settings_product_image_shape" DEFAULT 'portrait';
  ALTER TABLE "site_settings" ADD COLUMN "product_card_hover" "enum_site_settings_product_card_hover" DEFAULT 'zoom';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "announcement_style";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_accent";
  ALTER TABLE "site_settings" DROP COLUMN "heading_font";
  ALTER TABLE "site_settings" DROP COLUMN "brand_accent";
  ALTER TABLE "site_settings" DROP COLUMN "button_style";
  ALTER TABLE "site_settings" DROP COLUMN "sale_badge_color";
  ALTER TABLE "site_settings" DROP COLUMN "hero_size";
  ALTER TABLE "site_settings" DROP COLUMN "product_image_shape";
  ALTER TABLE "site_settings" DROP COLUMN "product_card_hover";
  DROP TYPE "public"."enum_site_settings_announcement_style";
  DROP TYPE "public"."enum_site_settings_announcement_accent";
  DROP TYPE "public"."enum_site_settings_heading_font";
  DROP TYPE "public"."enum_site_settings_brand_accent";
  DROP TYPE "public"."enum_site_settings_button_style";
  DROP TYPE "public"."enum_site_settings_sale_badge_color";
  DROP TYPE "public"."enum_site_settings_hero_size";
  DROP TYPE "public"."enum_site_settings_product_image_shape";
  DROP TYPE "public"."enum_site_settings_product_card_hover";`)
}
