import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Adds the column the Vercel Blob storage plugin keeps its path prefix in.
 *
 * The plugin only inserts this field when it is actually running, which would
 * mean the table having a column in production — where the blob token is set —
 * and lacking it in development, where it isn't. Migrations are generated
 * against the local database, so that fork would quietly produce migrations
 * missing a column the deployed schema has. `alwaysInsertFields: true` in
 * payload.config.ts declares the field either way, and this migration is that
 * decision reaching the database.
 *
 * Empty-string default rather than nullable: the plugin treats the prefix as a
 * path segment it concatenates, and every row that predates blob storage has no
 * prefix at all. Postgres backfills the existing uploads on the way through.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "prefix" varchar DEFAULT '';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" DROP COLUMN "prefix";`)
}
