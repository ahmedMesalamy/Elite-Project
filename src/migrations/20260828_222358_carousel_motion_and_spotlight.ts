import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * The `spotlight` collection style, and how a moving carousel moves.
 *
 * ## The hand-written line
 *
 * `ALTER TYPE ... ADD VALUE 'spotlight'` is not generator output — it was
 * missing, and had to be written and its absence patched out of the snapshot
 * alongside it. `payload migrate:create` added the new *column* below and said
 * nothing at all about the new *option* on the existing `home_style` enum,
 * leaving a migration that applies cleanly and then rejects the first
 * collection anybody sets to Spotlight:
 *
 *   invalid input value for enum enum_collections_home_style: "spotlight"
 *
 * Worth knowing about before adding an option to any existing select field:
 * the generated migration will look complete and will not be.
 *
 * `ADD VALUE` is allowed inside a transaction from Postgres 12 onward as long
 * as nothing *uses* the new value in that same transaction, which nothing here
 * does — no row is written, only the type widened.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_collections_home_style" ADD VALUE IF NOT EXISTS 'spotlight' BEFORE 'grid';
  CREATE TYPE "public"."enum_collections_home_carousel_motion" AS ENUM('step', 'glide');
  ALTER TABLE "collections" ADD COLUMN "home_carousel_motion" "enum_collections_home_carousel_motion" DEFAULT 'step';`)
}

/**
 * `spotlight` is deliberately left in the enum.
 *
 * Postgres cannot remove a value from an enum type — the only way is to build a
 * replacement type, rewrite every column using it and swap them over, which is
 * a table rewrite and a lock to undo one unused label. A widened enum harms
 * nothing: the rolled-back code narrows anything it does not recognise back to
 * `card` (see `toCollectionStyle`), so a collection left on Spotlight renders as
 * a photo card rather than breaking, and re-applying this migration finds the
 * value already there and moves on.
 */
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "collections" DROP COLUMN "home_carousel_motion";
  DROP TYPE IF EXISTS "public"."enum_collections_home_carousel_motion";`)
}
