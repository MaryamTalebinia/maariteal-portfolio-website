import { sql, initializeDatabase } from "./db"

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
  return result.length > 0 ? result[0].setting_value : null
}

export async function saveApiKey(service: "openai" | "gemini", apiKey: string): Promise<void> {
  await initializeDatabase()
  await sql`
    INSERT INTO admin_settings (setting_key, setting_value)
    VALUES (${`${service}_api_key`}, ${apiKey})
    ON CONFLICT (setting_key) 
    DO UPDATE SET setting_value = ${apiKey}, updated_at = CURRENT_TIMESTAMP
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

export async function generateSEOSuggestions(
  service: "openai" | "gemini",
  content: {
    title: string
    excerpt: string
    content: string
  },
): Promise<SEOSuggestions> {
  const apiKey = await getApiKey(service)

  if (!apiKey) {
    throw new Error(`${service.toUpperCase()} API key not configured`)
  }

  if (service === "openai") {
    return generateOpenAISuggestions(apiKey, content)
  } else {
    return generateGeminiSuggestions(apiKey, content)
  }
}

async function generateOpenAISuggestions(
  apiKey: string,
  content: { title: string; excerpt: string; content: string },
): Promise<SEOSuggestions> {
  const prompt = `Analyze the following content and provide SEO suggestions:

Title: ${content.title}
Excerpt: ${content.excerpt}
Content: ${content.content}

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
): Promise<SEOSuggestions> {
  const prompt = `Analyze the following content and provide SEO suggestions:

Title: ${content.title}
Excerpt: ${content.excerpt}
Content: ${content.content}

Please provide:
1. Three alternative meta title suggestions (max 60 characters each)
2. Three alternative meta description suggestions (max 160 characters each)
3. Ten relevant keyword suggestions
4. A content quality score (0-100)
5. Five actionable SEO recommendations

Format your response as JSON with keys: titleSuggestions, descriptionSuggestions, keywordSuggestions, contentScore, recommendations`

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    },
  )

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.statusText}`)
  }

  const data = await response.json()
  const text = data.candidates[0].content.parts[0].text
  const jsonMatch = text.match(/\{[\s\S]*\}/)

  if (!jsonMatch) {
    throw new Error("Failed to parse Gemini response")
  }

  const suggestions = JSON.parse(jsonMatch[0])
  return suggestions
}
