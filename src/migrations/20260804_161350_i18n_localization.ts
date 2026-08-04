import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds English/Arabic localization to products, categories and media.
 *
 * Payload stores localized fields in a side table with one row per document per
 * locale, so `products.title` becomes `products_locales.title` keyed by
 * (_parent_id, _locale). This migration is written by hand rather than taken
 * from `payload migrate:create`, because that command emits a full from-scratch
 * schema when no prior migration is recorded — running it against this database
 * would drop every existing table.
 *
 * The order below matters: each locales table is created and BACKFILLED from
 * the current column before that column is dropped, so no content is lost.
 * Existing rows become the `en` value; `ar` starts empty and, thanks to
 * `fallback: true` in the Payload config, renders the English text until
 * someone translates it in the admin panel.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."_locales" AS ENUM('en', 'ar');

    -- ---------- products ----------
    CREATE TABLE "products_locales" (
      "title" varchar NOT NULL,
      "description" varchar,
      "id" serial PRIMARY KEY NOT NULL,
      "_locale" "_locales" NOT NULL,
      "_parent_id" integer NOT NULL
    );
    ALTER TABLE "products_locales"
      ADD CONSTRAINT "products_locales_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id")
      ON DELETE cascade ON UPDATE no action;

    INSERT INTO "products_locales" ("title", "description", "_locale", "_parent_id")
      SELECT "title", "description", 'en', "id" FROM "products";

    ALTER TABLE "products" DROP COLUMN "title";
    ALTER TABLE "products" DROP COLUMN "description";

    CREATE UNIQUE INDEX "products_locales_locale_parent_id_unique"
      ON "products_locales" USING btree ("_locale", "_parent_id");

    -- ---------- categories ----------
    CREATE TABLE "categories_locales" (
      "title" varchar NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "_locale" "_locales" NOT NULL,
      "_parent_id" integer NOT NULL
    );
    ALTER TABLE "categories_locales"
      ADD CONSTRAINT "categories_locales_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."categories"("id")
      ON DELETE cascade ON UPDATE no action;

    INSERT INTO "categories_locales" ("title", "_locale", "_parent_id")
      SELECT "title", 'en', "id" FROM "categories";

    ALTER TABLE "categories" DROP COLUMN "title";

    CREATE UNIQUE INDEX "categories_locales_locale_parent_id_unique"
      ON "categories_locales" USING btree ("_locale", "_parent_id");

    -- ---------- media ----------
    CREATE TABLE "media_locales" (
      "alt" varchar NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "_locale" "_locales" NOT NULL,
      "_parent_id" integer NOT NULL
    );
    ALTER TABLE "media_locales"
      ADD CONSTRAINT "media_locales_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id")
      ON DELETE cascade ON UPDATE no action;

    INSERT INTO "media_locales" ("alt", "_locale", "_parent_id")
      SELECT "alt", 'en', "id" FROM "media";

    ALTER TABLE "media" DROP COLUMN "alt";

    CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique"
      ON "media_locales" USING btree ("_locale", "_parent_id");
  `)
}

/**
 * Reverses the migration, folding the English values back into the base tables.
 *
 * Any Arabic translations are dropped — the un-localized schema has nowhere to
 * put a second language. That is inherent to reverting, not an oversight.
 */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    -- ---------- products ----------
    ALTER TABLE "products" ADD COLUMN "title" varchar;
    ALTER TABLE "products" ADD COLUMN "description" varchar;
    UPDATE "products" p SET "title" = l."title", "description" = l."description"
      FROM "products_locales" l
      WHERE l."_parent_id" = p."id" AND l."_locale" = 'en';
    -- Guard the NOT NULL below: a document created only in Arabic has no 'en'
    -- row to restore from, so fall back to its slug rather than failing.
    UPDATE "products" SET "title" = "slug" WHERE "title" IS NULL;
    ALTER TABLE "products" ALTER COLUMN "title" SET NOT NULL;
    DROP TABLE "products_locales" CASCADE;

    -- ---------- categories ----------
    ALTER TABLE "categories" ADD COLUMN "title" varchar;
    UPDATE "categories" c SET "title" = l."title"
      FROM "categories_locales" l
      WHERE l."_parent_id" = c."id" AND l."_locale" = 'en';
    UPDATE "categories" SET "title" = "slug" WHERE "title" IS NULL;
    ALTER TABLE "categories" ALTER COLUMN "title" SET NOT NULL;
    DROP TABLE "categories_locales" CASCADE;

    -- ---------- media ----------
    ALTER TABLE "media" ADD COLUMN "alt" varchar;
    UPDATE "media" m SET "alt" = l."alt"
      FROM "media_locales" l
      WHERE l."_parent_id" = m."id" AND l."_locale" = 'en';
    UPDATE "media" SET "alt" = coalesce("filename", '') WHERE "alt" IS NULL;
    ALTER TABLE "media" ALTER COLUMN "alt" SET NOT NULL;
    DROP TABLE "media_locales" CASCADE;

    DROP TYPE "public"."_locales";
  `)
}
