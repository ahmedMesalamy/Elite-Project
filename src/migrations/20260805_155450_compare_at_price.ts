import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Gives a product a price to be discounted *from*.
 *
 * `price` is what the shopper pays and is the only figure the checkout reads;
 * this column is the number struck through beside it, so a sale reads as a sale
 * rather than as a price that was always this low.
 *
 * Nullable with no default on purpose: most products are not on sale, and a
 * default of zero — or of the current price — would render as a strike-through
 * claiming a discount that does not exist. Absent means "not discounted", which
 * is the honest state for every row already in the table.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "compare_at_price" numeric;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP COLUMN "compare_at_price";`)
}
