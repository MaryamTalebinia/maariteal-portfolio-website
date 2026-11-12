import { projectURL } from "./project-url"
import type { Post } from "./posts"
import { getSiteUrl } from "./site-url"
import { searchDescription } from './content-seo'

const SITE_URL = getSiteUrl()


export function generatePersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: "Maryam Talebi Nia",
    alternateName: ["Maariteal", "maari teal"],
    url: SITE_URL,
    jobTitle: "Independent Art Director, AI Designer & Brand Designer",
    description:
      "Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.",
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
      name: "Independent Art Director, AI Designer & Brand Designer",
      description: "Creating visual identities, campaign imagery, and brand worlds",
    },
    sameAs: [
      "https://www.instagram.com/maaritealnstuff",
      "https://x.com/maritfuckinteal",
      "https://www.linkedin.com/in/maryam-talebi-nia-a0079875",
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
      "Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.",
    author: { "@id": `${SITE_URL}/#person` },

  }
}

export function generateProfilePageSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${SITE_URL}/#profile`,
    url: SITE_URL,
    name: "Maariteal | Art Director, AI Designer & Brand Designer",
    description:
      "Independent art director, AI designer, and brand designer creating distinctive visual identities, campaign imagery, and brand worlds.",
    mainEntity: { "@id": `${SITE_URL}/#person` },
    author: { "@id": `${SITE_URL}/#person` },

    isPartOf: { "@id": `${SITE_URL}/#website` },
  }
}

export function generateArticleSchema(post: Post & { images: { image_url: string }[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${SITE_URL}${projectURL(post)}#work`,
    name: post.meta_title || post.title,
    headline: post.meta_title || post.title,
    description: searchDescription(post.meta_description, post.excerpt, post.content, post.title),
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
    url: `${SITE_URL}${projectURL(post)}`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}${projectURL(post)}`,
    },
    keywords: post.meta_keywords || undefined,
    inLanguage: post.seo_language || "en",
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
        item: `${SITE_URL}${projectURL(post)}`,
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
