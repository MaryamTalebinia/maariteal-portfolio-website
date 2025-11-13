import { Instagram, Linkedin, Mail } from "lucide-react"
import Link from "next/link"

export function Footer() {
  return (
    <footer className="border-t border-border/40 mt-20 bg-muted/30" role="contentinfo">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div>
            <h2 className="font-bold text-lg mb-3">Maryam Talebi Nia</h2>
            <p className="text-sm text-muted-foreground">
              Generative designer exploring computational creativity and algorithmic art
            </p>
          </div>

          <div>
            <h2 className="font-bold text-lg mb-3">Get In Touch</h2>
            <a
              href="mailto:hi@maariteal.com"
              className="flex items-center gap-2 text-sm text-foreground/80 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-2 py-1 -ml-2"
              aria-label="Email Maryam at hi@maariteal.com"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              hi@maariteal.com
            </a>
          </div>

          <div>
            <h2 className="font-bold text-lg mb-3">Connect</h2>
            <nav aria-label="Social media links">
              <ul className="flex flex-col gap-2 text-sm">
                <li>
                  <a
                    href="https://www.instagram.com/maaritealnstuff"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-foreground/80 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-2 py-1 -ml-2"
                  >
                    <Instagram className="w-4 h-4" aria-hidden="true" />
                    Instagram
                  </a>
                </li>
                <li>
                  <a
                    href="https://x.com/maritfuckinteal"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-foreground/80 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-2 py-1 -ml-2"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    X (Twitter)
                  </a>
                </li>
                <li>
                  <a
                    href="http://linkedin.com/in/maryam-talebi-nia-a0079875"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-foreground/80 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-2 py-1 -ml-2"
                  >
                    <Linkedin className="w-4 h-4" aria-hidden="true" />
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.behance.net/maariteal"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-foreground/80 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-2 py-1 -ml-2"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M6.938 4.503c.702 0 1.34.06 1.92.188.577.13 1.07.33 1.485.61.41.28.733.65.96 1.12.225.47.34 1.05.507 1.86-.338.5-.837.9-1.502 1.22.906.26 1.576.72 2.022 1.37.448.66.665 1.45.665 2.36 0 .75-.13 1.39-.41 1.93-.28.55-.67 1-1.16 1.35-.48.348-1.05.6-1.67.767-.61.165-1.252.25-1.91.25H0V4.5h6.938zM3.495 7.08v3.28h3.016c.4 0 .73-.06 1.005-.18.27-.12.49-.26.658-.45.168-.19.29-.402.364-.63.08-.228.117-.456.117-.685 0-.644-.17-1.14-.51-1.49-.34-.352-.83-.527-1.48-.527H3.495zm0 5.63v3.77h3.217c.392 0 .728-.06.998-.17.27-.12.49-.26.66-.45.16-.19.28-.402.36-.63.08-.23.12-.46.12-.69 0-.68-.17-1.18-.51-1.52-.34-.35-.83-.52-1.48-.52H3.495zm19.505 1.37c0 .74-.13 1.39-.41 1.93-.28.55-.67 1-1.16 1.35-.48.35-1.05.6-1.67.77-.61.16-1.252.24-1.91.24h-6.5V4.5h6.938c.702 0 1.34.06 1.92.188.577.13 1.07.33 1.485.61.41.28.733.65.96 1.12.225.47.34 1.05.34 1.73 0 .74-.17 1.36-.507 1.86-.338.5-.837.9-1.502 1.22.906.26 1.576.72 2.022 1.37.448.66.665 1.45.665 2.36zM15.5 3.5h6v1h-6v-1z" />
                    </svg>
                    Behance
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.pinterest.com/maariteal/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-foreground/80 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-2 py-1 -ml-2"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z" />
                    </svg>
                    Pinterest
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="border-t border-border/40 pt-8 text-center text-sm text-muted-foreground">
          <p>
            © 2025 Maryam Talebi Nia. All rights reserved.
            {" · "}
            <Link
              href="/admin"
              className="hover:text-foreground transition-colors underline hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-1"
            >
              Admin
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
