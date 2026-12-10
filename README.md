# Maariteal portfolio

Plain HTML, CSS, browser JavaScript and local media in `public/`. No framework, database, CMS, package manager or build step.

## Preview and check
```sh
python3 -m http.server 8000 --directory public
python3 tests/check_site.py
```
Open http://localhost:8000/.

## Deployment
- Vercel: `vercel.json` selects Other, skips install/build, and serves `public/`. Ensure the project's Root Directory is the repository root.
- GitHub Pages: select **Settings → Pages → Source → GitHub Actions**. The included workflow validates and uploads `public/` on main and deploys it unchanged. Pull requests validate only.
- Verify the GitHub Pages preview before switching the existing custom domain. Configure `maariteal.com` in Pages settings, verify domain ownership, update DNS according to GitHub's settings, and enable HTTPS. Do not change DNS until the preview is verified; Vercel can continue serving production until cutover.

## URLs
Page directories contain index.html so all previous production slugs resolve without .html. GitHub Pages may redirect a slashless URL to the equivalent trailing-slash URL. Canonical URLs use the production custom domain with trailing slashes.

Previous application and CMS source remain recoverable in Git history (commit `9fd8f0a` includes the original static export). No production database or media storage was deleted during this conversion. Do not retire those services until the public deployment and content are verified.
