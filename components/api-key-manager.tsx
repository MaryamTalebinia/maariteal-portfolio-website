"use client"

import { useState, useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Eye, EyeOff, Trash2, Key } from "lucide-react"
import {
  saveOpenAIKeyAction,
  saveGeminiKeyAction,
  deleteOpenAIKeyAction,
  deleteGeminiKeyAction,
} from "@/app/(frontend)/admin/settings/actions"

interface ApiKeyManagerProps {
  hasOpenAIKey: boolean
  hasGeminiKey: boolean
}

export function ApiKeyManager({ hasOpenAIKey, hasGeminiKey }: ApiKeyManagerProps) {
  const [showOpenAIKey, setShowOpenAIKey] = useState(false)
  const [showGeminiKey, setShowGeminiKey] = useState(false)

  const [openAIState, openAIAction, openAIPending] = useActionState(saveOpenAIKeyAction, { message: "", success: false })
  const [geminiState, geminiAction, geminiPending] = useActionState(saveGeminiKeyAction, { message: "", success: false })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold mb-2">AI API Keys</h2>
        <p className="text-muted-foreground">Configure API keys for AI-powered SEO suggestions</p>
      </div>

      {/* OpenAI Key */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Key className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">OpenAI API Key</h3>
            <p className="text-sm text-muted-foreground">For GPT-4 powered SEO analysis</p>
          </div>
        </div>

        {openAIState.message && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${
              openAIState.success ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
            }`}
          >
            {openAIState.message}
          </div>
        )}

        <form action={openAIAction} className="space-y-4">
          <div>
            <Label htmlFor="openai-key">API Key</Label>
            <div className="flex gap-2 mt-2">
              <div className="relative flex-1">
                <Input
                  id="openai-key"
                  name="apiKey"
                  type={showOpenAIKey ? "text" : "password"}
                  placeholder={hasOpenAIKey ? "••••••••••••••••" : "sk-..."}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowOpenAIKey(!showOpenAIKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showOpenAIKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Button type="submit" disabled={openAIPending}>
                {openAIPending ? "Saving..." : "Save"}
              </Button>
              {hasOpenAIKey && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    if (confirm("Delete OpenAI API key?")) {
                      await deleteOpenAIKeyAction()
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </form>

        {hasOpenAIKey && (
          <div className="mt-3 flex items-center gap-2 text-sm text-green-600">
            <div className="h-2 w-2 bg-green-600 rounded-full" />
            API key configured
          </div>
        )}
      </Card>

      {/* Gemini Key */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Key className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">Google Gemini API Key</h3>
            <p className="text-sm text-muted-foreground">For Gemini Pro SEO analysis</p>
          </div>
        </div>

        {geminiState.message && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${
              geminiState.success ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
            }`}
          >
            {geminiState.message}
          </div>
        )}

        <form action={geminiAction} className="space-y-4">
          <div>
            <Label htmlFor="gemini-key">API Key</Label>
            <div className="flex gap-2 mt-2">
              <div className="relative flex-1">
                <Input
                  id="gemini-key"
                  name="apiKey"
                  type={showGeminiKey ? "text" : "password"}
                  placeholder={hasGeminiKey ? "••••••••••••••••" : "AIza..."}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Button type="submit" disabled={geminiPending}>
                {geminiPending ? "Saving..." : "Save"}
              </Button>
              {hasGeminiKey && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    if (confirm("Delete Gemini API key?")) {
                      await deleteGeminiKeyAction()
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </form>

        {hasGeminiKey && (
          <div className="mt-3 flex items-center gap-2 text-sm text-green-600">
            <div className="h-2 w-2 bg-green-600 rounded-full" />
            API key configured
          </div>
        )}
      </Card>
    </div>
  )
}
