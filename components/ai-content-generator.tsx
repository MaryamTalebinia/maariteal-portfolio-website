"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2, Wand2, AlertCircle, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface AIContentGeneratorProps {
  coverImage?: string
  galleryImages?: string[]
  existingContent: {
    title: string
    excerpt: string
    content: string
  }
  onApplySuggestion: (field: "title" | "excerpt" | "content", value: string) => void
  savedSuggestions?: any
  onSuggestionsChange?: (suggestions: any) => void
}

export function AIContentGenerator({
  coverImage,
  galleryImages,
  existingContent,
  onApplySuggestion,
  savedSuggestions,
  onSuggestionsChange,
}: AIContentGeneratorProps) {
  const { toast } = useToast()
  const [isGenerating, setIsGenerating] = useState(false)
  const [suggestions, setSuggestions] = useState<any>(savedSuggestions || null)
  const [error, setError] = useState<string | null>(null)
  const [validationStatus, setValidationStatus] = useState<{
    isValidating: boolean
    message?: string
  }>({ isValidating: false })

  const updateSuggestions = (newSuggestions: any) => {
    setSuggestions(newSuggestions)
    if (onSuggestionsChange) {
      onSuggestionsChange(newSuggestions)
    }
  }

  const handleGenerate = async (service: "openai" | "gemini") => {
    setIsGenerating(true)
    updateSuggestions(null)
    setError(null)
    setValidationStatus({ isValidating: true, message: "Validating images..." })

    try {
      console.log(`[v0] Generating content using ${service}...`)
      console.log(`[v0] Cover image:`, coverImage?.substring(0, 50))
      console.log(`[v0] Gallery images count:`, galleryImages?.length || 0)

      const imagesToSend: { coverImage?: string; galleryImages: string[] } = {
        galleryImages: [],
      }

      if (coverImage && typeof coverImage === "string" && coverImage.trim()) {
        imagesToSend.coverImage = coverImage
      }

      if (galleryImages && Array.isArray(galleryImages)) {
        imagesToSend.galleryImages = galleryImages.filter((url) => typeof url === "string" && url.trim())
      }

      const totalImages = (imagesToSend.coverImage ? 1 : 0) + imagesToSend.galleryImages.length

      console.log(`[v0] Sending ${totalImages} validated image(s) to API`)

      setValidationStatus({
        isValidating: false,
        message: totalImages > 0 ? `${totalImages} image(s) validated` : undefined,
      })

      const response = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service,
          images: imagesToSend,
          existingContent: {
            title: existingContent.title,
            excerpt: existingContent.excerpt,
            content: existingContent.content,
          },
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))

        if (errorData.error?.includes("API key not configured")) {
          throw new Error(
            `${service === "openai" ? "OpenAI" : "Gemini"} API key is not configured. Please add your API key in the Settings page.`,
          )
        }

        throw new Error(errorData.error || `Failed to generate content using ${service}`)
      }

      const data = await response.json()
      console.log(`[v0] Successfully generated content suggestions:`, data)

      if (!data || typeof data !== "object") {
        throw new Error("Invalid response format from AI service")
      }

      const validatedSuggestions = {
        titleSuggestions: Array.isArray(data.titleSuggestions) ? data.titleSuggestions : [],
        excerptSuggestions: Array.isArray(data.excerptSuggestions) ? data.excerptSuggestions : [],
        contentIdeas: Array.isArray(data.contentIdeas) ? data.contentIdeas : [],
        seoScore: typeof data.seoScore === "number" ? data.seoScore : undefined,
        keywordSuggestions: Array.isArray(data.keywordSuggestions) ? data.keywordSuggestions : [],
        seoRecommendations: Array.isArray(data.seoRecommendations) ? data.seoRecommendations : [],
      }

      const totalSuggestions =
        validatedSuggestions.titleSuggestions.length +
        validatedSuggestions.excerptSuggestions.length +
        validatedSuggestions.contentIdeas.length

      if (totalSuggestions === 0) {
        throw new Error("AI service returned empty suggestions. Please try again.")
      }

      updateSuggestions(validatedSuggestions)

      toast({
        title: "Content Generated",
        description: `AI-powered content suggestions from ${service === "openai" ? "OpenAI" : "Gemini"} are ready.`,
      })
    } catch (err: any) {
      console.error(`[v0] Content generation error:`, err)
      setError(err.message || "An unexpected error occurred")
      setValidationStatus({ isValidating: false })

      toast({
        title: "Generation Failed",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const applySuggestion = (field: "title" | "excerpt" | "content", value: string) => {
    if (!value || typeof value !== "string") {
      console.error("[v0] Invalid suggestion value:", value)
      toast({
        title: "Error",
        description: "Invalid suggestion value",
        variant: "destructive",
      })
      return
    }

    try {
      onApplySuggestion(field, value)

      toast({
        title: "Suggestion Applied",
        description: `${field.charAt(0).toUpperCase() + field.slice(1)} updated successfully.`,
      })
    } catch (err: any) {
      console.error("[v0] Error applying suggestion:", err)
      toast({
        title: "Error",
        description: "Failed to apply suggestion",
        variant: "destructive",
      })
    }
  }

  const hasImages = !!coverImage || (galleryImages && galleryImages.length > 0)
  const imageCount = (coverImage ? 1 : 0) + (galleryImages?.length || 0)

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">AI Content Generator</h3>
            <Badge variant="outline" className="text-xs">
              SEO-Optimized
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {hasImages
              ? `Generate SEO-optimized content based on ${imageCount} image${imageCount > 1 ? "s" : ""} and existing content`
              : "Generate creative, search-friendly content suggestions"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleGenerate("openai")} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            {hasImages ? "GPT-4 Vision" : "OpenAI"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleGenerate("gemini")} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Gemini
          </Button>
        </div>
      </div>

      {validationStatus.isValidating && (
        <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
          <div className="flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 text-primary animate-spin flex-shrink-0" />
            <p className="text-primary">{validationStatus.message}</p>
          </div>
        </div>
      )}

      {validationStatus.message && !validationStatus.isValidating && (
        <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />
            <p className="text-green-600 dark:text-green-400">{validationStatus.message}</p>
          </div>
        </div>
      )}

      {hasImages && !validationStatus.isValidating && (
        <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
          <div className="flex items-start gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-primary">
              AI will analyze {imageCount} image{imageCount > 1 ? "s" : ""} to generate contextually relevant content
              suggestions
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-destructive/10 text-destructive rounded-lg flex items-start gap-3">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium">Generation Error</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        </div>
      )}

      {suggestions && suggestions.seoScore !== undefined && (
        <div className="p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg border border-primary/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              <span className="font-semibold text-primary">SEO Score</span>
            </div>
            <Badge
              variant={
                suggestions.seoScore >= 80 ? "default" : suggestions.seoScore >= 60 ? "secondary" : "destructive"
              }
              className="text-lg px-3 py-1"
            >
              {suggestions.seoScore}/100
            </Badge>
          </div>
        </div>
      )}

      {suggestions && (
        <div className="space-y-6 pt-4 border-t">
          {suggestions.titleSuggestions?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">SEO-Optimized Titles</h4>
                <Badge variant="secondary" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  50-60 chars
                </Badge>
              </div>
              <div className="space-y-2">
                {suggestions.titleSuggestions.map((suggestion: string, i: number) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full justify-between text-left h-auto py-3 bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10"
                    onClick={() => applySuggestion("title", suggestion)}
                  >
                    <span className="line-clamp-2 flex-1">{suggestion}</span>
                    <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">{suggestion.length} chars</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {suggestions.excerptSuggestions?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">SEO-Optimized Excerpts</h4>
                <Badge variant="secondary" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  150-160 chars
                </Badge>
              </div>
              <div className="space-y-2">
                {suggestions.excerptSuggestions.map((suggestion: string, i: number) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full justify-between text-left h-auto py-3 whitespace-normal bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10"
                    onClick={() => applySuggestion("excerpt", suggestion)}
                  >
                    <span className="flex-1">{suggestion}</span>
                    <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">{suggestion.length} chars</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {suggestions.contentIdeas?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">Content Ideas</h4>
                <Badge variant="secondary" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  Keyword-Rich
                </Badge>
              </div>
              <div className="space-y-2">
                {suggestions.contentIdeas.map((idea: string, i: number) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start text-left h-auto py-3 whitespace-normal bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10"
                    onClick={() => applySuggestion("content", idea)}
                  >
                    {idea}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {suggestions.keywordSuggestions?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">Relevant Keywords</h4>
                <Badge variant="secondary" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  SEO Keywords
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {suggestions.keywordSuggestions.map((keyword: string, i: number) => (
                  <Badge
                    key={i}
                    variant="outline"
                    className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                    onClick={() => {
                      navigator.clipboard.writeText(keyword)
                      toast({
                        title: "Keyword Copied",
                        description: `"${keyword}" copied to clipboard`,
                      })
                    }}
                  >
                    {keyword}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Click to copy keywords</p>
            </div>
          )}

          {suggestions.seoRecommendations?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">SEO Recommendations</h4>
                <Badge variant="secondary" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Best Practices
                </Badge>
              </div>
              <div className="space-y-2">
                {suggestions.seoRecommendations.map((rec: string, i: number) => (
                  <div key={i} className="flex gap-2 p-3 bg-muted/50 rounded-lg text-sm">
                    <span className="text-primary font-bold flex-shrink-0">{i + 1}.</span>
                    <span className="text-foreground/80">{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
