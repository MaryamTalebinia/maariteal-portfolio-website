"use client"

import { useState, useActionState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { createPostAction, updatePostAction } from "@/app/(frontend)/admin/dashboard/actions"
import { CoverImageSelector } from "@/components/cover-image-selector"
import { ImageUploadManager } from "@/components/image-upload-manager"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Eye } from "lucide-react"
import { ErrorBoundary } from "@/components/error-boundary"
import { PostPreview } from "@/components/post-preview"
import { UnifiedAIGenerator } from "@/components/unified-ai-generator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Post {
  id: number
  title: string
  excerpt: string | null
  content: string
  cover_image: string | null
  youtube_url?: string | null
  published: boolean
  meta_title?: string | null
  meta_description?: string | null
  meta_keywords?: string | null
  seo_language?: string
  images?: Array<{
    id: number
    post_id: number
    image_url: string
    display_order: number
    created_at: Date
    alt_text?: string | null
  }>
}

interface PostFormProps {
  post?: Post
}

export function PostForm({ post }: PostFormProps) {
  const [coverImage, setCoverImage] = useState(post?.cover_image || "")
  const [youtubeUrl, setYoutubeUrl] = useState(post?.youtube_url || "")
  const [galleryImages, setGalleryImages] = useState<string[]>(post?.images?.map((img) => img.image_url) || [])
  const [imageDescriptions, setImageDescriptions] = useState<{ [url: string]: string }>(
    post?.images?.reduce(
      (acc, img) => ({
        ...acc,
        [img.image_url]: img.alt_text || "",
      }),
      {},
    ) || {},
  )
  const [formKey, setFormKey] = useState(0)

  const [title, setTitle] = useState(post?.title || "")
  const [excerpt, setExcerpt] = useState(post?.excerpt || "")
  const [content, setContent] = useState(post?.content || "")
  const [aiGenerated, setAiGenerated] = useState({
    title: false,
    excerpt: false,
    content: false,
  })
  const [seoData, setSeoData] = useState({
    metaTitle: post?.meta_title || "",
    metaDescription: post?.meta_description || "",
    metaKeywords: post?.meta_keywords || "",
    language: post?.seo_language || "en",
  })

  const [aiSuggestions, setAiSuggestions] = useState<any>(null)
  const [seoSuggestions, setSeoSuggestions] = useState<any>(null)

  const action = post ? updatePostAction : createPostAction
  const [state, formAction, isPending] = useActionState(action, { message: "" })

  useEffect(() => {
    console.log("[v0] PostForm mounted with post:", post?.id)
    console.log("[v0] Cover image:", post?.cover_image)
    console.log("[v0] Gallery images count:", post?.images?.length)
    console.log(
      "[v0] Gallery image URLs:",
      post?.images?.map((img) => img.image_url),
    )
  }, [post])

  useEffect(() => {
    if (!post) {
      setCoverImage("")
      setYoutubeUrl("")
      setGalleryImages([])
      setImageDescriptions({})
      setTitle("")
      setExcerpt("")
      setContent("")
      setSeoData({
        metaTitle: "",
        metaDescription: "",
        metaKeywords: "",
        language: "en",
      })
    }
  }, [post])

  useEffect(() => {
    if (state.message && state.message.includes("success") && !post) {
      const timer = setTimeout(() => {
        setCoverImage("")
        setYoutubeUrl("")
        setGalleryImages([])
        setImageDescriptions({})
        setTitle("")
        setExcerpt("")
        setContent("")
        setSeoData({
          metaTitle: "",
          metaDescription: "",
          metaKeywords: "",
          language: "en",
        })
        setFormKey((prev) => prev + 1)
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [state.message, post])

  const handleApplySuggestion = (field: "title" | "excerpt" | "content", value: string) => {
    try {
      if (!value || typeof value !== "string") {
        throw new Error("Invalid suggestion value")
      }

      if (field === "title") {
        setTitle(value)
        setAiGenerated((prev) => ({ ...prev, title: true }))
      } else if (field === "excerpt") {
        setExcerpt(value)
        setAiGenerated((prev) => ({ ...prev, excerpt: true }))
      } else if (field === "content") {
        setContent(value)
        setAiGenerated((prev) => ({ ...prev, content: true }))
      }

      console.log(`[v0] Applied ${field} suggestion successfully`)
    } catch (err: any) {
      console.error(`[v0] Error applying suggestion to ${field}:`, err)
    }
  }

  const handleSeoUpdate = (data: {
    metaTitle: string
    metaDescription: string
    metaKeywords: string
    language: string
  }) => {
    setSeoData(data)
    console.log("[v0] SEO data updated in parent state:", data)
  }

  return (
    <div className="bg-card rounded-lg border p-6">
      {state.message && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            state.message.includes("success") ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
          }`}
        >
          {state.message}
        </div>
      )}

      <Tabs defaultValue="content" className="space-y-6">
        <TabsList>
          <TabsTrigger value="content">Content & SEO</TabsTrigger>
          <TabsTrigger value="preview">
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Sparkles className="h-4 w-4 mr-2" />
            AI Generator
          </TabsTrigger>
        </TabsList>

        <TabsContent value="content">
          <form key={formKey} action={formAction} className="space-y-6">
            {post && <input type="hidden" name="id" value={post.id} />}
            <input type="hidden" name="coverImage" value={coverImage} />
            <input type="hidden" name="youtubeUrl" value={youtubeUrl} />
            <input type="hidden" name="galleryImages" value={JSON.stringify(galleryImages)} />
            <input type="hidden" name="imageDescriptions" value={JSON.stringify(imageDescriptions)} />
            <input type="hidden" name="metaTitle" value={seoData.metaTitle} />
            <input type="hidden" name="metaDescription" value={seoData.metaDescription} />
            <input type="hidden" name="metaKeywords" value={seoData.metaKeywords} />
            <input type="hidden" name="seoLanguage" value={seoData.language} />

            {/* Content Section */}
            <div className="space-y-6 pb-6 border-b">
              <div>
                <h3 className="text-lg font-semibold mb-4">Post Content</h3>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="title">Title</Label>
                  {aiGenerated.title && (
                    <Badge variant="secondary" className="gap-1 text-xs">
                      <Sparkles className="h-3 w-3" />
                      AI Generated
                    </Badge>
                  )}
                </div>
                <Input
                  id="title"
                  name="title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setAiGenerated((prev) => ({ ...prev, title: false }))
                  }}
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="excerpt">Excerpt</Label>
                  {aiGenerated.excerpt && (
                    <Badge variant="secondary" className="gap-1 text-xs">
                      <Sparkles className="h-3 w-3" />
                      AI Generated
                    </Badge>
                  )}
                </div>
                <Textarea
                  id="excerpt"
                  name="excerpt"
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value)
                    setAiGenerated((prev) => ({ ...prev, excerpt: false }))
                  }}
                  rows={2}
                  className="mt-2"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="content">Content</Label>
                  {aiGenerated.content && (
                    <Badge variant="secondary" className="gap-1 text-xs">
                      <Sparkles className="h-3 w-3" />
                      AI Generated
                    </Badge>
                  )}
                </div>
                <Textarea
                  id="content"
                  name="content"
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value)
                    setAiGenerated((prev) => ({ ...prev, content: false }))
                  }}
                  rows={8}
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <Label>Cover Image</Label>
                <CoverImageSelector value={coverImage} onChange={setCoverImage} />
              </div>

              <div>
                <Label htmlFor="youtube-url">YouTube URL</Label>
                <Input
                  id="youtube-url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Optional. If set, a play button will appear on the post card and detail page.
                </p>
              </div>

              <div>
                <Label>Gallery Images</Label>
                <ImageUploadManager
                  images={galleryImages}
                  onChange={setGalleryImages}
                  imageDescriptions={imageDescriptions}
                  onDescriptionChange={(url, description) => {
                    setImageDescriptions((prev) => ({
                      ...prev,
                      [url]: description,
                    }))
                  }}
                />
              </div>
            </div>

            {/* SEO Section */}
            <div className="space-y-6 pb-6 border-b">
              <div>
                <h3 className="text-lg font-semibold mb-4">SEO Settings</h3>
              </div>

              <div>
                <Label htmlFor="seo-language">Language</Label>
                <Select
                  value={seoData.language}
                  onValueChange={(value) => setSeoData((prev) => ({ ...prev, language: value }))}
                >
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
                  <span
                    className={`text-xs ${seoData.metaTitle.length > 60 ? "text-red-500" : "text-muted-foreground"}`}
                  >
                    {seoData.metaTitle.length}/60
                  </span>
                </div>
                <Input
                  id="meta-title"
                  value={seoData.metaTitle}
                  onChange={(e) => setSeoData((prev) => ({ ...prev, metaTitle: e.target.value }))}
                  placeholder="Engaging title for search results"
                  maxLength={70}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="meta-description">Meta Description</Label>
                  <span
                    className={`text-xs ${seoData.metaDescription.length > 160 ? "text-red-500" : "text-muted-foreground"}`}
                  >
                    {seoData.metaDescription.length}/160
                  </span>
                </div>
                <Textarea
                  id="meta-description"
                  value={seoData.metaDescription}
                  onChange={(e) => setSeoData((prev) => ({ ...prev, metaDescription: e.target.value }))}
                  placeholder="Brief description that appears in search results"
                  rows={3}
                  maxLength={200}
                />
              </div>

              <div>
                <Label htmlFor="meta-keywords">Keywords</Label>
                <Input
                  id="meta-keywords"
                  value={seoData.metaKeywords}
                  onChange={(e) => setSeoData((prev) => ({ ...prev, metaKeywords: e.target.value }))}
                  placeholder="keyword1, keyword2, keyword3"
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground mt-1">Comma-separated list of relevant keywords</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Switch id="published" name="published" defaultChecked={post?.published} />
              <Label htmlFor="published" className="cursor-pointer">
                Publish immediately
              </Label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : post ? "Update Post" : "Create Post"}
              </Button>
              <Button type="button" variant="outline" onClick={() => window.history.back()}>
                Cancel
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="preview">
          <PostPreview
            title={title || "Untitled Post"}
            excerpt={excerpt || "No excerpt provided"}
            content={content || "No content yet"}
            coverImage={coverImage}
            youtubeUrl={youtubeUrl}
            galleryImages={galleryImages}
            published={post?.published || false}
          />
        </TabsContent>

        <TabsContent value="ai">
          <ErrorBoundary>
            <UnifiedAIGenerator
              coverImage={coverImage}
              galleryImages={galleryImages}
              existingContent={{ title, excerpt, content }}
              existingSEO={seoData}
              onApplyContentSuggestion={handleApplySuggestion}
              onApplySEOSuggestion={(field, value) => {
                if (field === "metaTitle") {
                  setSeoData((prev) => ({ ...prev, metaTitle: value }))
                } else if (field === "metaDescription") {
                  setSeoData((prev) => ({ ...prev, metaDescription: value }))
                } else if (field === "metaKeywords") {
                  setSeoData((prev) => ({ ...prev, metaKeywords: value }))
                }
              }}
              savedSuggestions={aiSuggestions}
              onSuggestionsChange={setAiSuggestions}
            />
          </ErrorBoundary>
        </TabsContent>
      </Tabs>
    </div>
  )
}
