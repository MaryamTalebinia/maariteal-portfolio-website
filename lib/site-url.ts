const DEFAULT_SITE_URL = "https://maariteal.com"

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()

  if (!envUrl || envUrl.includes("[SENSITIVE]")) {
    return DEFAULT_SITE_URL
  }

  const normalizedUrl = /^https?:\/\//i.test(envUrl) ? envUrl : `https://${envUrl}`

  try {
    return new URL(normalizedUrl).origin
  } catch {
    return DEFAULT_SITE_URL
  }
}
