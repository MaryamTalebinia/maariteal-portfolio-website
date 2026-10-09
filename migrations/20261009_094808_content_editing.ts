import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE INDEX "cms_projects_title_idx" ON "cms_projects" USING btree ("title");
  CREATE INDEX "cms_projects_display_order_idx" ON "cms_projects" USING btree ("display_order");
  CREATE INDEX "pages_title_idx" ON "pages" USING btree ("title");
  CREATE UNIQUE INDEX "parent_slug_idx" ON "pages" USING btree ("parent_id","slug");
  -- PostgreSQL treats NULL parents as distinct in a compound unique index.
  -- This additional constraint also protects top-level pages against concurrent writes.
  CREATE UNIQUE INDEX "pages_root_slug_unique_idx" ON "pages" ("slug") WHERE "parent_id" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "cms_projects_title_idx";
  DROP INDEX "cms_projects_display_order_idx";
  DROP INDEX "pages_title_idx";
  DROP INDEX "parent_slug_idx";
  DROP INDEX "pages_root_slug_unique_idx";`)
}
