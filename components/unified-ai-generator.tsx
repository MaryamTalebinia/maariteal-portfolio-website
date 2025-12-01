"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2, Wand2, AlertCircle, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Separator } from "@/components/ui/separator"

interface UnifiedAIGeneratorProps {
  coverImage?: string
  galleryImages?: string[]
  existingContent: {
    title: string
    excerpt: string
    content: string
  }
  existingSEO: {
    metaTitle: string
    metaDescription: string
    metaKeywords: string
    language: string
  }
  onApplyContentSuggestion: (field: "title" | "excerpt" | "content", value: string) => void
  onApplySEOSuggestion: (field: "metaTitle" | "metaDescription" | "metaKeywords", value: string) => void
  savedSuggestions?: any
  onSuggestionsChange?: (suggestions: any) => void
}

export function UnifiedAIGenerator({
  coverImage,
  galleryImages,
  existingContent,
  existingSEO,
  onApplyContentSuggestion,
  onApplySEOSuggestion,
  savedSuggestions,
  onSuggestionsChange,
}: UnifiedAIGeneratorProps) {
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
    setValidationStatus({ isValidating: true, message: "Validating images and generating content..." })

    try {
      console.log(`[v0] Generating unified content and SEO using ${service}...`)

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
          existingContent,
          existingSEO,
          generateBoth: true,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        console.error(`[v0] API error response:`, data)

        if (data.error?.includes("API key not configured")) {
          throw new Error(
            `${service === "openai" ? "OpenAI" : "Gemini"} API key is not configured. Please add your API key in the Settings page.`,
          )
        }

        throw new Error(data.error || `Failed to generate content using ${service} (${response.status})`)
      }

      console.log(`[v0] Successfully generated unified suggestions:`, data)

      if (!data || typeof data !== "object") {
        throw new Error("Invalid response format from AI service")
      }

      if (!data.titleSuggestions && !data.excerptSuggestions && !data.contentIdeas) {
        console.error(`[v0] Invalid suggestion structure:`, data)
        throw new Error("AI service returned incomplete suggestions. Please try again.")
      }

      updateSuggestions(data)

      toast({
        title: "Content & SEO Generated",
        description: `AI-powered suggestions from ${service === "openai" ? "OpenAI" : "Gemini"} are ready.`,
      })
    } catch (err: any) {
      console.error(`[v0] Content generation error:`, err)
      const errorMessage = err.message || "An unexpected error occurred. Please try again."
      setError(errorMessage)
      setValidationStatus({ isValidating: false })

      toast({
        title: "Generation Failed",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const applyContentSuggestion = (field: "title" | "excerpt" | "content", value: string) => {
    if (!value || typeof value !== "string") {
      toast({
        title: "Error",
        description: "Invalid suggestion value",
        variant: "destructive",
      })
      return
    }

    onApplyContentSuggestion(field, value)
    toast({
      title: "Suggestion Applied",
      description: `${field.charAt(0).toUpperCase() + field.slice(1)} updated successfully.`,
    })
  }

  const applySEOSuggestion = (field: "metaTitle" | "metaDescription" | "metaKeywords", value: string) => {
    if (!value || typeof value !== "string") {
      toast({
        title: "Error",
        description: "Invalid suggestion value",
        variant: "destructive",
      })
      return
    }

    onApplySEOSuggestion(field, value)
    toast({
      title: "SEO Suggestion Applied",
      description: `${field === "metaTitle" ? "Meta title" : field === "metaDescription" ? "Meta description" : "Keywords"} updated successfully.`,
    })
  }

  const hasImages = !!coverImage || (galleryImages && galleryImages.length > 0)
  const imageCount = (coverImage ? 1 : 0) + (galleryImages?.length || 0)

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Unified AI Generator</h3>
            <Badge variant="outline" className="text-xs">
              Content + SEO
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {hasImages
              ? `Generate optimized content and SEO based on ${imageCount} image${imageCount > 1 ? "s" : ""}`
              : "Generate engaging content and search-optimized metadata"}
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
              <span className="font-semibold text-primary">Overall SEO Score</span>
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
          {/* Content Suggestions */}
          <div>
            <h4 className="text-base font-semibold mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Content Suggestions
            </h4>

            {suggestions.titleSuggestions?.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-sm font-medium">Titles</h5>
                  <Badge variant="secondary" className="gap-1 text-xs">
                    50-60 chars
                  </Badge>
                </div>
                <div className="space-y-2">
                  {suggestions.titleSuggestions.map((suggestion: string, i: number) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="w-full justify-between text-left h-auto py-3 bg-transparent"
                      onClick={() => applyContentSuggestion("title", suggestion)}
                    >
                      <span className="line-clamp-2 flex-1">{suggestion}</span>
                      <span className="text-xs text-muted-foreground ml-2">{suggestion.length}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {suggestions.excerptSuggestions?.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-sm font-medium">Excerpts</h5>
                  <Badge variant="secondary" className="gap-1 text-xs">
                    150-160 chars
                  </Badge>
                </div>
                <div className="space-y-2">
                  {suggestions.excerptSuggestions.map((suggestion: string, i: number) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="w-full justify-between text-left h-auto py-3 whitespace-normal bg-transparent"
                      onClick={() => applyContentSuggestion("excerpt", suggestion)}
                    >
                      <span className="flex-1">{suggestion}</span>
                      <span className="text-xs text-muted-foreground ml-2">{suggestion.length}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {suggestions.contentIdeas?.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-sm font-medium">Content Ideas</h5>
                  <Badge variant="secondary" className="gap-1 text-xs">
                    Keyword-Rich
                  </Badge>
                </div>
                <div className="space-y-2">
                  {suggestions.contentIdeas.map((idea: string, i: number) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="w-full justify-start text-left h-auto py-3 whitespace-normal bg-transparent"
                      onClick={() => applyContentSuggestion("content", idea)}
                    >
                      {idea}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* SEO Suggestions */}
          <div>
            <h4 className="text-base font-semibold mb-4 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              SEO Suggestions
            </h4>

            {suggestions.metaTitleSuggestions?.length > 0 && (
              <div className="mb-4">
                <h5 className="text-sm font-medium mb-3">Meta Titles</h5>
                <div className="space-y-2">
                  {suggestions.metaTitleSuggestions.map((suggestion: string, i: number) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="w-full justify-start text-left h-auto py-2 bg-transparent"
                      onClick={() => applySEOSuggestion("metaTitle", suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {suggestions.metaDescriptionSuggestions?.length > 0 && (
              <div className="mb-4">
                <h5 className="text-sm font-medium mb-3">Meta Descriptions</h5>
                <div className="space-y-2">
                  {suggestions.metaDescriptionSuggestions.map((suggestion: string, i: number) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="w-full justify-start text-left h-auto py-2 whitespace-normal bg-transparent"
                      onClick={() => applySEOSuggestion("metaDescription", suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {suggestions.keywordSuggestions?.length > 0 && (
              <div className="mb-4">
                <h5 className="text-sm font-medium mb-3">Keyword Suggestions</h5>
                <div className="flex flex-wrap gap-2">
                  {suggestions.keywordSuggestions.map((keyword: string, i: number) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                      onClick={() => applySEOSuggestion("metaKeywords", keyword)}
                    >
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {suggestions.seoRecommendations?.length > 0 && (
              <div>
                <h5 className="text-sm font-medium mb-3">SEO Recommendations</h5>
                <div className="space-y-2">
                  {suggestions.seoRecommendations.map((rec: string, i: number) => (
                    <div key={i} className="flex gap-2 p-3 bg-muted/50 rounded-lg text-sm">
                      <span className="text-primary font-bold">{i + 1}.</span>
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  )
}
