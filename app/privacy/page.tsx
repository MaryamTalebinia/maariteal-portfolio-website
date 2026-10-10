import type { Metadata } from "next"
import Link from "next/link"
import { Header } from "@/components/header"
import { getSiteUrl } from "@/lib/site-url"

const SITE_URL = getSiteUrl()

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for maariteal.com, including analytics, contact email, and portfolio browsing data.",
  alternates: { canonical: `${SITE_URL}/privacy` },
  robots: { index: true, follow: true },
}

const sections = [
  {
    title: "What this site collects",
    body: [
      "This portfolio is mainly a public showcase. You can browse it without creating an account or submitting personal information.",
      "If you contact me by email or book a call, I receive the information you choose to send, such as your name, email address, message, project context, and scheduling details.",
    ],
  },
  {
    title: "Analytics and performance",
    body: [
      "maariteal.com may use privacy-conscious analytics and performance tools, including Vercel Analytics, Vercel Speed Insights, and Google Analytics when enabled. These tools help me understand page views, device and browser basics, referring pages, approximate location, and site performance.",
      "Analytics data is used only to improve the portfolio, understand what work is being viewed, and keep the site fast and reliable.",
    ],
  },
  {
    title: "Cookies and similar technologies",
    body: [
      "The public portfolio does not require an account login. Analytics or embedded third-party services may use cookies or similar technologies according to their own policies.",
      "You can block or delete cookies through your browser settings. The site should remain usable, though analytics and some external embeds may behave differently.",
    ],
  },
  {
    title: "Third-party services",
    body: [
      "This site links to external platforms such as Instagram, X, LinkedIn, Behance, Pinterest, YouTube, Cal.com, and email. If you follow those links or use those services, their own privacy policies apply.",
      "Project pages may include externally hosted images, videos, or embeds. Those providers may receive basic technical information when their content loads.",
    ],
  },
  {
    title: "How information is used",
    body: [
      "Information you send directly is used to reply to your inquiry, discuss possible work, schedule calls, and maintain normal business records.",
      "I do not sell personal information. I do not use your message content for advertising lists without your consent.",
    ],
  },
  {
    title: "Retention and requests",
    body: [
      "Messages and project correspondence may be kept as long as needed for communication, portfolio operations, legal, tax, or business record purposes.",
      "To request access, correction, or deletion of information you have sent directly, email hi@maariteal.com.",
    ],
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="px-5 pb-16 pt-28 md:px-7 md:pt-32">
        <section className="mx-auto max-w-4xl">
          <Link href="/" className="text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-ink/55 transition-opacity hover:opacity-45">
            ← Back to work
          </Link>

          <div className="mt-10 grid gap-10 border-t border-ink/16 pt-7 md:grid-cols-[0.9fr_1.6fr] md:gap-16">
            <div>
              <p className="text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-ink/45">Privacy</p>
              <h1 className="mt-4 max-w-sm text-[clamp(2.6rem,7vw,5.75rem)] font-light leading-[0.92] tracking-[-0.08em] text-ink">
                Privacy Policy
              </h1>
              <p className="mt-6 text-sm leading-6 tracking-[-0.02em] text-ink/62">Last updated: September 28, 2026</p>
            </div>

            <div className="space-y-10">
              <p className="text-lg leading-7 tracking-[-0.03em] text-ink md:text-xl md:leading-8">
                This policy explains how maariteal.com handles information when you browse the portfolio, contact me, or use linked services.
              </p>

              {sections.map((section) => (
                <section key={section.title} className="border-t border-ink/12 pt-6">
                  <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink">{section.title}</h2>
                  <div className="mt-4 space-y-4 text-sm leading-6 tracking-[-0.015em] text-ink/70 md:text-base md:leading-7">
                    {section.body.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              ))}

              <section className="border-t border-ink/12 pt-6">
                <h2 className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink">Contact</h2>
                <p className="mt-4 text-sm leading-6 tracking-[-0.015em] text-ink/70 md:text-base md:leading-7">
                  For privacy questions, contact <a href="mailto:hi@maariteal.com" className="underline underline-offset-4 transition-opacity hover:opacity-60">hi@maariteal.com</a>.
                </p>
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
