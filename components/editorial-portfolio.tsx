import Image from "next/image"
import Link from "next/link"
import { SocialLinks } from "@/components/social-links"
import { resolveImageAlt } from "@/lib/image-alt"

type Project = {
  id: number
  title: string
  excerpt: string | null
  cover_image: string | null
  images: { image_url: string; alt_text?: string | null }[]
}

function projectImage(project: Project) {
  return project.cover_image || project.images?.[0]?.image_url || "/placeholder.jpg"
}

function fallbackProjects(projects: Project[]) {
  return projects.filter((project) => project.cover_image || project.images?.[0]?.image_url)
}

export function EditorialPortfolio({ projects }: { projects: Project[] }) {
  const heroProjects = fallbackProjects(projects)

  return (
    <section id="work" className="relative flex min-h-[100svh] flex-col overflow-hidden px-0 pb-5 pt-24">
      <div className="grid items-end gap-7 px-5 pb-7 md:grid-cols-[1.35fr_1fr] md:gap-12 md:px-7 md:pb-8">
        <h1 className="font-sans text-[clamp(2.1rem,4.7vw,5.75rem)] font-light leading-[0.98] tracking-[-0.07em] text-ink">
          <span className="block">Distinctive identities.</span>
          <span className="block">Compelling imagery.</span>
        </h1>

        <div className="ml-auto max-w-[34rem]">
          <p id="portfolio-intro" className="text-base md:text-lg font-normal leading-[1.5] tracking-[-0.025em] text-ink">
            I’m Maariteal, an independent art director, AI designer, and brand designer.
            I help brands define their visual identity and bring it to life through
            campaigns, imagery, and digital experiences.
          </p>
          <a href="mailto:hi@maariteal.com" className="mt-5 inline-flex min-h-11 items-center justify-center gap-6 bg-ink px-5 py-3 text-sm font-medium text-paper transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
            Start a project <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <div
        className="group/strip relative flex h-[clamp(260px,40svh,320px)] touch-pan-x snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain md:h-[clamp(320px,46svh,480px)]"
        role="region"
        aria-label="Selected projects"
        tabIndex={0}
      >
        {heroProjects.map((project, index) => (
          <div key={project.id} className="relative h-full shrink-0 snap-start overflow-hidden bg-neutral-200" style={{ aspectRatio: "853 / 1280", flex: "0 0 auto" }}>
            <Link href={`/posts/${project.id}`} className="group block h-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white" aria-label={`Open ${project.title}`}>
              <Image
                src={projectImage(project)}
                alt={resolveImageAlt(project, projectImage(project))}
                fill
                sizes="(max-width: 767px) clamp(173.27px, 26.65625svh, 213.25px), clamp(213.25px, 30.6546875svh, 319.875px)"
                className="object-cover object-center transition-all duration-700 ease-out group-hover:saturate-[0.9]"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
              <p className="absolute bottom-4 left-4 right-4 text-sm font-medium leading-snug text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                {project.title}
              </p>
            </Link>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-5 py-6 md:flex-row md:items-center md:justify-between md:px-7">
        <p className="text-base tracking-[-0.025em] text-ink/75">Have a brand to shape or a campaign to create?</p>
        <a href="mailto:hi@maariteal.com" className="inline-flex min-h-11 w-fit items-center gap-6 text-base font-medium underline underline-offset-4 hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
          Let’s talk <span aria-hidden="true">↗</span>
        </a>
      </div>
      <SocialLinks className="relative mx-5 mt-auto md:mx-7 md:max-w-[34rem]" />
    </section>
  )
}
