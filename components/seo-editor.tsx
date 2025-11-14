"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2, CheckCircle2, AlertCircle, Save } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

interface SEOEditorProps {
  postId?: number
  initialData?: {
    metaTitle?: string
    metaDescription?: string
    metaKeywords?: string
    language?: string
  }
  contentPreview: {
    title: string
    excerpt: string
    content: string
  }
  coverImage?: string
  galleryImages?: string[]
  onUpdate: (data: {
    metaTitle: string
    metaDescription: string
    metaKeywords: string
    language: string
  }) => void
  savedSuggestions?: any
  onSuggestionsChange?: (suggestions: any) => void
}

export function SEOEditor({
  postId,
  initialData,
  contentPreview,
  coverImage,
  galleryImages,
  onUpdate,
  savedSuggestions,
  onSuggestionsChange,
}: SEOEditorProps) {
  const { toast } = useToast()
  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle || "")
  const [metaDescription, setMetaDescription] = useState(initialData?.metaDescription || "")
  const [metaKeywords, setMetaKeywords] = useState(initialData?.metaKeywords || "")
  const [language, setLanguage] = useState(initialData?.language || "en")
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [suggestions, setSuggestions] = useState<any>(savedSuggestions || null)
  const [error, setError] = useState("")

  const updateSuggestions = (newSuggestions: any) => {
    setSuggestions(newSuggestions)
    if (onSuggestionsChange) {
      onSuggestionsChange(newSuggestions)
    }
  }

  const handleGenerateSuggestions = async (service: "openai" | "gemini") => {
    setIsGenerating(true)
    setError("")
    updateSuggestions(null)

    try {
      if (!contentPreview.title || !contentPreview.content) {
        throw new Error("Please add a title and content before generating SEO suggestions")
      }

      console.log(`[v0] Generating SEO suggestions using ${service}...`)

      const response = await fetch("/api/seo/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service,
          content: contentPreview,
          coverImage,
          galleryImages: galleryImages || [],
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error(`[v0] ${service} API error:`, errorData)

        if (errorData.error?.includes("API key not configured")) {
          throw new Error(
            `${service === "openai" ? "OpenAI" : "Gemini"} API key is not configured. Please add your API key in the Settings page.`,
          )
        } else if (errorData.error?.includes("Invalid") || response.status === 401) {
          throw new Error(
            `Invalid ${service === "openai" ? "OpenAI" : "Gemini"} API key. Please check your API key in the Settings page.`,
          )
        } else if (response.status === 429) {
          throw new Error(
            `Rate limit exceeded for ${service === "openai" ? "OpenAI" : "Gemini"}. Please try again later.`,
          )
        }

        throw new Error(errorData.error || `Failed to generate suggestions using ${service}`)
      }

      const data = await response.json()
      console.log(`[v0] Successfully generated SEO suggestions using ${service}`)
      updateSuggestions(data)

      toast({
        title: "Suggestions Generated",
        description: `AI-powered SEO suggestions from ${service === "openai" ? "OpenAI" : "Gemini"} are ready to use.`,
      })
    } catch (err: any) {
      console.error(`[v0] SEO generation error:`, err)
      setError(err.message)

      toast({
        title: "Generation Failed",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const applySuggestion = (field: "title" | "description" | "keywords", value: string) => {
    if (field === "title") setMetaTitle(value)
    else if (field === "description") setMetaDescription(value)
    else if (field === "keywords") setMetaKeywords(value)

    const updatedData = {
      metaTitle: field === "title" ? value : metaTitle,
      metaDescription: field === "description" ? value : metaDescription,
      metaKeywords: field === "keywords" ? value : metaKeywords,
      language,
    }
    onUpdate(updatedData)

    toast({
      title: "Suggestion Applied",
      description: `${field === "title" ? "Title" : field === "description" ? "Description" : "Keywords"} updated successfully.`,
    })
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const seoData = { metaTitle, metaDescription, metaKeywords, language }

      onUpdate(seoData)

      if (postId) {
        const response = await fetch("/api/seo/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            postId,
            ...seoData,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to save SEO data")
        }

        console.log("[v0] SEO data saved successfully for post:", postId)
        toast({
          title: "SEO Settings Saved",
          description: "Your SEO settings have been saved successfully.",
        })
      } else {
        toast({
          title: "SEO Settings Updated",
          description: "SEO settings will be saved when you create the post.",
        })
      }
    } catch (err: any) {
      console.error("[v0] SEO save error:", err)
      toast({
        title: "Save Failed",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">SEO Optimization</h3>
          <p className="text-sm text-muted-foreground">Optimize your post for search engines</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleGenerateSuggestions("openai")}
            disabled={isGenerating}
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            OpenAI
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleGenerateSuggestions("gemini")}
            disabled={isGenerating}
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Gemini
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-lg flex items-start gap-2">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
          <div className="text-sm">{error}</div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label htmlFor="seo-language">Language</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger id="seo-language" className="mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="es">Spanish</SelectItem>
              <SelectItem value="fr">French</SelectItem>
              <SelectItem value="de">German</SelectItem>
              <SelectItem value="it">Italian</SelectItem>
              <SelectItem value="pt">Portuguese</SelectItem>
              <SelectItem value="zh">Chinese</SelectItem>
              <SelectItem value="ja">Japanese</SelectItem>
              <SelectItem value="ko">Korean</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="meta-title">Meta Title</Label>
            <span className={`text-xs ${metaTitle.length > 60 ? "text-red-500" : "text-muted-foreground"}`}>
              {metaTitle.length}/60
            </span>
          </div>
          <Input
            id="meta-title"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            placeholder="Engaging title for search results"
            maxLength={70}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <Label htmlFor="meta-description">Meta Description</Label>
            <span className={`text-xs ${metaDescription.length > 160 ? "text-red-500" : "text-muted-foreground"}`}>
              {metaDescription.length}/160
            </span>
          </div>
          <Textarea
            id="meta-description"
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            placeholder="Brief description that appears in search results"
            rows={3}
            maxLength={200}
          />
        </div>

        <div>
          <Label htmlFor="meta-keywords">Keywords</Label>
          <Input
            id="meta-keywords"
            value={metaKeywords}
            onChange={(e) => setMetaKeywords(e.target.value)}
            placeholder="keyword1, keyword2, keyword3"
            className="mt-2"
          />
          <p className="text-xs text-muted-foreground mt-1">Comma-separated list of relevant keywords</p>
        </div>
      </div>

      {suggestions && (
        <div className="space-y-6 pt-6 border-t">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">AI Suggestions</h4>
            <Badge variant="outline" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Score: {suggestions.contentScore}/100
            </Badge>
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Title Suggestions</Label>
              <div className="space-y-2">
                {suggestions.titleSuggestions?.map((suggestion: string, i: number) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start text-left h-auto py-2 bg-transparent hover:bg-primary/5"
                    onClick={() => applySuggestion("title", suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 block">Description Suggestions</Label>
              <div className="space-y-2">
                {suggestions.descriptionSuggestions?.map((suggestion: string, i: number) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start text-left h-auto py-2 whitespace-normal bg-transparent hover:bg-primary/5"
                    onClick={() => applySuggestion("description", suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 block">Keyword Suggestions</Label>
              <div className="flex flex-wrap gap-2">
                {suggestions.keywordSuggestions?.map((keyword: string, i: number) => (
                  <Badge
                    key={i}
                    variant="secondary"
                    className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                    onClick={() => {
                      const current = metaKeywords.split(",").map((k) => k.trim())
                      if (!current.includes(keyword)) {
                        const newKeywords = [...current, keyword].filter(Boolean).join(", ")
                        setMetaKeywords(newKeywords)
                        applySuggestion("keywords", newKeywords)
                      }
                    }}
                  >
                    {keyword}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 block">Recommendations</Label>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {suggestions.recommendations?.map((rec: string, i: number) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-primary">•</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <Button onClick={handleSave} className="w-full" disabled={isSaving}>
        {isSaving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Saving...
          </>
        ) : (
          <>
            <Save className="h-4 w-4 mr-2" />
            Save SEO Settings
          </>
        )}
      </Button>
    </Card>
  )
}
