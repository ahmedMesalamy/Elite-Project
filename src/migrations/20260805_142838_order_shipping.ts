import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Gives an order somewhere to be delivered, and splits its money in two.
 *
 * Until now an order recorded a single `total` and no address, so a paid order
 * could not actually be shipped and nobody could tell what part of the total
 * was delivery. `subtotal` and `shipping` are nullable rather than defaulted:
 * orders placed before delivery was charged genuinely have no split to record,
 * and inventing a zero would claim their delivery was free when in truth it was
 * never priced.
 *
 * `locale` remembers the language the customer checked out in, so the webhook —
 * which arrives from Stripe with no browser and no Accept-Language — can write
 * the confirmation email in the right one.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_locale" AS ENUM('en', 'ar');
  ALTER TABLE "orders" ADD COLUMN "subtotal" numeric;
  ALTER TABLE "orders" ADD COLUMN "shipping" numeric;
  ALTER TABLE "orders" ADD COLUMN "locale" "enum_orders_locale" DEFAULT 'en';
  ALTER TABLE "orders" ADD COLUMN "shipping_address_name" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_line1" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_line2" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_city" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_state" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_postal_code" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_country" varchar;
  ALTER TABLE "orders" ADD COLUMN "shipping_address_phone" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "subtotal";
  ALTER TABLE "orders" DROP COLUMN "shipping";
  ALTER TABLE "orders" DROP COLUMN "locale";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_name";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_line1";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_line2";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_city";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_state";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_postal_code";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_country";
  ALTER TABLE "orders" DROP COLUMN "shipping_address_phone";
  DROP TYPE "public"."enum_orders_locale";`)
}
