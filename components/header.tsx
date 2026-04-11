import Link from "next/link"

export function Header() {
  return (
    <header className="relative py-14 px-6 md:px-8 border-b border-border" role="banner">
      <div className="max-w-7xl mx-auto">
        <Link
          href="/"
          className="block w-fit group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
          aria-label="Maryam Talebi Nia — Portfolio Home"
        >
          <p className="text-[0.6rem] font-mono tracking-[0.45em] text-primary uppercase mb-5 opacity-80">
            Portfolio
          </p>

          <h1 className="font-display font-light leading-[0.88] tracking-tight">
            <span className="block text-[clamp(2.8rem,9vw,7.5rem)] text-foreground">
              Maryam
            </span>
            <span className="block text-[clamp(2.8rem,9vw,7.5rem)] text-primary transition-colors duration-500 group-hover:text-foreground">
              Talebi Nia
            </span>
          </h1>

          <p className="mt-5 text-[0.6rem] font-mono tracking-[0.45em] text-muted-foreground uppercase">
            Generative&nbsp;Designer
          </p>
        </Link>
      </div>
    </header>
  )
}
