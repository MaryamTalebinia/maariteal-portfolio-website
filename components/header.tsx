import Link from "next/link"

export function Header() {
  return (
    <header className="py-8 px-4 border-b border-border">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col items-center gap-2">
          <Link href="/" className="text-center">
            <h1 className="text-4xl font-black uppercase tracking-tight">Maryam Talebi Nia</h1>
            <p className="text-sm text-muted-foreground mt-1 font-medium tracking-wide">Generative Designer</p>
          </Link>
        </div>
      </div>
    </header>
  )
}
