"use client"

import { useActionState } from "react"
import { loginAction } from "@/app/(frontend)/admin/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, { error: "" })

  return (
    <form action={formAction} className="space-y-6 bg-card p-8 rounded-lg border shadow-sm">
      {state?.error && <div className="p-4 bg-destructive/10 text-destructive rounded-md text-sm">{state.error}</div>}

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          type="text"
          required
          disabled={isPending}
          placeholder="Enter your username"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          disabled={isPending}
          placeholder="Enter your password"
        />
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Signing in..." : "Sign In"}
      </Button>
    </form>
  )
}
