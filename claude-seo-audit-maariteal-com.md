I have enough live data now (technical checks I ran directly, plus completed sitemap, GEO, and SXO subagent reports). Compiling the final audit.

## SEO Audit — maariteal.com

**Overall SEO Health Score: 62/100** — Solid technical foundation (schema, SSR, security headers, clean sitemap) undermined by thin content depth, a non-optimized OG image, and near-zero indexed authority for the owner's own name.

| Category | Score | Notes |
|---|---|---|
| Technical | 80/100 | Clean crawl signals, HSTS, SSR, but slowish TTFB and no `www` handling |
| Content Quality | 35/100 | Very thin per-project copy (~20–90 words), no bio/process depth |
| On-Page | 65/100 | Good titles/canonicals; OG image is a square app icon, not a proper social card |
| Schema | 80/100 | Person/WebSite/ProfilePage + per-post CreativeWork+Breadcrumb — strong |
| Performance | n/a (not measured live) | TTFB ~1.6s on cold request; recommend PageSpeed Insights run |
| AI Search (GEO) | 54/100 | Crawlers allowed, SSR content, but no llms.txt, passages too short to cite |
| Images | 75/100 | 100% alt coverage, lazy-loading used, but no WebP/AVIF `<source>` |

### 🔴 Critical / High Issues
1. **Zero brand-name search visibility.** Searching "Maryam Talebi Nia" / "Maryam Talebinia" surfaces unrelated people, not this site. For a personal portfolio, ranking for your own name is the baseline success condition — currently failing (confirmed by SXO subagent).
2. **Content is too thin to rank or be cited.** Homepage project blurbs run ~15–25 words; post bodies ~90 words. Neither Google nor AI answer engines (ChatGPT, Perplexity, AI Overviews) have enough substantive text to extract or trust. No bio/about content, no process narrative, no case-study framing around named brand work (Prada, Tom Ford) — a missed trust signal.
3. **OG image is a 512×512 app icon**, not a proper 1200×630 social card. Shares to X/LinkedIn/Facebook/iMessage will render a squished or padded image instead of a designed preview — directly hurts click-through on shared links.

### 🟡 Quick Wins
- **Create `/llms.txt`** — trivial with the existing Next.js static-file setup; list key pages + a summary paragraph.
- **Add a dedicated 1200×630 `og:image`** per page (homepage + posts already have per-post OG images, which is good — just fix the homepage default).
- **Add question-style H2s on post pages** ("What is this project?", "How was it made?") — cheap structural change that materially helps AI-engine extraction.
- **Surface visible publish dates and tool/technique specifics in on-page text**, not just JSON-LD — currently dates only live in structured data, invisible to readers and to passage-level AI citation.
- **Drop `priority`/`changefreq` from `app/sitemap.ts`** — Google ignores both; pure dead weight, safe cleanup only if editing code later.
- **Fix homepage `lastmod`** in `app/sitemap.ts` — currently stamped with `new Date()` on every request rather than a real content-change date, which can erode Google's trust in the signal over time.
- **Add a YouTube presence** and link it via `sameAs` — per the GEO audit, YouTube mentions are the strongest single brand-authority correlator for AI citation and are currently absent.
- **Decide on `www.maariteal.com`** — it doesn't resolve at all (connection failure, not a redirect). Low risk since the canonical apex works and no known links use `www`, but worth adding a redirect for safety if you ever promote the `www` form anywhere.

### Page-Level Notes
- **Homepage (`/`)**: Title, meta description, canonical, full OG/Twitter cards, and rich Person/WebSite/ProfilePage JSON-LD all present and well-formed. Only 1 H1, 0 H2s — acceptable for a landing/gallery page but content lives entirely in image captions, not prose.
- **Post pages (`/posts/N`)**: Correct per-post canonical, OG (`type=article`), Twitter card, and CreativeWork/Breadcrumb schema. Content depth is the weak point — ~90 words per post is well below what either classic SEO or AI-citation extraction rewards.
- **Sitemap** (`sitemap.xml`): Valid, all 15 URLs return 200, correctly excludes `/admin` and `/api`. Two posts (14, 16) aren't linked from the homepage grid — discoverable only via sitemap/direct URL, not a defect but worth confirming intentional.
- **robots.txt**: Explicitly allows GPTBot, ClaudeBot, PerplexityBot, Applebot, YouBot, and `*` — good AI-crawler posture, declares sitemap correctly.
- **Security headers**: HSTS (with `preload`), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and a real `Content-Security-Policy` are all present — better than most portfolio sites.
- **Images**: 32 `<img>` tags on homepage, 100% have `alt` text, lazy-loading applied to below-fold images. No modern-format `<source>` (WebP/AVIF) fallback observed in markup, though Next.js Image optimization may handle this at the CDN layer.

### Prioritized Next Actions
1. Fix the default OG image (proper 1200×630 asset) — highest ROI, near-zero effort.
2. Add a real About/bio section and expand per-project copy to 130–170 words with a direct-answer opening sentence — addresses both the ranking-for-your-name problem and AI-citability.
3. Add `/llms.txt` and question-style subheadings on post pages.
4. Add a YouTube channel/presence and link it in schema `sameAs`.
5. Fix `app/sitemap.ts` homepage `lastmod` logic and drop unused `priority`/`changefreq` fields.
6. Run PageSpeed Insights / CrUX on the homepage and a post page to get real Core Web Vitals field data — I could only measure a single cold TTFB (~1.6s) via curl, not a full CWV picture.

**Not done in this audit**: live Lighthouse/CWV measurement and a rendered social-preview screenshot check — the built-in performance/content subagents lost Bash access mid-session, so those checks weren't completed with the dedicated tooling. Happy to follow up with `/seo google` (PageSpeed/CrUX) or a Playwright screenshot pass if you want those filled in.
