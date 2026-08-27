import { Linkedin, Mail } from "lucide-react"
import Link from "next/link"

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/maaritealnstuff" },
  { label: "X", href: "https://x.com/maritfuckinteal" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/maryam-talebi-nia-a0079875" },
  { label: "Behance", href: "https://www.behance.net/maariteal" },
  { label: "Pinterest", href: "https://www.pinterest.com/maariteal/" },
  { label: "YouTube", href: "https://www.youtube.com/@maariteal" },
]

export function Footer() {
  return (
    <footer className="px-5 pb-7 pt-20 md:px-7" role="contentinfo">
      <div className="grid gap-12 border-t border-ink/16 pt-7 text-ink md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <h2 className="text-[0.68rem] font-medium uppercase tracking-[0.18em]">MAARITEAL</h2>
          <p className="mt-4 max-w-xs text-xs uppercase leading-5 tracking-[0.08em] text-ink/55">
            Independent generative designer and art director working across AI, fashion, branding and visual culture.
          </p>
        </div>

        <div className="flex flex-col gap-3 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-ink/70">
          <a href="mailto:hi@maariteal.com" className="flex items-center gap-2 transition-opacity hover:opacity-45">
            <Mail className="h-3 w-3" aria-hidden="true" /> hi@maariteal.com
          </a>
          <a href="https://www.linkedin.com/in/maryam-talebi-nia-a0079875" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 transition-opacity hover:opacity-45">
            <Linkedin className="h-3 w-3" aria-hidden="true" /> LinkedIn
          </a>
        </div>

        <nav aria-label="Social media links">
          <ul className="flex flex-wrap gap-x-5 gap-y-3 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-ink/70 md:justify-end">
            {socialLinks.map((link) => (
              <li key={link.label}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="transition-opacity hover:opacity-45">
                  {link.label}
                </a>
              </li>
            ))}
            <li><Link href="/admin" className="transition-opacity hover:opacity-45">Admin</Link></li>
          </ul>
        </nav>
      </div>
      <p className="mt-16 text-[0.56rem] uppercase tracking-[0.16em] text-ink/38">© 2026 Maryam Talebi Nia. All rights reserved.</p>
    </footer>
  )
}
