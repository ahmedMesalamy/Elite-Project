import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Lifts seven layout decisions out of the markup and into Site Settings.
 *
 * The shop had exactly one arrangement — logo left, four products across, a
 * near-black footer, cut-outs fitted rather than cropped. All of it good, none
 * of it right for every shop: a boutique with twelve products wants room around
 * them where a catalogue with three hundred wants them dense, and a shop that
 * photographs on-model wants its images filling the frame rather than
 * letterboxed inside it.
 *
 * Every column defaults to the value that was hard-coded, so this runs without
 * changing a pixel. That is the whole design of it: the choices already existed
 * and were simply not anybody's to make.
 *
 * Nullable rather than NOT NULL, and read through a narrowing helper on the way
 * out (see src/lib/layout.ts) — a row written before these columns existed, or
 * an enum hand-edited in Postgres, resolves to the shipped default instead of
 * rendering a page with no grid.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_header_layout" AS ENUM('inline', 'centered', 'stacked');
  CREATE TYPE "public"."enum_site_settings_content_width" AS ENUM('standard', 'wide', 'narrow');
  CREATE TYPE "public"."enum_site_settings_corner_style" AS ENUM('soft', 'sharp', 'round');
  CREATE TYPE "public"."enum_site_settings_footer_style" AS ENUM('dark', 'light', 'minimal');
  CREATE TYPE "public"."enum_site_settings_product_grid" AS ENUM('comfortable', 'compact', 'spacious');
  CREATE TYPE "public"."enum_site_settings_product_card_style" AS ENUM('surface', 'plain', 'outline');
  CREATE TYPE "public"."enum_site_settings_product_image_fit" AS ENUM('contain', 'cover');
  ALTER TABLE "site_settings" ADD COLUMN "header_layout" "enum_site_settings_header_layout" DEFAULT 'inline';
  ALTER TABLE "site_settings" ADD COLUMN "content_width" "enum_site_settings_content_width" DEFAULT 'standard';
  ALTER TABLE "site_settings" ADD COLUMN "corner_style" "enum_site_settings_corner_style" DEFAULT 'soft';
  ALTER TABLE "site_settings" ADD COLUMN "footer_style" "enum_site_settings_footer_style" DEFAULT 'dark';
  ALTER TABLE "site_settings" ADD COLUMN "product_grid" "enum_site_settings_product_grid" DEFAULT 'comfortable';
  ALTER TABLE "site_settings" ADD COLUMN "product_card_style" "enum_site_settings_product_card_style" DEFAULT 'surface';
  ALTER TABLE "site_settings" ADD COLUMN "product_image_fit" "enum_site_settings_product_image_fit" DEFAULT 'contain';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "header_layout";
  ALTER TABLE "site_settings" DROP COLUMN "content_width";
  ALTER TABLE "site_settings" DROP COLUMN "corner_style";
  ALTER TABLE "site_settings" DROP COLUMN "footer_style";
  ALTER TABLE "site_settings" DROP COLUMN "product_grid";
  ALTER TABLE "site_settings" DROP COLUMN "product_card_style";
  ALTER TABLE "site_settings" DROP COLUMN "product_image_fit";
  DROP TYPE "public"."enum_site_settings_header_layout";
  DROP TYPE "public"."enum_site_settings_content_width";
  DROP TYPE "public"."enum_site_settings_corner_style";
  DROP TYPE "public"."enum_site_settings_footer_style";
  DROP TYPE "public"."enum_site_settings_product_grid";
  DROP TYPE "public"."enum_site_settings_product_card_style";
  DROP TYPE "public"."enum_site_settings_product_image_fit";`)
}
