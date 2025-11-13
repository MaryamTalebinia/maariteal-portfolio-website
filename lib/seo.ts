import { sql, initializeDatabase } from "./db"
import crypto from "crypto"

const ENCRYPTION_KEY = process.env.API_KEY_ENCRYPTION_KEY || ""

function encryptApiKey(apiKey: string): string {
  if (!ENCRYPTION_KEY) {
    console.warn("[v0] ⚠️  API_KEY_ENCRYPTION_KEY not set. Storing API keys in plaintext (NOT RECOMMENDED)")
    return apiKey
  }

  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY, "hex"), iv)
  let encrypted = cipher.update(apiKey, "utf8", "hex")
  encrypted += cipher.final("hex")
  return iv.toString("hex") + ":" + encrypted
}

function decryptApiKey(encryptedKey: string): string {
  if (!ENCRYPTION_KEY) {
    return encryptedKey
  }

  const parts = encryptedKey.split(":")
  if (parts.length !== 2) {
    // Old plaintext key, return as-is
    return encryptedKey
  }

  const iv = Buffer.from(parts[0], "hex")
  const encrypted = parts[1]
  const decipher = crypto.createDecipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY, "hex"), iv)
  let decrypted = decipher.update(encrypted, "hex", "utf8")
  decrypted += decipher.final("utf8")
  return decrypted
}

export interface SEOData {
  metaTitle: string
  metaDescription: string
  metaKeywords: string
  language: string
}

export interface SEOSuggestions {
  titleSuggestions: string[]
  descriptionSuggestions: string[]
  keywordSuggestions: string[]
  contentScore: number
  recommendations: string[]
}

export async function getApiKey(service: "openai" | "gemini"): Promise<string | null> {
  await initializeDatabase()
  const result = await sql`
    SELECT setting_value FROM admin_settings 
    WHERE setting_key = ${`${service}_api_key`}
  `
  if (result.length === 0) return null

  return decryptApiKey(result[0].setting_value)
}

export async function saveApiKey(service: "openai" | "gemini", apiKey: string): Promise<void> {
  await initializeDatabase()
  const encryptedKey = encryptApiKey(apiKey)
  await sql`
    INSERT INTO admin_settings (setting_key, setting_value)
    VALUES (${`${service}_api_key`}, ${encryptedKey})
    ON CONFLICT (setting_key) 
    DO UPDATE SET setting_value = ${encryptedKey}, updated_at = CURRENT_TIMESTAMP
  `
}

export async function deleteApiKey(service: "openai" | "gemini"): Promise<void> {
  await initializeDatabase()
  await sql`
    DELETE FROM admin_settings 
    WHERE setting_key = ${`${service}_api_key`}
  `
}

export async function updatePostSEO(postId: number, seoData: SEOData): Promise<void> {
  await initializeDatabase()
  await sql`
    UPDATE posts 
    SET meta_title = ${seoData.metaTitle},
        meta_description = ${seoData.metaDescription},
        meta_keywords = ${seoData.metaKeywords},
        seo_language = ${seoData.language},
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ${postId}
  `
}

async function generateOpenAISuggestions(
  apiKey: string,
  content: { title: string; excerpt: string; content: string },
  images?: { coverImage?: string; galleryImages?: string[] },
): Promise<SEOSuggestions> {
  let prompt = `Analyze the following content and provide SEO suggestions:

Title: ${content.title}
Excerpt: ${content.excerpt}
Content: ${content.content}`

  if (images?.coverImage) {
    prompt += `\n\nThis post has a cover image that visually represents the content.`
  }
  if (images?.galleryImages && images.galleryImages.length > 0) {
    prompt += `\nThis post includes ${images.galleryImages.length} additional images in a gallery.`
  }

  prompt += `

Please provide:
1. Three alternative meta title suggestions (max 60 characters each)
2. Three alternative meta description suggestions (max 160 characters each)
3. Ten relevant keyword suggestions
4. A content quality score (0-100)
5. Five actionable SEO recommendations

Format your response as JSON with keys: titleSuggestions, descriptionSuggestions, keywordSuggestions, contentScore, recommendations`

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`)
  }

  const data = await response.json()
  const suggestions = JSON.parse(data.choices[0].message.content)

  return suggestions
}

async function generateGeminiSuggestions(
  apiKey: string,
  content: { title: string; excerpt: string; content: string },
  images?: { coverImage?: string; galleryImages?: string[] },
): Promise<SEOSuggestions> {
  let prompt = `Analyze the following content and provide SEO suggestions:

Title: ${content.title}
Excerpt: ${content.excerpt}
Content: ${content.content}`

  if (images?.coverImage) {
    prompt += `\n\nThis post has a cover image that visually represents the content.`
  }
  if (images?.galleryImages && images.galleryImages.length > 0) {
    prompt += `\nThis post includes ${images.galleryImages.length} additional images in a gallery.`
  }

  prompt += `

Please provide:
1. Three alternative meta title suggestions (max 60 characters each)
2. Three alternative meta description suggestions (max 160 characters each)
3. Ten relevant keyword suggestions
4. A content quality score (0-100)
5. Five actionable SEO recommendations

Format your response as JSON with keys: titleSuggestions, descriptionSuggestions, keywordSuggestions, contentScore, recommendations`

  const model = "gemini-2.5-flash-lite"
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`

  console.log("[v0] Calling Gemini API with model:", model)

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      },
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error("[v0] Gemini API error response:", errorText)
    console.error("[v0] Request URL:", url)

    if (response.status === 404) {
      throw new Error(
        `Gemini API returned 404. This likely means:\n` +
          `1. Invalid API key (check it's a valid Gemini API key from Google AI Studio)\n` +
          `2. API key doesn't have access to the ${model} model\n` +
          `3. API not enabled in Google Cloud Console`,
      )
    }

    throw new Error(`Gemini API error (${response.status}): ${response.statusText}. ${errorText}`)
  }

  const data = await response.json()

  if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
    console.error("[v0] Unexpected Gemini response structure:", JSON.stringify(data))
    throw new Error("Invalid response structure from Gemini API")
  }

  const text = data.candidates[0].content.parts[0].text

  const jsonMatch = text.match(/\{[\s\S]*\}/)

  if (!jsonMatch) {
    console.error("[v0] Failed to extract JSON from Gemini response:", text)
    throw new Error("Failed to parse Gemini response: No valid JSON found")
  }

  try {
    const suggestions = JSON.parse(jsonMatch[0])

    if (!suggestions.titleSuggestions || !suggestions.descriptionSuggestions || !suggestions.keywordSuggestions) {
      console.error("[v0] Invalid suggestions structure:", suggestions)
      throw new Error("Gemini response missing required fields")
    }

    return suggestions
  } catch (parseError: any) {
    console.error("[v0] JSON parse error:", parseError.message)
    throw new Error(`Failed to parse Gemini suggestions: ${parseError.message}`)
  }
}

export async function generateSEOSuggestions(
  service: "openai" | "gemini",
  content: {
    title: string
    excerpt: string
    content: string
  },
  images?: { coverImage?: string; galleryImages?: string[] },
): Promise<SEOSuggestions> {
  const apiKey = await getApiKey(service)

  if (!apiKey) {
    throw new Error(`${service.toUpperCase()} API key not configured`)
  }

  if (service === "openai") {
    return generateOpenAISuggestions(apiKey, content, images)
  } else {
    return generateGeminiSuggestions(apiKey, content, images)
  }
}
