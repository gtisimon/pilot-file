import { useEffect, useState } from 'react'
import { Download, Expand, X } from 'lucide-react'

export type Poster = { src: string; title: string }

// Full-screen view of one poster, with a download of the .jpg copy.
function Lightbox({ poster, onClose }: { poster: Poster; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  const file = poster.src.split('/').pop()
  return (
    <div role="dialog" aria-modal="true" aria-label={poster.title} onClick={onClose}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-ink/90 p-4 backdrop-blur-sm">
      <img src={`${poster.src}.webp`} alt={poster.title} onClick={(e) => e.stopPropagation()}
        className="max-h-[82vh] w-auto max-w-full rounded-2xl shadow-lift" />
      <div className="flex gap-3" onClick={(e) => e.stopPropagation()}>
        <a href={`${poster.src}.jpg`} download={`Pilot File - ${file}.jpg`}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-brand px-5 text-sm font-bold text-on-accent hover:brightness-110">
          <Download size={16} />Download
        </a>
        <button type="button" onClick={onClose}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-5 text-sm font-bold text-white ring-1 ring-white/20 hover:bg-white/20">
          <X size={16} />Close
        </button>
      </div>
    </div>
  )
}

// A poster thumbnail that opens full size when tapped.
export function PosterCard({ poster, className = '' }: { poster: Poster; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`View poster: ${poster.title}`}
        className={`group relative block overflow-hidden rounded-2xl bg-navy-900 shadow-card ring-1 ring-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-lift ${className}`}>
        <img src={`${poster.src}.webp`} alt={poster.title} loading="lazy" width={1080} height={1350} className="block aspect-[4/5] h-auto w-full object-cover" />
        <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-navy-900 opacity-0 shadow-card transition group-hover:opacity-100 group-focus-visible:opacity-100">
          <Expand size={16} />
        </span>
      </button>
      {open && <Lightbox poster={poster} onClose={() => setOpen(false)} />}
    </>
  )
}
