import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Makes the footer's developer credit point somewhere editable.
 *
 * The wording — "Built By Ahmed Mesalamy" — stays in the component: it is a
 * credit, not copy, and nothing about it should be typo-able from a form. Only
 * the destination moves into Site Settings.
 *
 * The column carries the LinkedIn address as its default, which Postgres
 * backfills onto the row already in this table, so the link works from the
 * moment this runs rather than waiting for somebody to open the settings page
 * and press save. Nullable, because clearing the field is a real choice: the
 * footer then prints the same line as plain text.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "credit_url" varchar DEFAULT 'https://www.linkedin.com/in/ahmed-mesalamy/';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "credit_url";`)
}
