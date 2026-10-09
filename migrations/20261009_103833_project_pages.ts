import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN "project_id" integer;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_project_id_cms_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cms_projects"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_one_location_check" CHECK ("parent_id" IS NULL OR "project_id" IS NULL);
  DROP INDEX "pages_root_slug_unique_idx";
  CREATE UNIQUE INDEX "pages_root_slug_unique_idx" ON "pages" ("slug") WHERE "parent_id" IS NULL AND "project_id" IS NULL;
  CREATE INDEX "pages_project_idx" ON "pages" USING btree ("project_id");
  CREATE UNIQUE INDEX "project_slug_idx" ON "pages" USING btree ("project_id","slug");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const attached = await db.execute(sql`SELECT "id" FROM "pages" WHERE "project_id" IS NOT NULL LIMIT 1`)
  if (attached.rows.length) throw new Error('Move project pages before reverting this migration to avoid changing their URLs.')
  await db.execute(sql`
   ALTER TABLE "pages" DROP CONSTRAINT "pages_project_id_cms_projects_id_fk";
  
  DROP INDEX "pages_project_idx";
  DROP INDEX "project_slug_idx";
  ALTER TABLE "pages" DROP CONSTRAINT "pages_one_location_check";
  DROP INDEX "pages_root_slug_unique_idx";
  ALTER TABLE "pages" DROP COLUMN "project_id";
  CREATE UNIQUE INDEX "pages_root_slug_unique_idx" ON "pages" ("slug") WHERE "parent_id" IS NULL;`)
}
