import Link from "next/link"
import { Button } from "@/components/ui/button"
import { logoutAction } from "@/app/(frontend)/admin/actions"

export function AdminHeader() {
  return (
    <header className="bg-card border-b">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/admin/dashboard" className="text-xl font-bold">
              Admin Panel
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/admin/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                Posts
              </Link>
              <Link href="/admin/settings" className="text-muted-foreground hover:text-foreground transition-colors">
                Settings
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/" target="_blank">
              <Button variant="outline" size="sm">
                View Portfolio
              </Button>
            </Link>
            <form action={logoutAction}>
              <Button variant="ghost" size="sm" type="submit">
                Logout
              </Button>
            </form>
          </div>
        </div>
      </div>
    </header>
  )
}
