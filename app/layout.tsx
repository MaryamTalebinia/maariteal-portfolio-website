import type React from "react"
import type { Metadata, Viewport } from "next"
import { Cormorant, DM_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { GoogleAnalytics } from "@/components/google-analytics"
import { getSiteUrl } from "@/lib/site-url"
import "./globals.css"

const _cormorant = Cormorant({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700"],
  display: "swap",
  preload: true,
})

const _dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
  preload: true,
})

const SITE_URL = getSiteUrl()

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Maryam Talebi Nia | Generative Designer",
    template: "%s | Maryam Talebi Nia",
  },
  description:
    "Maryam Talebi Nia, also known as Maariteal, is a Westerlo, Belgium-based generative designer and AI visual artist creating cinematic image systems, brand worlds, computational design, and visual strategy.",
  keywords: [
    "generative design",
    "computational design",
    "digital art",
    "creative coding",
    "algorithmic art",
    "generative art",
    "creative technology",
    "Maryam Talebi Nia",
    "maariteal",
    "portfolio",
    "designer",
    "computational creativity",
  ],
  authors: [{ name: "Maryam Talebi Nia", url: SITE_URL }],
  creator: "Maryam Talebi Nia",
  publisher: "Maryam Talebi Nia",
  applicationName: "Maryam Talebi Nia Portfolio",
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
    siteName: "Maryam Talebi Nia Portfolio",
    title: "Maryam Talebi Nia | Maariteal — Generative Designer",
    description:
      "Portfolio of Maryam Talebi Nia — a Westerlo, Belgium-based generative designer and AI visual artist creating cinematic image systems, brand worlds, and computational visual strategy.",
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "Maryam Talebi Nia — Generative Designer and AI Visual Artist",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Maryam Talebi Nia | Generative Designer",
    description:
      "Portfolio of Maryam Talebi Nia — a Westerlo, Belgium-based generative designer and AI visual artist creating cinematic image systems, brand worlds, and computational visual strategy.",
    creator: "@maritfuckinteal",
    images: [`${SITE_URL}/opengraph-image`],
  },
  icons: {
    icon: [
      {
        url: "/web-app-manifest-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/web-app-manifest-512x512.png",
        sizes: "512x512",
        type: "image/png",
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
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#0e0e0e",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID

  return (
    <html lang="en">
      <head>
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Analytics />
        <SpeedInsights />
        {gaId && <GoogleAnalytics measurementId={gaId} />}
      </body>
    </html>
  )
}
