export function CMSContentGuide() {
  return (
    <section style={{ margin: '24px 0', padding: 24, border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
      <h2>Create and manage content</h2>
      <p>Start with a title and body. Add images when you need them, then make the content visible when ready.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <a href="/cms/collections/cms-projects/create">Add a project →</a>
        <a href="/cms/collections/blog-posts/create">Write a blog post →</a>
        <a href="/cms/collections/pages/create">Add a page →</a>
        <a href="/cms/collections/cms-media/create">Upload an image →</a>
        <a href="/" target="_blank" rel="noreferrer">View website ↗</a>
      </div>
      <p><strong>Projects:</strong> use Content for the story, Media for thumbnails, videos and galleries, and SEO for search previews.</p>
      <p><strong>Blog posts:</strong> add a title and body, then publish when ready. No image is needed. Published posts appear at <a href="/blog">/blog</a>.</p>
      <p><strong>Pages:</strong> choose a project or parent page in the sidebar to create a subpage. Website links are generated automatically; expand Customize link to change one.</p>
    </section>
  )
}
