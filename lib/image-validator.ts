export interface ImageValidationResult {
  isValid: boolean
  url?: string
  error?: string
  format?: string
  size?: number
}

export async function validateImageUrl(url: string): Promise<ImageValidationResult> {
  if (!url || typeof url !== "string") {
    return { isValid: false, error: "Invalid image URL: empty or not a string" }
  }

  // Check if URL is properly formatted
  try {
    const parsedUrl = new URL(url)

    // Verify it's a valid protocol
    if (!parsedUrl.protocol.startsWith("http")) {
      return { isValid: false, error: "Invalid protocol: must be http or https" }
    }
  } catch (err) {
    return { isValid: false, error: `Malformed URL: ${url}` }
  }

  // Check if URL is accessible and get metadata
  try {
    const response = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(5000), // 5 second timeout
    })

    if (!response.ok) {
      return {
        isValid: false,
        error: `Image not accessible: ${response.status} ${response.statusText}`,
      }
    }

    const contentType = response.headers.get("content-type")
    const contentLength = response.headers.get("content-length")

    // Verify it's an image
    if (!contentType || !contentType.startsWith("image/")) {
      return {
        isValid: false,
        error: `Not an image: content-type is ${contentType}`,
      }
    }

    // Check supported formats
    const supportedFormats = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if (!supportedFormats.some((format) => contentType.includes(format))) {
      return {
        isValid: false,
        error: `Unsupported format: ${contentType}. Supported: JPEG, PNG, WebP, GIF`,
      }
    }

    return {
      isValid: true,
      url,
      format: contentType,
      size: contentLength ? Number.parseInt(contentLength) : undefined,
    }
  } catch (err: any) {
    if (err.name === "AbortError") {
      return { isValid: false, error: "Image validation timeout: server not responding" }
    }
    return {
      isValid: false,
      error: `Failed to validate image: ${err.message}`,
    }
  }
}

export async function validateImageBatch(
  urls: string[],
): Promise<{ valid: string[]; invalid: Array<{ url: string; error: string }> }> {
  const results = await Promise.allSettled(urls.map((url) => validateImageUrl(url)))

  const valid: string[] = []
  const invalid: Array<{ url: string; error: string }> = []

  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value.isValid) {
      valid.push(urls[index])
    } else {
      const error = result.status === "fulfilled" ? result.value.error || "Unknown error" : "Validation failed"
      invalid.push({ url: urls[index], error })
    }
  })

  return { valid, invalid }
}
