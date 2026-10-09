"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { updateUsernameAction, updatePasswordAction, resetPasswordAction } from "@/app/(frontend)/admin/settings/actions"

interface SettingsFormsProps {
  currentUsername: string
}

export function SettingsForms({ currentUsername }: SettingsFormsProps) {
  const [usernameState, updateUsername, isUpdatingUsername] = useActionState(updateUsernameAction, {
    message: "",
    success: false,
  })

  const [passwordState, updatePassword, isUpdatingPassword] = useActionState(updatePasswordAction, {
    message: "",
    success: false,
  })

  const [resetState, resetPassword, isResettingPassword] = useActionState(resetPasswordAction, {
    message: "",
    success: false,
  })

  return (
    <div className="space-y-6">
      {/* Change Username */}
      <Card>
        <CardHeader>
          <CardTitle>Change Username</CardTitle>
          <CardDescription>
            Update your admin username. You'll need to enter your current password to confirm.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateUsername} className="space-y-4">
            {usernameState.message && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  usernameState.success
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {usernameState.message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="current-username">Current Username</Label>
              <Input id="current-username" value={currentUsername} disabled className="bg-muted" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-username">New Username</Label>
              <Input
                id="new-username"
                name="newUsername"
                type="text"
                required
                disabled={isUpdatingUsername}
                placeholder="Enter new username"
                minLength={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username-password">Current Password</Label>
              <Input
                id="username-password"
                name="currentPassword"
                type="password"
                required
                disabled={isUpdatingUsername}
                placeholder="Confirm with your password"
              />
            </div>

            <Button type="submit" disabled={isUpdatingUsername}>
              {isUpdatingUsername ? "Updating..." : "Update Username"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Update your admin password. Make sure to use a strong, unique password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updatePassword} className="space-y-4">
            {passwordState.message && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  passwordState.success
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {passwordState.message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <Input
                id="current-password"
                name="currentPassword"
                type="password"
                required
                disabled={isUpdatingPassword}
                placeholder="Enter current password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                name="newPassword"
                type="password"
                required
                disabled={isUpdatingPassword}
                placeholder="Enter new password"
                minLength={8}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                required
                disabled={isUpdatingPassword}
                placeholder="Confirm new password"
                minLength={8}
              />
            </div>

            <Button type="submit" disabled={isUpdatingPassword}>
              {isUpdatingPassword ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Emergency Password Reset */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Emergency Password Reset</CardTitle>
          <CardDescription>
            Reset your password without needing the current one.{" "}
            <strong>Use only if you've forgotten your password.</strong> You will be logged out immediately after reset.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={resetPassword} className="space-y-4">
            {resetState.message && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  resetState.success
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {resetState.message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="reset-password">New Password</Label>
              <Input
                id="reset-password"
                name="newPassword"
                type="password"
                required
                disabled={isResettingPassword}
                placeholder="Enter new password"
                minLength={8}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reset-confirm">Confirm New Password</Label>
              <Input
                id="reset-confirm"
                name="confirmPassword"
                type="password"
                required
                disabled={isResettingPassword}
                placeholder="Confirm new password"
                minLength={8}
              />
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg">
              <p className="text-sm text-amber-800">
                ⚠️ Warning: This will reset your password without current password verification. You will be logged out
                immediately.
              </p>
            </div>

            <Button type="submit" variant="destructive" disabled={isResettingPassword}>
              {isResettingPassword ? "Resetting..." : "Reset Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
