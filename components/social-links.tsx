const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/maaritealnstuff" },
  { label: "X", href: "https://x.com/maritfuckinteal" },
  { label: "LinkedIn", href: "https://linkedin.com/in/maryam-talebi-nia-a0079875" },
  { label: "Behance", href: "https://www.behance.net/maariteal" },
  { label: "Pinterest", href: "https://www.pinterest.com/maariteal/" },
  { label: "YouTube", href: "https://www.youtube.com/@maariteal" },
]

export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <nav className={className} aria-label="Social media links">
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[0.54rem] font-semibold uppercase leading-none tracking-[0.16em] text-ink/62 md:gap-x-5">
        {socialLinks.map((link) => (
          <li key={link.label}>
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="transition-opacity duration-200 hover:opacity-45">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
