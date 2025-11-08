import Link from "next/link"

export function Header() {
  return (
    <header className="py-8 px-4 border-b border-border">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col items-center gap-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="relative w-16 h-16">
              <img
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/IMG_7809.JPG-XA9Z93dS76hEKi5uiPtoBiPKS8vIZr.jpeg"
                alt="Portfolio character"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="text-center">
              <h1 className="text-4xl font-black uppercase tracking-tight">Maryam Talebi Nia</h1>
              <p className="text-sm text-muted-foreground mt-1 font-medium tracking-wide">Generative Designer</p>
            </div>
          </Link>

          <nav className="flex items-center gap-6 text-sm font-medium uppercase tracking-wide">
            <Link href="/" className="hover:text-primary transition-colors">
              Work
            </Link>
            <Link href="/#about" className="hover:text-primary transition-colors">
              About
            </Link>
            <Link href="/#contact" className="hover:text-primary transition-colors">
              Contact
            </Link>
            <Link href="/admin" className="hover:text-primary transition-colors">
              Admin
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
}
