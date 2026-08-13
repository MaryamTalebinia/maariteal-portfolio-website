import type { Post } from "./posts"
import { getSiteUrl } from "./site-url"

const SITE_URL = getSiteUrl()
const SITE_DATE_MODIFIED = "2026-08-13T00:00:00.000Z"

export function generatePersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: "Maryam Talebi Nia",
    alternateName: ["Maariteal", "maari teal"],
    url: SITE_URL,
    jobTitle: "Generative Designer and AI Visual Artist",
    description:
      "Maryam Talebi Nia, also known as Maariteal, is a Westerlo, Belgium-based generative designer and AI visual artist creating cinematic image systems, brand worlds, computational design, and visual strategy.",
    knowsAbout: [
      "Generative Design",
      "Computational Art",
      "Creative Coding",
      "Algorithmic Art",
      "Digital Art",
      "Visual Design",
      "Computational Creativity",
      "AI Visual Art",
      "Creative Direction",
      "Brand Worlds",
      "Visual Strategy",
    ],
    hasOccupation: {
      "@type": "Occupation",
      name: "Generative Designer",
      description: "Creating cinematic image systems, computational art, and generative design systems",
    },
    sameAs: [
      "https://www.instagram.com/maaritealnstuff",
      "https://x.com/maritfuckinteal",
      "https://linkedin.com/in/maryam-talebi-nia-a0079875",
      "https://www.behance.net/maariteal",
      "https://www.pinterest.com/maariteal/",
      "https://www.youtube.com/@maariteal",
    ],
    email: "hi@maariteal.com",
  }
}

export function generateWebsiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "Maryam Talebi Nia Portfolio",
    url: SITE_URL,
    description:
      "Portfolio of Maryam Talebi Nia, also known as Maariteal — a Westerlo, Belgium-based generative designer and AI visual artist creating cinematic image systems, brand worlds, and computational visual strategy",
    author: { "@id": `${SITE_URL}/#person` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }
}

export function generateProfilePageSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${SITE_URL}/#profile`,
    url: SITE_URL,
    name: "Maryam Talebi Nia — Generative Designer Portfolio",
    description:
      "Portfolio showcasing generative design, AI visual art, cinematic image systems, and computational visual strategy by Maryam Talebi Nia, also known as Maariteal",
    mainEntity: { "@id": `${SITE_URL}/#person` },
    author: { "@id": `${SITE_URL}/#person` },
    dateModified: SITE_DATE_MODIFIED,
    isPartOf: { "@id": `${SITE_URL}/#website` },
  }
}

export function generateArticleSchema(post: Post & { images: { image_url: string }[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${SITE_URL}/posts/${post.id}#work`,
    name: post.meta_title || post.title,
    headline: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || undefined,
    image: post.cover_image
      ? {
          "@type": "ImageObject",
          url: post.cover_image,
          contentUrl: post.cover_image,
        }
      : undefined,
    datePublished: post.created_at.toISOString(),
    dateModified: post.updated_at.toISOString(),
    author: { "@id": `${SITE_URL}/#person` },
    creator: { "@id": `${SITE_URL}/#person` },
    publisher: { "@id": `${SITE_URL}/#person` },
    url: `${SITE_URL}/posts/${post.id}`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/posts/${post.id}`,
    },
    keywords: post.meta_keywords || undefined,
    inLanguage: post.seo_language || "en",
    genre: "Generative Design",
    artMedium: "Digital",
    isPartOf: { "@id": `${SITE_URL}/#website` },
  }
}

export function generateBreadcrumbSchema(post: Post) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: post.title,
        item: `${SITE_URL}/posts/${post.id}`,
      },
    ],
  }
}

export function generateImageGallerySchema(images: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    image: images.map((url) => ({
      "@type": "ImageObject",
      url,
      contentUrl: url,
      author: { "@id": `${SITE_URL}/#person` },
    })),
    author: { "@id": `${SITE_URL}/#person` },
  }
}
