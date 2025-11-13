# Image Loading Troubleshooting Guide

## Diagnostic Process

### Step 1: URL Validation
All image URLs are automatically validated using the `validateImageUrl()` function:
- Checks for empty/undefined URLs
- Validates URL format
- Logs errors to console with `[v0]` prefix

### Step 2: Load Monitoring
The `ImageDiagnostics` singleton tracks:
- Load start time for each image
- Successful loads with timing data
- Failed loads with error messages
- Overall performance metrics

### Step 3: Error Handling
Images display fallback UI when errors occur:
- Loading spinners during fetch
- Error messages with image URLs for debugging
- Graceful degradation (prevents blank spaces)

## Common Issues & Solutions

### Issue: 404 Not Found
**Cause**: Image URL is incorrect or file doesn't exist
**Solution**: 
- Check database for correct Blob storage URLs
- Verify Blob storage configuration in environment variables
- Ensure images were successfully uploaded

### Issue: CORS Errors
**Cause**: Image domain not allowed by Next.js
**Solution**: Add domain to `next.config.mjs` remotePatterns:
\`\`\`javascript
remotePatterns: [
  {
    protocol: 'https',
    hostname: '*.blob.vercel-storage.com',
  },
]
\`\`\`

### Issue: Slow Loading
**Cause**: Large unoptimized images or slow CDN
**Solution**:
- Use appropriate `quality` prop (85-90 for gallery, 95 for lightbox)
- Set proper `sizes` attribute for responsive images
- Enable `priority` for above-the-fold images
- Use `loading="lazy"` for off-screen images

### Issue: Hydration Errors
**Cause**: Client/server mismatch in image rendering
**Solution**:
- Use `"use client"` directive for interactive components
- Ensure consistent image URLs between SSR and CSR
- Add `unoptimized` prop for placeholder images

## Performance Optimization

### Image Formats
Next.js automatically serves:
1. AVIF (best compression, modern browsers)
2. WebP (good compression, wide support)
3. Original format (fallback)

### Responsive Sizing
Use `sizes` attribute to serve appropriate image sizes:
\`\`\`tsx
sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
\`\`\`

### CDN Configuration
Vercel Blob Storage provides:
- Global CDN distribution
- Automatic cache headers (1 year TTL)
- Edge optimization

## Viewing Diagnostics

To view image loading diagnostics in production:
\`\`\`javascript
// In browser console
const diagnostics = window.__IMAGE_DIAGNOSTICS__;
console.table(diagnostics.getReport());
console.log(diagnostics.getSummary());
\`\`\`

## Testing Checklist

- [ ] Test on Chrome, Firefox, Safari
- [ ] Test on mobile devices (iOS, Android)
- [ ] Test on slow 3G connection
- [ ] Verify lazy loading works
- [ ] Check console for `[v0]` error logs
- [ ] Verify lightbox navigation
- [ ] Test keyboard accessibility
- [ ] Check image quality on 2x/3x displays
