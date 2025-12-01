import { getApiKey } from "./seo"
import { validateImageBatch } from "./image-validator"

export interface ContentSuggestions {
  titleSuggestions: string[]
  excerptSuggestions: string[]
  contentIdeas: string[]
  seoScore?: number
  keywordSuggestions?: string[]
  seoRecommendations?: string[]
}

async function generateOpenAIContent(
  apiKey: string,
  images: { coverImage?: string; galleryImages?: string[] },
  existingContent?: { title?: string; excerpt?: string; content?: string },
): Promise<ContentSuggestions> {
  console.log("[v0] Validating images before sending to OpenAI...")

  const imagesToValidate: string[] = []
  if (images.coverImage) imagesToValidate.push(images.coverImage)
  if (images.galleryImages) imagesToValidate.push(...images.galleryImages)

  const validImages: { coverImage?: string; galleryImages: string[] } = { galleryImages: [] }

  if (imagesToValidate.length > 0) {
    const { valid, invalid } = await validateImageBatch(imagesToValidate)

    if (invalid.length > 0) {
      console.warn("[v0] Some images failed validation:", invalid)
    }

    // Map validated images back to cover/gallery
    if (images.coverImage && valid.includes(images.coverImage)) {
      validImages.coverImage = images.coverImage
    }

    if (images.galleryImages) {
      validImages.galleryImages = images.galleryImages.filter((url) => valid.includes(url))
    }

    console.log(`[v0] Validated ${valid.length}/${imagesToValidate.length} images successfully`)
  }

  const hasImages = validImages.coverImage || validImages.galleryImages.length > 0

  // Use vision model if images are available
  const model = hasImages ? "gpt-4o" : "gpt-4o-mini"

  const messages: any[] = []

  // Build message content array
  const content: any[] = []

  let textPrompt = `You are a creative content writer and SEO specialist for a portfolio website. Analyze the provided content and generate engaging, SEO-optimized suggestions.`

  if (existingContent?.title || existingContent?.excerpt || existingContent?.content) {
    textPrompt += `\n\nExisting content to improve:`
    if (existingContent.title) textPrompt += `\nTitle: ${existingContent.title}`
    if (existingContent.excerpt) textPrompt += `\nExcerpt: ${existingContent.excerpt}`
    if (existingContent.content) textPrompt += `\nContent: ${existingContent.content}`
  }

  if (hasImages) {
    textPrompt += `\n\nAnalyze the provided images and use their visual content, themes, colors, mood, and subject matter to inform your suggestions.`
  }

  textPrompt += `

Generate SEO-optimized content following these best practices:

**Title Guidelines:**
- 50-60 characters optimal length
- Include primary keywords naturally
- Capture attention and accurately describe content
- Use action words and power words
- Make it unique and compelling

**Excerpt Guidelines:**
- 150-160 characters optimal length
- Include relevant keywords
- Provide clear value proposition
- End with call-to-action or intrigue
- Summarize key benefits

**Content Guidelines:**
- Start with engaging hook that includes keywords
- Use clear, scannable structure
- Include semantic keywords naturally
- Address user intent and provide value
- Use descriptive, benefit-focused language

Generate:
1. Five creative, SEO-optimized title suggestions (50-60 chars, keyword-rich, compelling)
2. Three engaging excerpt suggestions (150-160 chars, includes keywords, clear value)
3. Five content opening paragraphs (engaging hooks with natural keyword integration)
4. A list of 8-10 relevant keywords/phrases based on the content
5. An SEO quality score (0-100) evaluating content optimization
6. Three actionable SEO recommendations for improvement

Return ONLY valid JSON with this exact structure:
{
  "titleSuggestions": ["...", "...", "...", "...", "..."],
  "excerptSuggestions": ["...", "...", "..."],
  "contentIdeas": ["...", "...", "...", "...", "..."],
  "keywordSuggestions": ["...", "...", "...", "..."],
  "seoScore": 85,
  "seoRecommendations": ["...", "...", "..."]
}`

  content.push({ type: "text", text: textPrompt })

  // Add cover image if available
  if (validImages.coverImage) {
    content.push({
      type: "image_url",
      image_url: {
        url: validImages.coverImage,
        detail: "high",
      },
    })
  }

  // Add up to 3 gallery images for analysis
  if (validImages.galleryImages.length > 0) {
    const imagesToAnalyze = validImages.galleryImages.slice(0, 3)
    imagesToAnalyze.forEach((imageUrl) => {
      content.push({
        type: "image_url",
        image_url: {
          url: imageUrl,
          detail: "low",
        },
      })
    })
  }

  messages.push({ role: "user", content })

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 3000,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`OpenAI API error: ${response.statusText}. ${errorText}`)
  }

  const data = await response.json()

  if (!data.choices?.[0]?.message?.content) {
    throw new Error("Invalid response structure from OpenAI API")
  }

  let suggestions: ContentSuggestions
  try {
    const content = data.choices[0].message.content
    // Extract JSON if wrapped in markdown code blocks
    const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || content.match(/(\{[\s\S]*\})/)
    const jsonStr = jsonMatch ? jsonMatch[1] : content
    suggestions = JSON.parse(jsonStr)
  } catch (err) {
    console.error("[v0] Failed to parse OpenAI response:", data.choices[0].message.content)
    throw new Error("Failed to parse AI response. Please try again.")
  }

  return {
    titleSuggestions: Array.isArray(suggestions.titleSuggestions) ? suggestions.titleSuggestions : [],
    excerptSuggestions: Array.isArray(suggestions.excerptSuggestions) ? suggestions.excerptSuggestions : [],
    contentIdeas: Array.isArray(suggestions.contentIdeas) ? suggestions.contentIdeas : [],
    keywordSuggestions: Array.isArray(suggestions.keywordSuggestions) ? suggestions.keywordSuggestions : [],
    seoScore: typeof suggestions.seoScore === "number" ? suggestions.seoScore : undefined,
    seoRecommendations: Array.isArray(suggestions.seoRecommendations) ? suggestions.seoRecommendations : [],
  }
}

async function fetchImageAsBase64(imageUrl: string): Promise<{ data: string; mimeType: string } | null> {
  try {
    const response = await fetch(imageUrl)
    if (!response.ok) {
      console.error(`[v0] Failed to fetch image: ${imageUrl}`)
      return null
    }

    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const base64 = buffer.toString("base64")

    const contentType = response.headers.get("content-type") || "image/jpeg"

    return {
      data: base64,
      mimeType: contentType,
    }
  } catch (error) {
    console.error(`[v0] Error fetching image ${imageUrl}:`, error)
    return null
  }
}

async function generateGeminiContent(
  apiKey: string,
  images: { coverImage?: string; galleryImages?: string[] },
  existingContent?: { title?: string; excerpt?: string; content?: string },
): Promise<ContentSuggestions> {
  console.log("[v0] Validating images for Gemini...")

  const imagesToValidate: string[] = []
  if (images.coverImage) imagesToValidate.push(images.coverImage)
  if (images.galleryImages) imagesToValidate.push(...images.galleryImages)

  const validImages: { coverImage?: string; galleryImages: string[] } = { galleryImages: [] }

  if (imagesToValidate.length > 0) {
    const { valid, invalid } = await validateImageBatch(imagesToValidate)

    if (invalid.length > 0) {
      console.warn("[v0] Some images failed validation for Gemini:", invalid)
    }

    // Map validated images back to cover/gallery
    if (images.coverImage && valid.includes(images.coverImage)) {
      validImages.coverImage = images.coverImage
    }

    if (images.galleryImages) {
      validImages.galleryImages = images.galleryImages.filter((url) => valid.includes(url))
    }

    console.log(`[v0] Validated ${valid.length}/${imagesToValidate.length} images for Gemini`)
  }

  const hasImages = validImages.coverImage || validImages.galleryImages.length > 0

  const parts: any[] = []

  // Add cover image first if available
  if (validImages.coverImage) {
    console.log("[v0] Fetching and encoding cover image for Gemini...")
    const imageData = await fetchImageAsBase64(validImages.coverImage)
    if (imageData) {
      parts.push({
        inline_data: {
          mime_type: imageData.mimeType,
          data: imageData.data,
        },
      })
      console.log("[v0] Cover image encoded successfully")
    }
  }

  // Add up to 2 gallery images for analysis
  if (validImages.galleryImages.length > 0) {
    console.log(
      `[v0] Fetching and encoding ${Math.min(2, validImages.galleryImages.length)} gallery images for Gemini...`,
    )
    const imagesToAnalyze = validImages.galleryImages.slice(0, 2)

    for (const imageUrl of imagesToAnalyze) {
      const imageData = await fetchImageAsBase64(imageUrl)
      if (imageData) {
        parts.push({
          inline_data: {
            mime_type: imageData.mimeType,
            data: imageData.data,
          },
        })
      }
    }
    console.log(`[v0] Encoded ${parts.length - (validImages.coverImage ? 1 : 0)} gallery images`)
  }

  let prompt = `You are a creative content writer and SEO specialist for a portfolio website.`

  if (hasImages) {
    prompt += ` Analyze the provided images carefully - look at the visual content, themes, colors, composition, mood, and subject matter to inform your suggestions.`
  }

  if (existingContent?.title || existingContent?.excerpt || existingContent?.content) {
    prompt += `\n\nExisting content to improve:`
    if (existingContent.title) prompt += `\nTitle: "${existingContent.title}"`
    if (existingContent.excerpt) prompt += `\nExcerpt: "${existingContent.excerpt}"`
    if (existingContent.content) prompt += `\nContent: "${existingContent.content}"`
    prompt += `\n\nProvide creative alternatives and improvements based on this content with SEO best practices.`
  } else {
    prompt += `\n\nGenerate SEO-optimized content suggestions for this portfolio post.`
  }

  prompt += `

Follow these SEO best practices:

**Title Guidelines:**
- 50-60 characters optimal length
- Include primary keywords naturally
- Compelling and descriptive
- Use engaging language

**Excerpt Guidelines:**
- 150-160 characters
- Include relevant keywords
- Clear value proposition
- Engaging summary

**Content Guidelines:**
- Strong opening with keywords
- Clear structure and flow
- Natural keyword integration
- User-focused value

Generate:
1. Five SEO-optimized title suggestions (50-60 chars, keyword-rich)
2. Three engaging excerpt suggestions (150-160 chars, keyword-integrated)
3. Five content opening paragraphs (keyword-rich, engaging hooks)
4. A list of 8-10 relevant keywords/phrases
5. An SEO quality score (0-100)
6. Three actionable SEO recommendations

Return ONLY valid JSON with this exact structure:
{
  "titleSuggestions": ["...", "...", "...", "...", "..."],
  "excerptSuggestions": ["...", "...", "..."],
  "contentIdeas": ["...", "...", "...", "...", "..."],
  "keywordSuggestions": ["...", "...", "...", "..."],
  "seoScore": 85,
  "seoRecommendations": ["...", "...", "..."]
}`

  // Add the text prompt
  parts.push({ text: prompt })

  const model = "gemini-2.5-flash-lite"
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

  console.log(
    `[v0] Sending request to Gemini with ${parts.length} parts (${parts.filter((p) => p.inline_data).length} images)`,
  )

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts,
        },
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 3000,
        responseMimeType: "application/json",
      },
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Gemini API error (${response.status}): ${response.statusText}. ${errorText}`)
  }

  const data = await response.json()

  if (!data.candidates || !data.candidates[0]?.content?.parts?.[0]?.text) {
    throw new Error("Invalid response structure from Gemini API")
  }

  const text = data.candidates[0].content.parts[0].text

  let suggestions: ContentSuggestions
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error("[v0] No JSON found in Gemini response:", text)
      throw new Error("Failed to parse Gemini response: No valid JSON found")
    }
    suggestions = JSON.parse(jsonMatch[0])
  } catch (err) {
    console.error("[v0] Failed to parse Gemini response:", text)
    throw new Error("Failed to parse AI response. Please try again.")
  }

  return {
    titleSuggestions: Array.isArray(suggestions.titleSuggestions) ? suggestions.titleSuggestions : [],
    excerptSuggestions: Array.isArray(suggestions.excerptSuggestions) ? suggestions.excerptSuggestions : [],
    contentIdeas: Array.isArray(suggestions.contentIdeas) ? suggestions.contentIdeas : [],
    keywordSuggestions: Array.isArray(suggestions.keywordSuggestions) ? suggestions.keywordSuggestions : [],
    seoScore: typeof suggestions.seoScore === "number" ? suggestions.seoScore : undefined,
    seoRecommendations: Array.isArray(suggestions.seoRecommendations) ? suggestions.seoRecommendations : [],
  }
}

export async function generateContentSuggestions(
  service: "openai" | "gemini",
  images: { coverImage?: string; galleryImages?: string[] },
  existingContent?: { title?: string; excerpt?: string; content?: string },
): Promise<ContentSuggestions> {
  const apiKey = await getApiKey(service)

  if (!apiKey) {
    throw new Error(`${service.toUpperCase()} API key not configured`)
  }

  if (service === "openai") {
    return generateOpenAIContent(apiKey, images, existingContent)
  } else {
    return generateGeminiContent(apiKey, images, existingContent)
  }
}
