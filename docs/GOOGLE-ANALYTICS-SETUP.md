# Google Analytics Setup Guide

This guide explains how to set up Google Analytics 4 (GA4) for your portfolio website.

## Setup Steps

### 1. Create a Google Analytics 4 Property

1. Go to [Google Analytics](https://analytics.google.com/)
2. Click "Admin" in the bottom left
3. Click "Create Property"
4. Fill in your property details:
   - Property name: "Portfolio Website"
   - Reporting time zone: Your timezone
   - Currency: Your currency
5. Click "Next" and complete the setup wizard

### 2. Get Your Measurement ID

1. In your GA4 property, go to Admin → Data Streams
2. Click on your web stream
3. Copy your "Measurement ID" (format: G-XXXXXXXXXX)

### 3. Add to Vercel Project

#### Option A: Via Vercel Dashboard
1. Go to your project in Vercel
2. Settings → Environment Variables
3. Add a new variable:
   - Name: `NEXT_PUBLIC_GA_MEASUREMENT_ID`
   - Value: Your G-XXXXXXXXXX measurement ID
   - Environment: Production, Preview, Development (select all)
4. Click "Save"
5. Redeploy your application

#### Option B: Via .env.local (Development)
\`\`\`bash
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
\`\`\`

### 4. Verify Installation

1. Deploy your site with the environment variable
2. Visit your live site
3. Open Google Analytics Real-time reports
4. You should see your visit tracked in real-time

## Features Tracked

The integration automatically tracks:
- Page views
- Navigation events
- User engagement
- Traffic sources
- Device information
- Geographic location

## Privacy Considerations

- Google Analytics complies with GDPR when properly configured
- Consider adding a cookie consent banner for EU visitors
- Review Google's data processing terms and privacy policy
- Update your privacy policy to mention Google Analytics usage

## Additional Configuration

For advanced tracking (events, conversions, etc.), you can extend the implementation in `app/layout.tsx`.

Example custom event:
\`\`\`javascript
gtag('event', 'button_click', {
  'event_category': 'engagement',
  'event_label': 'contact_button'
});
