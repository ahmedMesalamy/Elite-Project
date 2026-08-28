import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Two features, one migration: how a collection shows itself on the home page,
 * and the contact page.
 *
 * The four `collections` columns are the display style and its settings. Every
 * one is defaulted, and Postgres backfills a default onto existing rows, so
 * every collection that already exists comes out of this as `card` with the
 * numbers it would have had — which is exactly the home page the shop had
 * before, drawn by the new code path.
 *
 * `contact_messages` is the store behind the contact form. It is written by
 * `/contact-message` before the email is attempted, so a message survives an
 * SMTP outage; see the collection for the rest of that reasoning.
 *
 * `site_settings.contact_enabled` defaults to true and is backfilled onto the
 * one existing row, so the contact page is live the moment this runs. That is
 * deliberate — the page is the point of the migration — and it is switched off
 * from Site Settings → Contact rather than by editing anything here.
 *
 * Purely additive: no column is dropped, none is made NOT NULL, and no data is
 * rewritten. Nothing here needs a seed step — a shop with no contact details
 * filled in gets a working form that emails wherever its orders already go.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_collections_home_style" AS ENUM('card', 'banner', 'grid', 'carousel');
  CREATE TYPE "public"."enum_contact_messages_locale" AS ENUM('en', 'ar');
  CREATE TABLE "contact_messages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"subject" varchar NOT NULL,
  	"message" varchar NOT NULL,
  	"handled" boolean DEFAULT false,
  	"notes" varchar,
  	"locale" "enum_contact_messages_locale" DEFAULT 'en',
  	"emailed" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "collections" ADD COLUMN "home_style" "enum_collections_home_style" DEFAULT 'card';
  ALTER TABLE "collections" ADD COLUMN "home_product_limit" numeric DEFAULT 8;
  ALTER TABLE "collections" ADD COLUMN "home_autoplay" boolean DEFAULT true;
  ALTER TABLE "collections" ADD COLUMN "home_autoplay_seconds" numeric DEFAULT 5;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contact_messages_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "contact_enabled" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "contact_email" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "contact_phone" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "contact_whats_app" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "contact_heading" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "contact_intro" varchar;
  CREATE INDEX "contact_messages_email_idx" ON "contact_messages" USING btree ("email");
  CREATE INDEX "contact_messages_updated_at_idx" ON "contact_messages" USING btree ("updated_at");
  CREATE INDEX "contact_messages_created_at_idx" ON "contact_messages" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_messages_fk" FOREIGN KEY ("contact_messages_id") REFERENCES "public"."contact_messages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_contact_messages_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_messages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_messages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "contact_messages" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_contact_messages_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_contact_messages_id_idx";
  ALTER TABLE "collections" DROP COLUMN "home_style";
  ALTER TABLE "collections" DROP COLUMN "home_product_limit";
  ALTER TABLE "collections" DROP COLUMN "home_autoplay";
  ALTER TABLE "collections" DROP COLUMN "home_autoplay_seconds";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contact_messages_id";
  ALTER TABLE "site_settings" DROP COLUMN "contact_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "contact_email";
  ALTER TABLE "site_settings" DROP COLUMN "contact_phone";
  ALTER TABLE "site_settings" DROP COLUMN "contact_whats_app";
  ALTER TABLE "site_settings_locales" DROP COLUMN "contact_heading";
  ALTER TABLE "site_settings_locales" DROP COLUMN "contact_intro";
  DROP TYPE "public"."enum_collections_home_style";
  DROP TYPE "public"."enum_contact_messages_locale";`)
}
