import Image from "next/image"
import Link from "next/link"
import { SocialLinks } from "@/components/social-links"

type Project = {
  id: number
  title: string
  excerpt: string | null
  cover_image: string | null
  images: { image_url: string }[]
}

const disciplines = [
  "GENERATIVE CAMPAIGN",
  "AI ART DIRECTION",
  "FASHION IMAGERY",
  "VISUAL IDENTITY",
  "EXPERIMENTAL IMAGE",
  "BRAND WORLD",
]

function projectImage(project: Project) {
  return project.cover_image || project.images?.[0]?.image_url || "/placeholder.jpg"
}

function fallbackProjects(projects: Project[]) {
  return projects.filter((project) => project.cover_image || project.images?.[0]?.image_url)
}

export function EditorialPortfolio({ projects }: { projects: Project[] }) {
  const heroProjects = fallbackProjects(projects)

  return (
    <>
      <section
        id="work"
        className="relative flex min-h-[100svh] flex-col overflow-hidden px-0 pb-5 pt-24 md:pt-[10svh]"
      >
        <p
          className="relative z-20 ml-5 max-w-[230px] text-[0.58rem] font-semibold uppercase leading-[1.2] tracking-[-0.025em] text-ink md:ml-7"
        >
          MAARITEAL IS AN INDEPENDENT CREATIVE DIRECTION STUDIO FOR GENERATIVE IMAGERY, BRAND WORLDS AND VISUAL CULTURE.
        </p>

        <div className="mb-10 mt-8 md:mt-5">
          <h1
            className="relative z-10 ml-auto mr-3 max-w-[64rem] text-right font-sans text-[clamp(1.75rem,8vw,5.8rem)] md:text-[clamp(2.75rem,5.4vw,5.8rem)] font-[260] uppercase leading-[0.86] tracking-[-0.075em] text-ink"
          >
            WHERE CREATIVITY
          </h1>

          <div
            className="group/strip relative mt-4 flex h-[clamp(260px,40svh,320px)] touch-pan-x snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain md:h-[clamp(320px,46svh,480px)]"
          >
            {heroProjects.map((project, index) => (
              <div
                key={`${project.id}-${index}`}
                className="relative h-full shrink-0 snap-start overflow-hidden bg-neutral-200"
                style={{ aspectRatio: "853 / 1280", flex: "0 0 auto" }}
              >
                <Link href={`/posts/${project.id}`} className="group block h-full" aria-label={`Open ${project.title}`}>
                  <Image
                    src={projectImage(project)}
                    alt={project.title}
                    fill
                    sizes="(max-width: 767px) 213px, 320px"
                    className="object-cover object-center transition-all duration-700 ease-out group-hover:saturate-[0.9]"
                    priority={index < 3}
                  />
                  <div className="absolute inset-0 bg-black/0 transition-colors duration-500 group-hover:bg-black/22" />
                  <div className="absolute bottom-3 left-3 right-3 translate-y-2 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    <p className="text-[0.58rem] font-medium uppercase leading-tight tracking-[0.12em] text-white">{project.title}</p>
                    <p className="mt-1 text-[0.5rem] uppercase tracking-[0.14em] text-white/75">{disciplines[index % disciplines.length]} / 2026</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>

          <h2
            className="ml-auto mr-3 mt-4 max-w-[72rem] text-right font-sans text-[clamp(1.55rem,7.5vw,5.55rem)] md:text-[clamp(2.45rem,5.15vw,5.55rem)] font-[260] uppercase leading-[0.86] tracking-[-0.075em] text-ink"
          >
            MEETS OPPORTUNITY
          </h2>
        </div>

        <SocialLinks className="relative mx-5 mt-auto md:mx-7 md:max-w-[34rem]" />
      </section>

    </>
  )
}
