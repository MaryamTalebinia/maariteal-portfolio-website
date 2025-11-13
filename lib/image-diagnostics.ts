export interface ImageDiagnostic {
  url: string
  status: "loading" | "success" | "error"
  errorMessage?: string
  loadTime?: number
  dimensions?: { width: number; height: number }
}

export class ImageDiagnostics {
  private static instance: ImageDiagnostics
  private diagnostics: Map<string, ImageDiagnostic> = new Map()

  static getInstance(): ImageDiagnostics {
    if (!ImageDiagnostics.instance) {
      ImageDiagnostics.instance = new ImageDiagnostics()
    }
    return ImageDiagnostics.instance
  }

  startLoading(url: string): void {
    this.diagnostics.set(url, {
      url,
      status: "loading",
    })
    console.log("[v0] Image loading started:", url)
  }

  recordSuccess(url: string, loadTime: number, dimensions?: { width: number; height: number }): void {
    this.diagnostics.set(url, {
      url,
      status: "success",
      loadTime,
      dimensions,
    })
    console.log("[v0] Image loaded successfully:", { url, loadTime: `${loadTime}ms`, dimensions })
  }

  recordError(url: string, errorMessage: string): void {
    this.diagnostics.set(url, {
      url,
      status: "error",
      errorMessage,
    })
    console.error("[v0] Image failed to load:", { url, error: errorMessage })
  }

  getReport(): ImageDiagnostic[] {
    return Array.from(this.diagnostics.values())
  }

  getSummary() {
    const diagnostics = this.getReport()
    return {
      total: diagnostics.length,
      success: diagnostics.filter((d) => d.status === "success").length,
      errors: diagnostics.filter((d) => d.status === "error").length,
      loading: diagnostics.filter((d) => d.status === "loading").length,
      averageLoadTime:
        diagnostics.filter((d) => d.loadTime).reduce((sum, d) => sum + (d.loadTime || 0), 0) /
        diagnostics.filter((d) => d.loadTime).length,
    }
  }
}

export function validateImageUrl(url: string): { valid: boolean; error?: string } {
  if (!url) {
    return { valid: false, error: "URL is empty or undefined" }
  }

  try {
    new URL(url)
    return { valid: true }
  } catch {
    return { valid: false, error: "Invalid URL format" }
  }
}

export function getOptimalImageSize(containerWidth: number, devicePixelRatio = 1): number {
  const sizes = [640, 750, 828, 1080, 1200, 1920, 2048, 3840]
  const targetSize = containerWidth * devicePixelRatio
  return sizes.find((size) => size >= targetSize) || sizes[sizes.length - 1]
}
