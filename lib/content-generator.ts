import { getApiKey } from "./seo"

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
  let prompt = `You are a creative content writer helping to generate engaging portfolio post content.`

  if (images.coverImage) {
    prompt += `\n\nThe post has a cover image that visually represents the work.`
  }
  if (images.galleryImages && images.galleryImages.length > 0) {
    prompt += `\nThe post includes ${images.galleryImages.length} images in a gallery showcasing different aspects of the work.`
  }

  if (existingContent?.title || existingContent?.excerpt || existingContent?.content) {
    prompt += `\n\nExisting content:`
    if (existingContent.title) prompt += `\nTitle: ${existingContent.title}`
    if (existingContent.excerpt) prompt += `\nExcerpt: ${existingContent.excerpt}`
    if (existingContent.content) prompt += `\nContent: ${existingContent.content}`
    prompt += `\n\nBased on the existing content, provide improved alternatives.`
  } else {
    prompt += `\n\nGenerate creative suggestions for a portfolio post about this visual work.`
  }

  prompt += `

Please provide:
1. Five creative and engaging title suggestions (keep under 80 characters)
2. Three compelling excerpt suggestions (2-3 sentences each, around 150-200 characters)
3. Five content structure ideas or opening paragraph suggestions

Format your response as JSON with keys: titleSuggestions, excerptSuggestions, contentIdeas`

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.8,
      response_format: { type: "json_object" },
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
    suggestions = JSON.parse(data.choices[0].message.content)
  } catch (err) {
    console.error("[v0] Failed to parse OpenAI response:", data.choices[0].message.content)
    throw new Error("Failed to parse AI response. Please try again.")
  }

  if (!suggestions.titleSuggestions || !suggestions.excerptSuggestions || !suggestions.contentIdeas) {
    throw new Error("Incomplete response from AI service")
  }

  return suggestions
}

async function generateGeminiContent(
  apiKey: string,
  images: { coverImage?: string; galleryImages?: string[] },
  existingContent?: { title?: string; excerpt?: string; content?: string },
): Promise<ContentSuggestions> {
  let prompt = `You are a creative content writer helping to generate engaging portfolio post content.`

  if (images.coverImage) {
    prompt += `\n\nThe post has a cover image that visually represents the work.`
  }
  if (images.galleryImages && images.galleryImages.length > 0) {
    prompt += `\nThe post includes ${images.galleryImages.length} images in a gallery showcasing different aspects of the work.`
  }

  if (existingContent?.title || existingContent?.excerpt || existingContent?.content) {
    prompt += `\n\nExisting content:`
    if (existingContent.title) prompt += `\nTitle: ${existingContent.title}`
    if (existingContent.excerpt) prompt += `\nExcerpt: ${existingContent.excerpt}`
    if (existingContent.content) prompt += `\nContent: ${existingContent.content}`
    prompt += `\n\nBased on the existing content, provide improved alternatives.`
  } else {
    prompt += `\n\nGenerate creative suggestions for a portfolio post about this visual work.`
  }

  prompt += `

Please provide:
1. Five creative and engaging title suggestions (keep under 80 characters)
2. Three compelling excerpt suggestions (2-3 sentences each, around 150-200 characters)
3. Five content structure ideas or opening paragraph suggestions

Format your response as JSON with keys: titleSuggestions, excerptSuggestions, contentIdeas`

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

  if (!suggestions.titleSuggestions || !suggestions.excerptSuggestions || !suggestions.contentIdeas) {
    throw new Error("Incomplete response from AI service")
  }

  return suggestions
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
