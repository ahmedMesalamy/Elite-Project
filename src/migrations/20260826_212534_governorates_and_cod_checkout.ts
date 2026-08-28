import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Delivery by governorate, and a checkout that takes an order without payment.
 *
 * Three things at once, because they only make sense together:
 *
 *   - `governorates`, one row per destination with the delivery charge on it.
 *     Seeded at the bottom of `up`, not left to `npm run seed` — the checkout
 *     cannot quote a price with the table empty, so a deployment that ran the
 *     migration and nothing else would have no working checkout at all.
 *   - The columns an order needs when nobody has paid for it: who to call, on
 *     what number, where to deliver, and what they asked for in the notes.
 *   - Two more order statuses for working an order through by phone, and a
 *     `stock_adjusted` flag so cancelling one puts its items back exactly once.
 *
 * `shipping_address_name` and `shipping_address_phone` are *renamed* into the
 * new top-level `customer_name` and `phone` rather than dropped and recreated.
 * They hold the same two facts, and any order Stripe already collected them
 * for would otherwise arrive in the new schema with nobody's name on it.
 *
 * The seed at the bottom is raw SQL with the 27 rows written out in full, and
 * that verbosity is load-bearing. It was written through the Local API first,
 * which reads far better — and broke the moment a later migration added the
 * `collections` collection: the Local API builds every query from *today's*
 * config, so `payload.find` here started joining a `collections_id` column that
 * this migration runs before anything creates. A migration is a historical
 * record and has to be frozen at the schema it shipped against; raw SQL is what
 * freezes it. The same list lives in `src/lib/governorates.ts` for the seed
 * script, and the two are allowed to drift — this one describes August 2026.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_payment_method" AS ENUM('cod', 'stripe');
  CREATE TYPE "public"."enum_site_settings_order_notification_locale" AS ENUM('en', 'ar');
  ALTER TYPE "public"."enum_orders_status" ADD VALUE 'confirmed' BEFORE 'paid';
  ALTER TYPE "public"."enum_orders_status" ADD VALUE 'shipped' BEFORE 'paid';
  CREATE TABLE "governorates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"delivery_fee" numeric DEFAULT 0 NOT NULL,
  	"sort_order" numeric DEFAULT 100,
  	"enabled" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "governorates_locales" (
  	"name" varchar NOT NULL,
  	"estimate" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "site_settings_order_notification_emails" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"address" varchar NOT NULL
  );
  
  ALTER TABLE "orders" ADD COLUMN "payment_method" "enum_orders_payment_method" DEFAULT 'cod';
  ALTER TABLE "orders" RENAME COLUMN "shipping_address_name" TO "customer_name";
  ALTER TABLE "orders" RENAME COLUMN "shipping_address_phone" TO "phone";
  ALTER TABLE "orders" ADD COLUMN "shipping_address_governorate_id" integer;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_landmark" varchar;
  ALTER TABLE "orders" ADD COLUMN "notes" varchar;
  ALTER TABLE "orders" ADD COLUMN "stock_adjusted" boolean DEFAULT false;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "governorates_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "order_notification_locale" "enum_site_settings_order_notification_locale" DEFAULT 'en';
  ALTER TABLE "governorates_locales" ADD CONSTRAINT "governorates_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."governorates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_order_notification_emails" ADD CONSTRAINT "site_settings_order_notification_emails_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "governorates_code_idx" ON "governorates" USING btree ("code");
  CREATE INDEX "governorates_updated_at_idx" ON "governorates" USING btree ("updated_at");
  CREATE INDEX "governorates_created_at_idx" ON "governorates" USING btree ("created_at");
  CREATE UNIQUE INDEX "governorates_locales_locale_parent_id_unique" ON "governorates_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_order_notification_emails_order_idx" ON "site_settings_order_notification_emails" USING btree ("_order");
  CREATE INDEX "site_settings_order_notification_emails_parent_id_idx" ON "site_settings_order_notification_emails" USING btree ("_parent_id");
  ALTER TABLE "orders" ADD CONSTRAINT "orders_shipping_address_governorate_id_governorates_id_fk" FOREIGN KEY ("shipping_address_governorate_id") REFERENCES "public"."governorates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_governorates_fk" FOREIGN KEY ("governorates_id") REFERENCES "public"."governorates"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "orders_shipping_address_shipping_address_governorate_idx" ON "orders" USING btree ("shipping_address_governorate_id");
  CREATE INDEX "payload_locked_documents_rels_governorates_id_idx" ON "payload_locked_documents_rels" USING btree ("governorates_id");`)

  await seedGovernorates(db)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "governorates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "governorates_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_order_notification_emails" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "governorates" CASCADE;
  DROP TABLE "governorates_locales" CASCADE;
  DROP TABLE "site_settings_order_notification_emails" CASCADE;
  ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_shipping_address_governorate_id_governorates_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_governorates_fk";
  
  ALTER TABLE "orders" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'pending'::text;
  DROP TYPE "public"."enum_orders_status";
  CREATE TYPE "public"."enum_orders_status" AS ENUM('pending', 'paid', 'fulfilled', 'cancelled');
  ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'pending'::"public"."enum_orders_status";
  ALTER TABLE "orders" ALTER COLUMN "status" SET DATA TYPE "public"."enum_orders_status" USING "status"::"public"."enum_orders_status";
  DROP INDEX "orders_shipping_address_shipping_address_governorate_idx";
  DROP INDEX "payload_locked_documents_rels_governorates_id_idx";
  ALTER TABLE "orders" RENAME COLUMN "customer_name" TO "shipping_address_name";
  ALTER TABLE "orders" RENAME COLUMN "phone" TO "shipping_address_phone";
  ALTER TABLE "orders" DROP COLUMN "payment_method";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_governorate_id";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_landmark";
  ALTER TABLE "orders" DROP COLUMN "notes";
  ALTER TABLE "orders" DROP COLUMN "stock_adjusted";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "governorates_id";
  ALTER TABLE "site_settings" DROP COLUMN "order_notification_locale";
  DROP TYPE "public"."enum_orders_payment_method";
  DROP TYPE "public"."enum_site_settings_order_notification_locale";`)
}

/**
 * Fills the governorate table, idempotently.
 *
 * Matched on `code` rather than name: `ON CONFLICT DO NOTHING` against the
 * unique index created above means a re-run adds nothing and, crucially,
 * *changes* nothing — by then the fees are the shop's numbers, not these
 * defaults.
 *
 * The two-table shape is Payload's, not a choice made here: `name` is a
 * localized field, so it lives in `governorates_locales` with one row per
 * locale, while everything language-neutral stays on the parent. The
 * `CROSS JOIN` at the end is what produces the English and Arabic rows for each
 * governorate the insert actually created.
 */
async function seedGovernorates(db: MigrateUpArgs['db']): Promise<void> {
  await db.execute(sql`
    WITH seed(code, name_en, name_ar, fee, sort) AS (
      VALUES
      ('cairo', 'Cairo', 'القاهرة', 5, 1),
      ('giza', 'Giza', 'الجيزة', 5, 2),
      ('qalyubia', 'Qalyubia', 'القليوبية', 5, 3),
      ('alexandria', 'Alexandria', 'الإسكندرية', 7, 10),
      ('beheira', 'Beheira', 'البحيرة', 7, 11),
      ('dakahlia', 'Dakahlia', 'الدقهلية', 7, 12),
      ('damietta', 'Damietta', 'دمياط', 7, 13),
      ('gharbia', 'Gharbia', 'الغربية', 7, 14),
      ('kafr-el-sheikh', 'Kafr El Sheikh', 'كفر الشيخ', 7, 15),
      ('monufia', 'Monufia', 'المنوفية', 7, 16),
      ('sharqia', 'Sharqia', 'الشرقية', 7, 17),
      ('ismailia', 'Ismailia', 'الإسماعيلية', 9, 20),
      ('port-said', 'Port Said', 'بورسعيد', 9, 21),
      ('suez', 'Suez', 'السويس', 9, 22),
      ('fayoum', 'Fayoum', 'الفيوم', 9, 30),
      ('beni-suef', 'Beni Suef', 'بني سويف', 9, 31),
      ('minya', 'Minya', 'المنيا', 9, 32),
      ('assiut', 'Assiut', 'أسيوط', 9, 33),
      ('sohag', 'Sohag', 'سوهاج', 9, 34),
      ('qena', 'Qena', 'قنا', 9, 35),
      ('luxor', 'Luxor', 'الأقصر', 9, 36),
      ('aswan', 'Aswan', 'أسوان', 13, 37),
      ('red-sea', 'Red Sea', 'البحر الأحمر', 13, 40),
      ('new-valley', 'New Valley', 'الوادي الجديد', 13, 41),
      ('matrouh', 'Matrouh', 'مطروح', 13, 42),
      ('north-sinai', 'North Sinai', 'شمال سيناء', 13, 43),
      ('south-sinai', 'South Sinai', 'جنوب سيناء', 13, 44)
    ),
    inserted AS (
      INSERT INTO "governorates" ("code", "delivery_fee", "sort_order", "enabled")
      SELECT code, fee::numeric, sort::numeric, true FROM seed
      ON CONFLICT ("code") DO NOTHING
      RETURNING "id", "code"
    )
    INSERT INTO "governorates_locales" ("_locale", "_parent_id", "name")
    SELECT
      locale._locale,
      inserted."id",
      CASE WHEN locale._locale = 'en' THEN seed.name_en ELSE seed.name_ar END
    FROM inserted
    JOIN seed ON seed.code = inserted."code"
    CROSS JOIN (VALUES ('en'::"_locales"), ('ar'::"_locales")) AS locale(_locale);
  `)
}
