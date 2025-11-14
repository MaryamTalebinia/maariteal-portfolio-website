import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"], display: "swap", preload: true })
const _geistMono = Geist_Mono({ subsets: ["latin"], display: "swap", preload: true })

function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://maariteal.com"

  // If the URL doesn't start with http:// or https://, add https://
  if (!/^https?:\/\//i.test(envUrl)) {
    return `https://${envUrl}`
  }

  return envUrl
}

const SITE_URL = getSiteUrl()

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Maryam Talebi Nia | Generative Designer",
    template: "%s | Maryam Talebi Nia",
  },
  description:
    "Portfolio of Maryam Talebi Nia - A generative designer exploring the intersection of computational design, art, and technology. View projects showcasing innovative generative art and computational creativity.",
  keywords: [
    "generative design",
    "computational design",
    "digital art",
    "creative coding",
    "algorithmic art",
    "Maryam Talebi Nia",
    "maariteal",
    "portfolio",
    "designer",
  ],
  authors: [{ name: "Maryam Talebi Nia", url: SITE_URL }],
  creator: "Maryam Talebi Nia",
  publisher: "Maryam Talebi Nia",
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
    siteName: "Maryam Talebi Nia Portfolio",
    title: "Maryam Talebi Nia | Generative Designer",
    description:
      "Portfolio of Maryam Talebi Nia - A generative designer exploring the intersection of computational design, art, and technology",
    images: [
      {
        url: `${SITE_URL}/web-app-manifest-512x512.png`,
        width: 512,
        height: 512,
        alt: "Maryam Talebi Nia Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Maryam Talebi Nia | Generative Designer",
    description:
      "Portfolio of Maryam Talebi Nia - A generative designer exploring the intersection of computational design, art, and technology",
    creator: "@maritfuckinteal",
    images: [`${SITE_URL}/web-app-manifest-512x512.png`],
  },
  icons: {
    icon: [
      {
        url: "/web-app-manifest-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        url: "/web-app-manifest-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        url: "/favicon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  alternates: {
    canonical: SITE_URL,
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  generator: "v0.app",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}', {
                    page_path: window.location.pathname,
                  });
                `,
              }}
            />
          </>
        )}
      </head>
      <body className={`font-sans antialiased`}>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
