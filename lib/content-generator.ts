import { getApiKey } from "./seo"
import { validateImageBatch } from "./image-validator"

export interface ContentSuggestions {
  titleSuggestions: string[]
  excerptSuggestions: string[]
  contentIdeas: string[]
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

  let textPrompt = `You are a creative content writer for a portfolio website. Analyze the provided content and generate engaging suggestions.`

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

Generate:
1. Five creative and engaging title suggestions (under 80 characters, capture the essence of the work)
2. Three compelling excerpt suggestions (2-3 sentences each, 150-200 characters, highlight key aspects)
3. Five content structure ideas or opening paragraph suggestions (reference visual elements you see)

Return ONLY valid JSON with this exact structure:
{
  "titleSuggestions": ["...", "...", "...", "...", "..."],
  "excerptSuggestions": ["...", "...", "..."],
  "contentIdeas": ["...", "...", "...", "...", "..."]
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
      temperature: 0.8,
      max_tokens: 2000,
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

  // Validate and ensure arrays exist with fallbacks
  return {
    titleSuggestions: Array.isArray(suggestions.titleSuggestions) ? suggestions.titleSuggestions : [],
    excerptSuggestions: Array.isArray(suggestions.excerptSuggestions) ? suggestions.excerptSuggestions : [],
    contentIdeas: Array.isArray(suggestions.contentIdeas) ? suggestions.contentIdeas : [],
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

  let validImageCount = 0

  if (imagesToValidate.length > 0) {
    const { valid, invalid } = await validateImageBatch(imagesToValidate)
    validImageCount = valid.length

    if (invalid.length > 0) {
      console.warn("[v0] Some images failed validation for Gemini:", invalid)
    }

    console.log(`[v0] Validated ${valid.length}/${imagesToValidate.length} images for Gemini`)
  }

  let prompt = `You are a creative content writer for a portfolio website.`

  const hasImages = validImageCount > 0

  if (hasImages) {
    prompt += ` This post features visual work with ${validImageCount} validated image${validImageCount > 1 ? "s" : ""}.`
  }

  if (existingContent?.title || existingContent?.excerpt || existingContent?.content) {
    prompt += `\n\nExisting content to improve:`
    if (existingContent.title) prompt += `\nTitle: "${existingContent.title}"`
    if (existingContent.excerpt) prompt += `\nExcerpt: "${existingContent.excerpt}"`
    if (existingContent.content) prompt += `\nContent: "${existingContent.content}"`
    prompt += `\n\nProvide creative alternatives and improvements based on this content.`
  } else {
    prompt += `\n\nGenerate creative content suggestions for this portfolio post.`
  }

  prompt += `

Generate:
1. Five creative and engaging title suggestions (under 80 characters, capture the essence)
2. Three compelling excerpt suggestions (2-3 sentences each, 150-200 characters)
3. Five content structure ideas or opening paragraph suggestions (engaging and professional)

Return ONLY valid JSON with this exact structure:
{
  "titleSuggestions": ["...", "...", "...", "...", "..."],
  "excerptSuggestions": ["...", "...", "..."],
  "contentIdeas": ["...", "...", "...", "...", "..."]
}`

  const model = "gemini-2.5-flash-lite"
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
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
        temperature: 0.8,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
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

  // Validate and ensure arrays exist with fallbacks
  return {
    titleSuggestions: Array.isArray(suggestions.titleSuggestions) ? suggestions.titleSuggestions : [],
    excerptSuggestions: Array.isArray(suggestions.excerptSuggestions) ? suggestions.excerptSuggestions : [],
    contentIdeas: Array.isArray(suggestions.contentIdeas) ? suggestions.contentIdeas : [],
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
