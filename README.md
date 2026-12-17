# Maariteal portfolio

Plain HTML, CSS, browser JavaScript and local media in `public/`. No framework, database, CMS, package manager or build step.

## Preview
```sh
python3 -m http.server 8000 --directory public
```
Open http://localhost:8000/.

## Shared header and footer

Edit `templates/header.html` and `templates/footer.html` to change site-wide navigation or footer content, then run:

```sh
python3 scripts/sync_layout.py
```

The script updates all page directory indexes, adjusting links for each page and preserving accessibility navigation states. New pages can use `<!-- shared:header -->` and `<!-- shared:footer -->` placeholders. Commit the updated HTML along with any template edits. The standalone error page has its own layout.

Hosting serves committed HTML directly, so no runtime rendering or application build is required on either host.

## Deployment
- Vercel: `vercel.json` selects Other, skips install/build, and serves `public/`. Ensure the project's Root Directory is the repository root.
- GitHub Pages: select **Settings → Pages → Source → GitHub Actions**. The included workflow generates the sitemap on main, commits sitemap changes when needed, uploads `public/`, and deploys it. The generated sitemap remains available to Vercel as a committed static file.
- Verify the GitHub Pages preview before switching the existing custom domain. Configure `maariteal.com` in Pages settings, verify domain ownership, update DNS according to GitHub's settings, and enable HTTPS. Do not change DNS until the preview is verified; Vercel can continue serving production until cutover.

## Sitemap

GitHub Actions regenerates `public/sitemap.xml` on every main deployment, including public page URLs and their content images. Pages marked `noindex` and the standalone 404 page are excluded. To regenerate locally, run `python3 scripts/generate_sitemap.py`.

## URLs
Page directories contain index.html so all previous production slugs resolve without .html. GitHub Pages may redirect a slashless URL to the equivalent trailing-slash URL. Canonical URLs use the production custom domain with trailing slashes.

Previous application and CMS source remain recoverable in Git history (commit `9fd8f0a` includes the original static export). No production database or media storage was deleted during this conversion. Do not retire those services until the public deployment and content are verified.

## Localized pages

English remains at the original URLs. French, German and Arabic have static
versions of the home, identities, campaigns, about and contact pages under
`/fr/`, `/de/` and `/ar/`. The language selector links to equivalent pages
where available, or the localized home for English-only case studies and
journal articles. Localized content shares the original portfolio media.

After editing English core layouts or localization copy in
`scripts/locale_data.py`, run:

```sh
python3 scripts/generate_locales.py
python3 scripts/sync_layout.py
python3 scripts/generate_sitemap.py
python3 scripts/sync_layout.py --check
```

Review translated copy and new source strings before regenerating. The
localized pages have reciprocal alternate-language links and self-canonicals.

## Direct project inquiry email (SMTP)
The static portfolio still works on both hosts. On Vercel, `api/contact.py` is a same-origin Python function. GitHub Pages cannot run it; if the custom domain is served only by Pages, the existing draft/copy flow remains until a server-backed deployment is available. Do not change DNS merely to enable the form.

Configure the following in the hosting project's **Environment Variables**, never in source code or client-side JavaScript:

- `SMTP_HOST`: outgoing SMTP hostname shown by Chabokan (default `t1.mail.chabokan.net`, verify in the mailbox settings).
- `SMTP_PORT`: `465` for implicit TLS (default) or `587` for required STARTTLS, according to mailbox settings.
- `SMTP_PASSWORD`: the mailbox password or provider-issued app-specific password; set as a sensitive secret. The SMTP account and fixed sender/recipient are `info@maariteal.com`.
- `CONTACT_ALLOWED_ORIGINS`: optional comma-separated exact HTTPS preview origin(s); production origins are hardcoded.
- `CONTACT_SMTP_ENABLED`: set to `true` only after configuring the above and rate-limit protection.

Configure hosting-level rate limiting for POST /api/contact/ (recommended 5 per 10 minutes per source IP). The endpoint also limits individual warm instances, validates bounded inputs, uses a fixed recipient and does not log personal form contents. The client never receives credentials. The existing email and copy fallback remains until the endpoint reports readiness. A successful response means SMTP accepted the message, not a guarantee of inbox delivery; confirm by sending a synthetic test inquiry and checking receipt. With permission, enable the new `project_inquiry_sent` key event in GA4 separately (this repository does not change account settings).

Local validation: `python3 -m unittest discover -s tests -v` (mock SMTP; no messages sent).
