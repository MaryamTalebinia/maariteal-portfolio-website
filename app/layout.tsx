import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { GoogleAnalytics } from "@/components/google-analytics"
import { getSiteUrl } from "@/lib/site-url"
import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
  preload: true,
  variable: "--font-inter",
})

const SITE_URL = getSiteUrl()

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Maariteal | Generative Designer & Art Director",
    template: "%s | Maariteal",
  },
  description:
    "Portfolio of Maariteal, an independent generative designer and art director working across AI, fashion, branding, visual direction, and experimental image-making.",
  keywords: [
    "generative design",
    "AI art direction",
    "fashion imagery",
    "visual direction",
    "creative direction",
    "branding",
    "experimental image making",
    "Maryam Talebi Nia",
    "Maariteal",
    "portfolio",
  ],
  authors: [{ name: "Maryam Talebi Nia", url: SITE_URL }],
  creator: "Maryam Talebi Nia",
  publisher: "Maryam Talebi Nia",
  applicationName: "Maariteal Portfolio",
  category: "Portfolio",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Maariteal Portfolio",
    title: "Maariteal | Art Director, AI Designer & Brand Designer",
    description:
      "Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.",
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "Maariteal | Art Director, AI Designer & Brand Designer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Maariteal | Art Director, AI Designer & Brand Designer",
    description:
      "Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.",
    creator: "@maritfuckinteal",
    images: [`${SITE_URL}/opengraph-image`],
  },
  icons: {
    icon: [
      { url: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  alternates: { canonical: SITE_URL },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#eeeee9",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
        <Analytics />
        <SpeedInsights />
        {gaId && <GoogleAnalytics measurementId={gaId} />}
      </body>
    </html>
  )
}
