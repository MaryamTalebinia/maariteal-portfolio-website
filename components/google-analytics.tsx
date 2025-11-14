"use client"

import { useEffect, Suspense } from "react"
import { usePathname, useSearchParams } from 'next/navigation'
import Script from "next/script"

function GoogleAnalyticsTracking({ measurementId }: { measurementId: string }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    if (typeof window !== "undefined" && window.gtag) {
      console.log("[v0] GA4 pageview tracked:", pathname)
      window.gtag("config", measurementId, {
        page_path: pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : ""),
      })
    }
  }, [pathname, searchParams, measurementId])

  return null
}

export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
      />
      <Script
        id="google-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${measurementId}', {
              page_path: window.location.pathname,
              send_page_view: true
            });
            console.log('[v0] Google Analytics initialized with ID: ${measurementId}');
          `,
        }}
      />
      <Suspense fallback={null}>
        <GoogleAnalyticsTracking measurementId={measurementId} />
      </Suspense>
    </>
  )
}

declare global {
  interface Window {
    gtag: (...args: any[]) => void
    dataLayer: any[]
  }
}
