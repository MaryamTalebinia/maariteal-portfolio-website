import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { richTextToText, textToRichText } from '../lib/cms-content'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "cms_projects" ALTER COLUMN "content" TYPE jsonb USING to_jsonb("content");`)
  const { rows } = await db.execute(sql`SELECT "id", "content" FROM "cms_projects"`)
  for (const row of rows) {
    const content = JSON.stringify(textToRichText(String(row.content ?? '')))
    await db.execute(sql`UPDATE "cms_projects" SET "content" = ${content}::jsonb WHERE "id" = ${row.id}`)
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  const { rows } = await db.execute(sql`SELECT "id", "content" FROM "cms_projects"`)
  await db.execute(sql`
    ALTER TABLE "cms_projects" ALTER COLUMN "content" TYPE varchar USING "content"::text;`)
  for (const row of rows) {
    await db.execute(sql`UPDATE "cms_projects" SET "content" = ${richTextToText(row.content)} WHERE "id" = ${row.id}`)
  }
}
