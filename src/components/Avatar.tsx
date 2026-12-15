import { useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { cx } from './ui'

export const avatarUrl = (path: string | null | undefined) =>
  path ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : null

const initials = (name: string | null | undefined) =>
  (name ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'

const SIZES = { xs: 'h-7 w-7 text-[11px]', sm: 'h-10 w-10 text-sm', md: 'h-14 w-14 text-lg', lg: 'h-28 w-28 text-3xl' } as const

/** Round profile picture, falling back to the person's initials on navy. */
export function Avatar({ path, name, size = 'sm', className }: { path?: string | null; name?: string | null; size?: keyof typeof SIZES; className?: string }) {
  const [broken, setBroken] = useState(false)
  const url = avatarUrl(path)
  return (
    <span className={cx('inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-navy-800 font-display font-bold tracking-wide text-white ring-2 ring-white', SIZES[size], className)}>
      {url && !broken
        ? <img src={url} alt={name ? `${name}'s profile picture` : 'Profile picture'} className="h-full w-full object-cover" loading="lazy" onError={() => setBroken(true)} />
        : <span aria-hidden>{initials(name)}</span>}
    </span>
  )
}

/** Centre-crop to a square and scale down to 512 px JPEG, so phone photos upload fast and look sharp. */
async function squareJpeg(file: File, size = 512): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error("Couldn't read that photo. Please try a JPG or PNG.")
  })
  const side = Math.min(bmp.width, bmp.height)
  const out = Math.min(size, side)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = out
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, out, out)
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out)
  bmp.close()
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that image.'))), 'image/jpeg', 0.88))
}

/** Profile picture with upload / change / remove controls for the signed-in user. */
export function AvatarUploader({ uid, name, path, onChange }: { uid: string; name: string; path: string | null; onChange: () => Promise<void> | void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function pick(file: File | undefined) {
    if (!file) return
    setErr('')
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) return setErr('Please choose a JPG, PNG or WebP photo.')
    if (file.size > 15 * 1024 * 1024) return setErr('That photo is over 15 MB. Please choose a smaller one.')
    setBusy(true)
    try {
      const blob = await squareJpeg(file)
      const newPath = `${uid}/${Date.now()}.jpg`
      const up = await supabase.storage.from('avatars').upload(newPath, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
      if (up.error) throw up.error
      const { error } = await supabase.from('profiles').update({ avatar_path: newPath }).eq('id', uid)
      if (error) { await supabase.storage.from('avatars').remove([newPath]); throw error }
      if (path) await supabase.storage.from('avatars').remove([path])
      await onChange()
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : 'Upload failed. Please try another photo.')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  async function remove() {
    if (!path || !window.confirm('Remove your profile picture?')) return
    setBusy(true); setErr('')
    const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', uid)
    if (error) setErr(error.message)
    else { await supabase.storage.from('avatars').remove([path]); await onChange() }
    setBusy(false)
  }

  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => input.current?.click()} disabled={busy} className="group relative rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-brand/40" title={path ? 'Change photo' : 'Add a photo'}>
        <Avatar path={path} name={name} size="lg" className="shadow-lg shadow-navy-900/20" />
        <span className={cx('absolute inset-0 flex items-center justify-center rounded-full bg-navy-950/55 text-white transition', busy ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>
          {busy ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Camera size={26} />}
        </span>
        <span className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-amber-brand text-white ring-2 ring-white"><Camera size={15} /></span>
      </button>
      <div className="min-w-0">
        <p className="font-bold text-navy-900">Profile picture</p>
        <p className="text-xs text-slate-500">A clear photo of your face helps employers and clients trust you. JPG, PNG or WebP.</p>
        <div className="mt-2 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="text-navy-600 hover:underline disabled:opacity-50">{path ? 'Change photo' : 'Upload photo'}</button>
          {path && <button type="button" disabled={busy} onClick={remove} className="inline-flex items-center gap-1 text-red-600 hover:underline disabled:opacity-50"><Trash2 size={14} />Remove</button>}
        </div>
        {err && <p className="mt-1 text-xs font-medium text-red-600">{err}</p>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  )
}
