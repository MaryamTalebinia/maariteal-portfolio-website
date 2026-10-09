import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const page=readFileSync(new URL('../components/project-page.tsx',import.meta.url),'utf8')
test('one project slider replaces cropped hero and duplicate gallery; video remains',()=>{
 assert.match(page, /<ProjectImageSlider/)
 assert.doesNotMatch(page, /<PostHeroImage|<PostGallery/)
 assert.match(page, /<YouTubeEmbed/)
})
test('portrait slider preserves full images, deduplicates and supports lightbox navigation',()=>{
 const s=readFileSync(new URL('../components/project-image-slider.tsx',import.meta.url),'utf8')
 assert.match(s,/853 \/ 1280/)
 assert.match(s,/object-contain/)
 assert.doesNotMatch(s,/object-cover/)
 assert.match(s,/new Set/)
 assert.match(s,/overflow-x-auto/)
 assert.match(s,/snap-x/)
 assert.match(s,/onNavigate=\{setCurrentIndex\}/)
 assert.match(s,/Previous images/)
 assert.match(s,/Next images/)
})
