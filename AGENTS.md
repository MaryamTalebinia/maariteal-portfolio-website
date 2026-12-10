# Static portfolio

The deployable website lives in `public/`. Use HTML, CSS and browser JavaScript only. No framework, server, package installation or build is required.

Keep existing public slugs stable. Pages use directory indexes (`slug/index.html`) and relative asset/navigation URLs so they work on both a custom domain and a GitHub Pages project subpath. Keep canonical URLs and the sitemap aligned with production.

Shared navigation lives in `templates/header.html` and `templates/footer.html`. Edit those templates rather than individual page headers and footers, then run `python3 scripts/sync_layout.py` to update the committed static HTML. New pages can use `<!-- shared:header -->` and `<!-- shared:footer -->` placeholders before syncing. The standalone 404 is excluded.

GitHub Actions regenerates `public/sitemap.xml` from indexable HTML pages on main and commits changes before deploying. To regenerate locally, run `python3 scripts/generate_sitemap.py`. Do not hand-edit the generated sitemap.
