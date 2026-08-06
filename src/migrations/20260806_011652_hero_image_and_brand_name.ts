import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Makes the home page's hero image, and where it sits, editable — and lets a
 * symbol-only logo be paired with the brand name.
 *
 * `hero_image_id` is not localized, unlike the logo beside it: a photograph
 * carries no words, so one upload serves both languages rather than inviting
 * an empty Arabic slot. It drops to NULL when the media row is deleted, so
 * removing an image from the library degrades the home page to its text-only
 * hero instead of leaving the global pointing at nothing.
 *
 * `hero_image_position` defaults to 'beside', which is the layout that was
 * hard-coded before this existed — so a settings row nobody has opened yet
 * renders exactly as it did.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_hero_image_position" AS ENUM('beside', 'above', 'below', 'background');
  ALTER TABLE "site_settings" ADD COLUMN "show_brand_name_with_logo" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "hero_image_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "hero_image_position" "enum_site_settings_hero_image_position" DEFAULT 'beside';
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "site_settings_hero_image_idx" ON "site_settings" USING btree ("hero_image_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_hero_image_id_media_id_fk";
  
  DROP INDEX "site_settings_hero_image_idx";
  ALTER TABLE "site_settings" DROP COLUMN "show_brand_name_with_logo";
  ALTER TABLE "site_settings" DROP COLUMN "hero_image_id";
  ALTER TABLE "site_settings" DROP COLUMN "hero_image_position";
  DROP TYPE "public"."enum_site_settings_hero_image_position";`)
}
