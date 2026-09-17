"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { ImageLightbox } from "./image-lightbox"

export function ProjectImageSlider({ images, title, imageAlts = {} }: { images: string[]; title: string; imageAlts?: Record<string, string> }) {
  const items = useMemo(() => [...new Set(images.filter(Boolean))], [images])
  const strip = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [edges, setEdges] = useState({ start: true, end: true, overflow: false })
  const [errors, setErrors] = useState<Record<string, boolean>>({})

  const updateEdges = () => {
    const el = strip.current
    if (!el) return
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2, overflow: el.scrollWidth > el.clientWidth + 2 })
  }
  useEffect(() => {
    const el = strip.current
    if (!el) return
    const observer = new ResizeObserver(updateEdges)
    observer.observe(el)
    updateEdges()
    return () => observer.disconnect()
  }, [items])

  const move = (direction: number) => {
    const el = strip.current
    if (!el) return
    const width = el.firstElementChild?.getBoundingClientRect().width || el.clientWidth
    el.scrollBy({ left: direction * (width + 12), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  if (!items.length) return null
  return (
    <section aria-label="Project images" className="mx-auto w-full max-w-[1280px]">
      <div className="relative">
      <div ref={strip} data-project-slider onScroll={updateEdges}
        className={`flex gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory ${items.length <= 3 ? 'md:justify-center' : ''} ${items.length === 1 ? 'justify-center' : ''}`}
        tabIndex={0} aria-label="Browse project images"
        onKeyDown={(event) => {
          if (open) return
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault()
            move(event.key === 'ArrowRight' ? 1 : -1)
          }
        }}>
        {items.map((src, index) => (
          <button key={src} type="button" disabled={errors[src]}
            className="relative w-[85%] flex-none md:w-[calc((100%-24px)/3)] snap-start overflow-hidden bg-ink/[0.035] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            style={{ aspectRatio: "853 / 1280" }}
            aria-label={`Open image ${index + 1} of ${items.length}: ${title}`}
            onClick={(event) => { opener.current = event.currentTarget; setCurrentIndex(index); setOpen(true) }}>
            {errors[src] ? <span className="p-4 text-sm">Image unavailable</span> :
              <Image src={src} alt={imageAlts[src] || `${title}, image ${index + 1}`} fill
                sizes="(max-width: 767px) calc(85vw - 20.4px), (max-width: 1336px) calc((100vw - 80px) / 3), 418.67px"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="object-contain object-center"
                onError={() => setErrors(previous => ({ ...previous, [src]: true }))} />}
          </button>
        ))}
      </div>
      {edges.overflow && <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-2 md:px-3" data-slider-controls>
        <button type="button" aria-label="Previous images" disabled={edges.start} onClick={() => move(-1)} className="pointer-events-auto h-11 w-11 border-0 bg-transparent text-white mix-blend-difference text-lg font-light opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 disabled:opacity-15 disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">←</button>
        <button type="button" aria-label="Next images" disabled={edges.end} onClick={() => move(1)} className="pointer-events-auto h-11 w-11 border-0 bg-transparent text-white mix-blend-difference text-lg font-light opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 disabled:opacity-15 disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">→</button>
      </div>}
      </div>
      <div className="mt-3 flex min-h-11 items-center justify-between gap-4 text-sm text-ink/70">
        <p>{items.length} {items.length === 1 ? 'image' : 'images'} · Select to view full size</p>
      </div>
      {open && <ImageLightbox images={items} imageAlts={imageAlts} currentIndex={currentIndex} onNavigate={setCurrentIndex}
        onClose={() => { setOpen(false); opener.current?.focus() }} />}
    </section>
  )
}
