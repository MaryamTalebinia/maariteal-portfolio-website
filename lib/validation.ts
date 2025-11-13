import { z } from "zod"

// Username validation
export const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(50, "Username must be at most 50 characters")
  .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens")

// Password validation with complexity requirements
export const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character")

// SEO metadata validation
export const seoTitleSchema = z
  .string()
  .min(30, "Meta title should be at least 30 characters for SEO")
  .max(60, "Meta title should be at most 60 characters for SEO")

export const seoDescriptionSchema = z
  .string()
  .min(120, "Meta description should be at least 120 characters for SEO")
  .max(160, "Meta description should be at most 160 characters for SEO")

export const seoKeywordsSchema = z.string().max(200, "Keywords should be at most 200 characters")

// Post content validation
export const postTitleSchema = z
  .string()
  .min(1, "Title is required")
  .max(255, "Title must be at most 255 characters")
  .transform((val) => val.trim())

export const postExcerptSchema = z
  .string()
  .max(500, "Excerpt must be at most 500 characters")
  .transform((val) => val.trim())

export const postContentSchema = z
  .string()
  .min(1, "Content is required")
  .max(50000, "Content must be at most 50,000 characters")

// Search query validation
export const searchQuerySchema = z
  .string()
  .min(1, "Search query cannot be empty")
  .max(100, "Search query must be at most 100 characters")
  .transform((val) => val.trim())
  // Remove potentially dangerous characters
  .refine((val) => !val.includes("%00"), "Invalid search query")

// API key validation
export const apiKeySchema = z
  .string()
  .min(20, "API key seems too short")
  .max(500, "API key seems too long")
  .regex(/^[A-Za-z0-9_-]+$/, "API key contains invalid characters")

// Sanitize HTML content to prevent XSS
export function sanitizeHtml(html: string): string {
  // Remove script tags and event handlers
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/javascript:/gi, "")
}

// Rate limiting helper
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(
  identifier: string,
  maxAttempts = 5,
  windowMs: number = 15 * 60 * 1000,
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now()
  const record = rateLimitMap.get(identifier)

  if (!record || now > record.resetTime) {
    // Start new window
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    })
    return {
      allowed: true,
      remaining: maxAttempts - 1,
      resetTime: now + windowMs,
    }
  }

  if (record.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.resetTime,
    }
  }

  record.count++
  return {
    allowed: true,
    remaining: maxAttempts - record.count,
    resetTime: record.resetTime,
  }
}
