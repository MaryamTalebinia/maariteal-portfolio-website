import Link from "next/link"

const bookingUrl = "https://cal.com/maryam-talebinia-6fmgmq/15min"

export function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-background/55 px-2.5 py-2 backdrop-blur-xl supports-[backdrop-filter]:bg-background/45 md:px-3" role="banner">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start text-[0.52rem] font-semibold uppercase leading-none tracking-[-0.015em] text-ink md:text-[0.58rem]">
        <Link href="/" className="justify-self-start text-[1.05rem] font-medium tracking-[-0.12em] focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink md:text-[1.35rem]">
          MAARITEAL
        </Link>

        <div aria-hidden="true" />

        <div className="flex justify-self-end gap-4 pt-1 md:gap-7">
          <Link href="/blog" className="transition-opacity duration-200 hover:opacity-45">↳ BLOG</Link>
          <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="transition-opacity duration-200 hover:opacity-45">
            ↳ BOOK A CALL
          </a>
          <a href="mailto:hi@maariteal.com" className="transition-opacity duration-200 hover:opacity-45">
            ↳ CONTACT
          </a>
        </div>
      </div>
    </header>
  )
}
