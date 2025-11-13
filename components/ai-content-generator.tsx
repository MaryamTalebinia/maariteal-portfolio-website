"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2, Wand2 } from "lucide-react"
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
}

export function AIContentGenerator({
  coverImage,
  galleryImages,
  existingContent,
  onApplySuggestion,
}: AIContentGeneratorProps) {
  const { toast } = useToast()
  const [isGenerating, setIsGenerating] = useState(false)
  const [suggestions, setSuggestions] = useState<any>(null)

  const handleGenerate = async (service: "openai" | "gemini") => {
    setIsGenerating(true)
    setSuggestions(null)

    try {
      console.log(`[v0] Generating content using ${service}...`)

      const response = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service,
          images: {
            coverImage,
            galleryImages: galleryImages || [],
          },
          existingContent: {
            title: existingContent.title,
            excerpt: existingContent.excerpt,
            content: existingContent.content,
          },
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()

        if (errorData.error?.includes("API key not configured")) {
          throw new Error(
            `${service === "openai" ? "OpenAI" : "Gemini"} API key is not configured. Please add your API key in the Settings page.`,
          )
        }

        throw new Error(errorData.error || `Failed to generate content using ${service}`)
      }

      const data = await response.json()
      console.log(`[v0] Successfully generated content suggestions`)
      setSuggestions(data)

      toast({
        title: "Content Generated",
        description: `AI-powered content suggestions from ${service === "openai" ? "OpenAI" : "Gemini"} are ready.`,
      })
    } catch (err: any) {
      console.error(`[v0] Content generation error:`, err)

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
    onApplySuggestion(field, value)

    toast({
      title: "Suggestion Applied",
      description: `${field.charAt(0).toUpperCase() + field.slice(1)} updated successfully.`,
    })
  }

  const hasImages = !!coverImage || (galleryImages && galleryImages.length > 0)

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">AI Content Generator</h3>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Generate creative content suggestions {hasImages && "based on your uploaded images"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleGenerate("openai")} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            OpenAI
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleGenerate("gemini")} disabled={isGenerating}>
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Gemini
          </Button>
        </div>
      </div>

      {suggestions && (
        <div className="space-y-6 pt-4 border-t">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold">Title Suggestions</h4>
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="h-3 w-3" />
                AI Generated
              </Badge>
            </div>
            <div className="space-y-2">
              {suggestions.titleSuggestions?.map((suggestion: string, i: number) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start text-left h-auto py-3 bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10"
                  onClick={() => applySuggestion("title", suggestion)}
                >
                  <span className="line-clamp-2">{suggestion}</span>
                </Button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold">Excerpt Suggestions</h4>
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="h-3 w-3" />
                AI Generated
              </Badge>
            </div>
            <div className="space-y-2">
              {suggestions.excerptSuggestions?.map((suggestion: string, i: number) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start text-left h-auto py-3 whitespace-normal bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10"
                  onClick={() => applySuggestion("excerpt", suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold">Content Ideas</h4>
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="h-3 w-3" />
                AI Generated
              </Badge>
            </div>
            <div className="space-y-2">
              {suggestions.contentIdeas?.map((idea: string, i: number) => (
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
        </div>
      )}
    </Card>
  )
}
