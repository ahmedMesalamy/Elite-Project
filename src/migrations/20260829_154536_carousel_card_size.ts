import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * A carousel collection's card size — 'standard' (the density it always had) or
 * 'large' (fewer, wider cards).
 *
 * Both the enum and the column are brand new, so unlike the spotlight migration
 * there is no existing type to widen and nothing the generator could have
 * missed. Every existing carousel defaults to 'standard' — the size it was
 * already drawn at — so this renders no differently until an editor picks
 * 'large'.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_collections_home_carousel_size" AS ENUM('standard', 'large');
  ALTER TABLE "collections" ADD COLUMN "home_carousel_size" "enum_collections_home_carousel_size" DEFAULT 'standard';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "collections" DROP COLUMN "home_carousel_size";
  DROP TYPE IF EXISTS "public"."enum_collections_home_carousel_size";`)
}
