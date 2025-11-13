import type { Post } from "./posts"

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://maariteal.com"

export function generatePersonSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Maryam Talebi Nia",
    alternateName: "Maariteal",
    url: SITE_URL,
    jobTitle: "Generative Designer",
    description: "A generative designer exploring the intersection of computational design, art, and technology",
    sameAs: [
      "https://www.instagram.com/maaritealnstuff",
      "https://x.com/maritfuckinteal",
      "https://linkedin.com/in/maryam-talebi-nia-a0079875",
      "https://www.behance.net/maariteal",
      "https://www.pinterest.com/maariteal/",
    ],
    email: "hi@maariteal.com",
  }
}

export function generateWebsiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Maryam Talebi Nia Portfolio",
    url: SITE_URL,
    description:
      "Portfolio of Maryam Talebi Nia - A generative designer exploring the intersection of computational design, art, and technology",
    author: generatePersonSchema(),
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

export function generateArticleSchema(post: Post & { images: { image_url: string }[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || undefined,
    image: post.cover_image || undefined,
    datePublished: post.created_at.toISOString(),
    dateModified: post.updated_at.toISOString(),
    author: generatePersonSchema(),
    publisher: {
      "@type": "Organization",
      name: "Maryam Talebi Nia Portfolio",
      url: SITE_URL,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/posts/${post.id}`,
    },
    keywords: post.meta_keywords || undefined,
    inLanguage: post.seo_language || "en",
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
    })),
  }
}
