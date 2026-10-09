import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "mcp_connections" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar NOT NULL,
    "user_id" integer NOT NULL,
    "client_id" varchar NOT NULL,
    "scope" varchar NOT NULL,
    "expires_at" timestamp(3) with time zone NOT NULL,
    "revoked" boolean DEFAULT false,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "mcp_connections_id" integer;
  ALTER TABLE "mcp_connections" ADD CONSTRAINT "mcp_connections_user_id_cms_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."cms_users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "mcp_connections_user_idx" ON "mcp_connections" USING btree ("user_id");
  CREATE INDEX "mcp_connections_updated_at_idx" ON "mcp_connections" USING btree ("updated_at");
  CREATE INDEX "mcp_connections_created_at_idx" ON "mcp_connections" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_mcp_connections_fk" FOREIGN KEY ("mcp_connections_id") REFERENCES "public"."mcp_connections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_mcp_connections_id_idx" ON "payload_locked_documents_rels" USING btree ("mcp_connections_id");`)
  await db.execute(sql`
    CREATE TABLE "mcp_oauth_credentials" (
      "key" varchar PRIMARY KEY,
      "kind" varchar NOT NULL,
      "data" jsonb NOT NULL,
      "expires_at" timestamp with time zone NOT NULL,
      "consumed_at" timestamp with time zone
    );
    CREATE INDEX "mcp_oauth_credentials_expiry_idx" ON "mcp_oauth_credentials" ("expires_at");
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "mcp_oauth_credentials";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_mcp_connections_fk";

  DROP INDEX "payload_locked_documents_rels_mcp_connections_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "mcp_connections_id";
  DROP TABLE "mcp_connections";`)
}
