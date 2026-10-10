import { reservedProjectSlugs, slugFromTitle } from '../lib/project-url'
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "cms_projects" ADD COLUMN "slug" varchar;`)
  // Backfill previously imported projects without changing their content or timestamps.
  // The current Pages model includes columns added by later migrations, so query
  // only the columns available at this point in the migration sequence.
  const pages = await db.execute(sql`SELECT "slug" FROM "pages" WHERE "parent_id" IS NULL;`)
  const used = new Set([...reservedProjectSlugs, ...pages.rows.map(page => String(page.slug))])
  const projects = await db.execute(sql`SELECT id, title FROM "cms_projects" ORDER BY id;`)
  for (const project of projects.rows) {
    const base = slugFromTitle(String(project.title))
    let slug = base
    let suffix = 2
    while (used.has(slug)) slug = `${base}-${suffix++}`
    used.add(slug)
    await db.execute(sql`UPDATE "cms_projects" SET "slug" = ${slug} WHERE "id" = ${project.id};`)
  }
  await db.execute(sql`
    ALTER TABLE "cms_projects" ALTER COLUMN "slug" SET NOT NULL;
    CREATE UNIQUE INDEX "cms_projects_slug_idx" ON "cms_projects" USING btree ("slug");`)

}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "cms_projects_slug_idx";
  ALTER TABLE "cms_projects" DROP COLUMN "slug";`)
}
