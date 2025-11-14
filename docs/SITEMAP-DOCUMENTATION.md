# Sitemap Generator Documentation

## Overview

The sitemap generator automatically creates a comprehensive XML sitemap for search engine optimization. It dynamically updates whenever content changes, ensuring search engines always have the latest site structure.

## Location

The sitemap is automatically served at: `https://yourdomain.com/sitemap.xml`

## Features

### 1. Dynamic Generation
- **Automatic Updates**: Sitemap regenerates on every build/deployment
- **Database Integration**: Fetches all published posts from the database
- **Real-time Data**: Always reflects current content without manual updates

### 2. Post Entries
Each post in the sitemap includes:
- **URL**: Direct link to the post (`/posts/{id}`)
- **Last Modified**: Uses `updated_at` timestamp from database
- **Change Frequency**: Set to "weekly" for blog posts
- **Priority**: Set to 0.8 for content pages
- **Language Alternates**: Includes SEO language metadata if configured

### 3. Static Pages
- **Homepage**: Priority 1.0, updated daily
- **Admin Routes**: Excluded (blocked in robots.txt)

## How It Works

### Build Process
1. Next.js calls `app/sitemap.ts` during build
2. Function queries database for all published posts
3. Generates XML sitemap following protocol standards
4. Serves at `/sitemap.xml` route automatically

### Post Updates
When you:
- Create a new post → Next deployment regenerates sitemap
- Update a post → `updated_at` timestamp reflects in sitemap
- Delete a post → Removed from next build's sitemap
- Change publish status → Only published posts appear

## Configuration

### Site URL
Set in environment variable:
\`\`\`
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
\`\`\`

Falls back to `https://maariteal.com` if not set.

### Robots.txt Integration
The `robots.txt` file automatically references the sitemap:
\`\`\`
Sitemap: https://yourdomain.com/sitemap.xml
\`\`\`

## Sitemap Protocol Compliance

Follows [sitemaps.org protocol](https://www.sitemaps.org/protocol.html):
- ✅ Valid XML format
- ✅ URL entries with metadata
- ✅ Last modified timestamps
- ✅ Change frequency hints
- ✅ Priority values (0.0-1.0)
- ✅ Language alternates (hreflang)

## Search Engine Submission

### Google Search Console
1. Go to [Google Search Console](https://search.google.com/search-console)
2. Add your property
3. Navigate to Sitemaps
4. Submit: `https://yourdomain.com/sitemap.xml`

### Bing Webmaster Tools
1. Go to [Bing Webmaster Tools](https://www.bing.com/webmasters)
2. Add your site
3. Navigate to Sitemaps
4. Submit: `https://yourdomain.com/sitemap.xml`

### Manual Discovery
Search engines automatically discover sitemaps via:
- `robots.txt` reference (already configured)
- Direct submission (recommended)

## Monitoring

### Verify Sitemap
Visit: `https://yourdomain.com/sitemap.xml`

You should see XML output with all your posts listed.

### Check Build Logs
During deployment, Next.js logs show:
\`\`\`
○ /sitemap.xml (dynamic sitemap)
\`\`\`

### Testing Changes
1. Add/update a post in admin
2. Deploy to production
3. Check sitemap.xml for changes
4. Verify timestamps updated

## Troubleshooting

### Sitemap Not Updating
- **Issue**: Old posts still showing
- **Solution**: Redeploy the site (sitemap generates at build time)

### Posts Missing
- **Issue**: Post not in sitemap
- **Solution**: Ensure post is published (`published = true`)

### Wrong URLs
- **Issue**: Incorrect domain in URLs
- **Solution**: Set `NEXT_PUBLIC_SITE_URL` environment variable

### 404 on sitemap.xml
- **Issue**: Sitemap route not working
- **Solution**: Ensure `app/sitemap.ts` exists and builds successfully

## Best Practices

1. **Automatic Deployment**: Use Vercel or similar for automatic builds on content changes
2. **Manual Submission**: Submit sitemap to search engines after first deployment
3. **Monitor Coverage**: Check Search Console for indexing status
4. **Regular Updates**: Content changes trigger automatic sitemap updates via CD/CI

## Advanced Configuration

### Custom Static Pages
To add more static pages, edit `app/sitemap.ts`:

\`\`\`typescript
return [
  {
    url: `${baseUrl}/about`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.7,
  },
  // ... other entries
]
\`\`\`

### Exclude Posts
To exclude specific posts, filter before mapping:

\`\`\`typescript
const postEntries = posts
  .filter(post => !post.exclude_from_sitemap)
  .map(post => ({ ... }))
\`\`\`

### Multiple Languages
Already supported via `seo_language` field:

\`\`\`typescript
alternates: {
  languages: {
    'en': `${baseUrl}/posts/${post.id}`,
    'es': `${baseUrl}/es/posts/${post.id}`,
  }
}
\`\`\`

## Performance

- **Build Time**: ~100-500ms for 100 posts
- **File Size**: ~1-5KB per 100 posts
- **Caching**: Static file cached by CDN
- **Updates**: Only on deployment (not per-request)

## SEO Impact

Proper sitemap implementation helps:
- ✅ Faster discovery of new content
- ✅ Better indexing of deep pages
- ✅ Clear content hierarchy
- ✅ Multilingual site structure
- ✅ Update frequency signals

## Related Files

- `app/sitemap.ts` - Sitemap generator
- `app/robots.txt` - References sitemap
- `lib/posts.ts` - Data source
- `app/layout.tsx` - Metadata configuration
