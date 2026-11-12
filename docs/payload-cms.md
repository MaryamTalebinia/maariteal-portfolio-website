# Payload CMS setup

For the production migration sequence, validation gates, and rollback steps,
see the [CMS migration plan](cms-migration-plan.md).

Payload runs in the Next.js application at `/cms`, with its REST API at
`/api/cms`. Projects use editable slugs at `/<slug>`. Blog posts use `/blog/<slug>` and require no images. The `/posts/*` routes have been removed and return 404. Pages can select
a parent page and appear at `/parent/child`, with breadcrumbs. Unpublished
pages, projects, and blog posts are hidden from public routes and API requests. Hiding a
parent also hides its descendants on the website and sitemap.

## Configure a database and uploads

Use a **separate Neon/Postgres database** for `CMS_DATABASE_URL`. The existing
`DATABASE_URL` remains the read-only source for the import and powers the old
CMS until cutover. Payload does not automatically push schema changes: use the
checked-in migrations in each environment.

Copy `.env.example` to `.env.local` and supply:

- `CMS_DATABASE_URL`: Payload database connection string.
- `PAYLOAD_SECRET`: a random secret (`openssl rand -base64 32`).
- `BLOB_READ_WRITE_TOKEN`: Vercel Blob read/write token. Uploads go directly
  from the browser to Blob, avoiding Vercel's server upload size limit.
- `CMS_ENABLED=0`: keep the original website content source during preparation.
- Existing database and authentication variables until the cutover.

On Vercel, the media library requires Blob storage. For local testing, set
`CMS_LOCAL_UPLOADS=1` to store uploads in the ignored `.local-cms/media` directory.
This option is disabled when running on Vercel. Imported images use their original
URLs, so the original Blob store must remain available.

To make legacy project images available in the **Images** library after the
project import, run the resumable media backfill against the target CMS database
and Blob store. It copies each distinct image once, creates media records, and
links project covers and gallery rows without changing project timestamps:

```sh
node --env-file=.env.local --env-file=.env.cms.production.local --import tsx scripts/backfill-cms-media.ts
node --env-file=.env.local --env-file=.env.cms.production.local --import tsx scripts/backfill-cms-media.ts --write
```

Create a database backup before `--write`. The backfill fills only empty media
relationships, so images already selected by an editor stay in place.

## Initialize and import

```sh
pnpm install --frozen-lockfile
pnpm cms:migrate
```

Set `CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD` locally (at least 12 characters),
then create the first account **before making the CMS publicly accessible**:

```sh
pnpm cms:create-user
```

Remove these two account bootstrap variables afterward. Existing custom CMS
passwords and sessions are not imported. Subsequent accounts are managed in
Payload by an authenticated administrator.

Password reset emails require a production email adapter; one is not configured
in this integration. Account creation and password changes inside the editor
work without an email provider.

Preview the content import, then run it:

```sh
pnpm cms:import
pnpm cms:import -- --write
```

The importer reads the legacy tables without initializing or changing them.
It imports unpublished projects too, preserves IDs and original timestamps, generates project slugs,
copies gallery order and descriptions, and skips IDs already imported on a
repeat run. It does not overwrite changes made in Payload. Pause editing in
the old CMS while doing the final import; edits made there after importing an
ID will not be copied by re-running the script.

Open `/cms` and verify project counts, ordering, images, video links, and SEO
fields. Set `CMS_ENABLED=1` in local configuration and check the home page,
existing project URLs, nested pages, unpublished content, and sitemap.

## Deploy on Vercel

Add `CMS_DATABASE_URL`, `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`,
`CMS_ENABLED=1`, and `NEXT_PUBLIC_SITE_URL` to the intended Vercel environment.
Use a separate CMS database for previews rather than production's database.
Apply migrations to the target database before deploying the new app. The project-slug migration backfills URLs for already imported projects without changing their timestamps. Do not
run migrations or imports automatically in every preview build.

After cutover, `/admin` redirects to `/cms`, old sessions no longer authorize
the legacy content/upload APIs, and the public site reads Payload exclusively.
Legacy AI content/SEO generation tools are not part of the Payload editor; SEO
fields remain editable manually. Keep the old database for rollback. Setting
`CMS_ENABLED=0` returns the homepage data and admin to the original source,
but does not restore the removed `/posts/*` routes. A complete rollback uses
the previous working deployment. Edits made only in Payload will not appear
in the old database.

## Content editing

- **Projects:** slugs are generated from titles for new/imported projects and stay stable when titles change. You can edit the slug; previous slug paths are not automatically redirected. Slugs cannot conflict with root CMS pages or reserved routes. Edit title, description, body, SEO, publication, YouTube link,
  display order, and gallery order. Uploaded cover/gallery images take
  precedence over imported URL fields.
- **Blog posts:** create a title and rich-text body in **Content → Blog posts**. Images are not required. New posts are drafts until **Visible on the website** is enabled. Published posts appear at `/blog` and `/blog/<slug>`; their URLs are generated from titles and stay stable after title edits.
- **Pages:** leave the URL blank to generate it from the title, select an optional project or parent page, and
  compose rich text. Duplicate sibling slugs and circular ancestry are rejected.
  Reserved top-level routes cannot be used for pages. Changing a parent's slug
  updates descendant breadcrumbs; old page paths are not automatically redirected.
  A project's **Pages** tab lists its pages and lets you add more. Project pages
  use `/project-slug/page-slug`; their subpages inherit that project. Public
  project views link to published pages. Unpublishing a project hides all its
  pages from public routes and the sitemap. Move or delete its pages before
  deleting the project.
- **Images:** upload to Blob and provide an image description.

The public site fetches current CMS content per request; no redeploy is needed
for content edits. Existing project presentation and reviewed SEO behavior are
preserved, and page and blog entries are included in the sitemap. CMS pages are reachable
by their URLs and breadcrumbs; the header links to the blog.

### Editor and API workflow

The dashboard offers shortcuts for new projects, blog posts, pages, and images. Projects
use **Content**, **Media**, and **SEO** tabs; blog posts use **Article** and **SEO**; pages use **Content** and **SEO**.
Publishing, URL segments, homepage order, and parent selection stay in the
sidebar. Website links are generated from the title; expand **Customize link**
only when you want to edit the URL segment. Homepage placement, custom image
descriptions, and advanced search settings are collapsed by default.
New documents start unpublished. A saved published document has a
website preview link. Title edits preserve existing URL segments.

Start with the project, blog post, or page title and body. A short summary is optional.
Media uses an uploaded image by default; expand **Use an image link instead**
to supply a URL. Existing URL values remain visible when opening imported
content. Uploaded images reuse their media-library descriptions unless you
provide a custom description. Search title and description are optional;
the preview follows the content title and summary until you override them.

These tabs are presentational: REST and MCP field names remain flat. A minimal
project needs `title` and `content`; a minimal blog post or page also needs only `title` and
`content`. Slugs are generated when omitted or blank. For authenticated REST
project, blog post, and page writes, `content` accepts either Lexical JSON or plain text. Plain text
becomes paragraphs separated by blank lines; single line breaks are retained.
Omit `content` in a partial update to preserve the existing editor formatting.

Projects, blog posts, and pages share the same WYSIWYG editor with bold, italic, links,
lists, and H2–H4 headings. H1 is reserved for the title: it is excluded from
the toolbar and any H1 in saved content is converted to H2. The
`project_rich_text` migration converts existing project bodies to Lexical
paragraphs without changing their text or timestamps. Its down migration
returns plain text; formatting added afterward requires a database backup
to restore.

```json
{
  "title": "Illustration services",
  "content": "An introduction.\n\nWhat I can help with.",
  "parent": 12,
  "published": false
}
```

POST this example to `/api/cms/pages` with a CMS session, or use the official
`createPages` MCP tool with page write permission and `slug: ""` to generate
the URL. Replace `12` with an
existing parent ID, or omit it for a top-level page. PATCH `/api/cms/pages/<id>`
or call `updatePages` with only the fields to change; `parent: null` moves a
page to the root when it has no project. A page's publication also depends on its ancestors.

To create a project page, send `project: <project ID>` instead of `parent`.
To nest another page beneath it, send only `parent: <page ID>`; it inherits the
project. Both relationships cannot be set together. When moving a page, clear
its previous relationship explicitly, for example
`{ "parent": null, "project": 7 }`. To move it to the website root, clear both.
Breadcrumb links use the current project slug and title, including after renames.

The `content_editing` migration adds title/homepage-order indexes and unique
page URL constraints. Duplicate slugs are allowed under different parents,
but not among siblings or among top-level pages, including concurrent writes.
It stops if existing duplicates need reconciliation; it does not rename or
delete content automatically. The root uniqueness constraint is an explicit
partial SQL index and must be retained in future schema migrations.
The `project_pages` migration scopes this root index to pages with neither
parent nor project, adds unique project/slug pairs, and enforces one location
per page. Retain its SQL check and restrictive project foreign key in future
migrations. Its down migration refuses to run while any project pages remain.
The `blog_posts` migration creates the article table and MCP API-key permissions.
Apply it to the production CMS database before deploying the blog routes. Its
down migration refuses to run while any blog posts remain.

## OAuth MCP for managing content

The official `@payloadcms/plugin-mcp` supplies the MCP transport, tool schemas,
and content operations at `/api/cms/mcp`. Its version matches Payload's.
The tools are `findCmsProjects`, `createCmsProjects`, `updateCmsProjects`, and
`deleteCmsProjects` for portfolio projects; `findBlogPosts`, `createBlogPosts`, `updateBlogPosts`, and `deleteBlogPosts` for articles; `findPages`, `createPages`, and
`updatePages` for pages; and `findCmsMedia` for read-only media. Find tools accept
an ID to read one document. Inspect `tools/list` for required fields and pass
content fields directly in create/update calls. Blog and page tools use separate
permissions. The `uploadMedia` tool serves projects and pages. CMS users and settings are not exposed.

The CMS dashboard includes a step-by-step connection guide at
`/cms#mcp-connection-guide`, with URLs generated from the configured site origin.
The same guide is also available on the MCP connections page at
`/cms/collections/mcp-connections#mcp-connection-guide`.
It explains OAuth approval, permissions, renewal, revocation, and API-key setup.
Expand **OAuth URLs for manual client setup** for discovery and OAuth endpoints.

For local development, the URLs are:

| Purpose | Method | URL |
| --- | --- | --- |
| Admin guide | GET | `http://localhost:3107/cms#mcp-connection-guide` |
| CMS login | GET | `http://localhost:3107/cms/login` |
| MCP server / OAuth resource | POST | `http://localhost:3107/api/cms/mcp` |
| Manage OAuth connections | GET | `http://localhost:3107/cms/collections/mcp-connections` |
| Manage API keys | GET | `http://localhost:3107/cms/collections/payload-mcp-api-keys` |
| Protected resource discovery | GET | `http://localhost:3107/.well-known/oauth-protected-resource/api/cms/mcp` |
| OAuth server discovery | GET | `http://localhost:3107/.well-known/oauth-authorization-server/api/cms/mcp/oauth` |
| Authorization and consent | GET | `http://localhost:3107/api/cms/mcp/oauth/authorize` |
| Token exchange / refresh | POST | `http://localhost:3107/api/cms/mcp/oauth/token` |
| Client registration | POST | `http://localhost:3107/api/cms/mcp/oauth/register` |
| Token revocation | POST | `http://localhost:3107/api/cms/mcp/oauth/revoke` |

The local OAuth issuer is `http://localhost:3107/api/cms/mcp/oauth`. Authorization
needs client-generated query parameters; the bare authorization URL cannot be
used as a login shortcut. The callback URL is supplied by the MCP client and must
match its registration exactly. Use a public HTTPS origin for hosted clients;
localhost is reachable by clients on the same computer. Production URLs use
the same paths with your configured HTTPS origin.

Apply `pnpm cms:migrate`, then configure:

```dotenv
CMS_ENABLED=1
MCP_ENABLED=1
MCP_OAUTH_ORIGIN=https://your-site.example
```

Use the site's canonical HTTPS origin, without a path. It defaults to
`NEXT_PUBLIC_SITE_URL`. HTTP loopback origins work only in development. Keep
`PAYLOAD_SECRET` at least 32 characters. Changing the origin or secret invalidates
existing OAuth tokens. Deploy the application after setting these variables.

Add `https://your-site.example/api/cms/mcp` as a remote HTTP MCP server in your
client and select OAuth authentication. Clients discover the authorization server
automatically; dynamic client registration supports public clients (`none`) and
confidential clients (`client_secret_post`). No external OAuth provider is needed.
If a client requires manual setup, register it at
`POST /api/cms/mcp/oauth/register` with `client_name`, `redirect_uris`, and
`token_endpoint_auth_method`. Use the returned client ID and optional secret.
Exact registered callback URLs are required; HTTPS and HTTP loopback callbacks
are accepted. URL-based client metadata registration is not implemented.

The browser opens the CMS login and then a consent screen. Approve any subset of
the requested `posts:read`, `posts:write`, `posts:delete`, `blog:read`, `blog:write`, `blog:delete`, `pages:read`, and
`pages:write` permissions. Read access includes drafts; project and page read access includes reusable media. Write
access includes publishing. New projects, blog posts, and pages default to
unpublished. Deletion uses the official plugin's ID or JSON `where` filter.
Obtain confirmation before deleting; filters can delete multiple entries.
Payload collection access rules and validation still apply. Project, blog, and page content accepts
plain text, with blank lines converted into rich-text paragraphs. Omit content
when changing other page fields to preserve its existing formatting. Page deletion
is not exposed through MCP.

The `uploadMedia` MCP tool accepts a JPEG, PNG, WebP, GIF, or AVIF image as a
ChatGPT file attachment up to 10 MiB, or standard base64 (including an image
data URL) up to 3 MiB, with an image description. It validates the image bytes,
stores the image in the CMS media library, and returns the media ID and URL.
Use that ID as a project's `cover` or an `images[].image` value. Uploading does
not attach the image to a project automatically. OAuth clients need `posts:write`
or `pages:write`; API keys need project or page Create permission. Generic MCP
clients must send the base64 bytes. ChatGPT can supply an attached file through
the tool's file parameter; the tool uploads it when called.

OAuth permissions are integrated through the official plugin's `overrideAuth`
hook. Its native API keys also work: open **MCP → API Keys**, create your own key
and select allowed collection operations. Send
`Authorization: Bearer <key>` to the same MCP URL. Delete the key or turn off its
operation permissions to revoke access. API keys and OAuth connections are
managed independently. MCP API-key identities cannot mutate ordinary CMS REST
collections directly; the plugin executes allowed operations as the key's owner.

Each connection appears under **MCP → MCP connections** in `/cms`. Check
**Revoked** and save, or delete the connection, to immediately reject its access
and refresh tokens. You can only see and manage your own connections. Connections
expire after 30 days; reconnect to approve a new one. Access tokens expire after
one hour, and refresh tokens rotate on every use. Reusing a consumed refresh
token revokes the entire connection, so clients must serialize refresh requests.

OAuth uses authorization codes with mandatory S256 PKCE and requires the
`resource` parameter (`https://your-site.example/api/cms/mcp`) on both authorization
and token requests. Discovery is served at the root and at the path-specific
`/.well-known/oauth-protected-resource/api/cms/mcp` and
`/.well-known/oauth-authorization-server/api/cms/mcp/oauth` URLs. Tokens are bound
to this MCP resource and act as the approving CMS user. Tokens are not CMS browser
sessions and cannot authorize the ordinary CMS REST API.

Opaque codes and refresh tokens are stored hashed in a private Postgres table;
the admin panel stores connection metadata only. SQL consumption is atomic across
instances, and the transport is stateless for serverless hosting. Registration is
limited to 100 clients per hour across the deployment; expired credentials are
pruned on subsequent registration. Add host-level rate limiting if needed for a
high-traffic public deployment. This endpoint rejects cross-origin browser MCP
requests; clients should connect from their server or desktop transport.

References: [Payload MCP plugin](https://payloadcms.com/docs/plugins/mcp) and
[MCP authorization specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

## Schema development

```sh
pnpm cms:types
pnpm cms:importmap
pnpm payload migrate:create
pnpm cms:migrate
pnpm typecheck
pnpm test
pnpm build
```

Commit generated types, import maps, migration files, and the lockfile along
with schema changes. Payload packages must use the same version.

Official references: [installation](https://payloadcms.com/docs/getting-started/installation),
[Postgres](https://payloadcms.com/docs/database/postgres),
[Vercel Blob](https://payloadcms.com/docs/upload/storage-adapters), and
[nested pages](https://payloadcms.com/docs/plugins/nested-docs).
