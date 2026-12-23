// Buy and sell: drones, payloads, batteries and spares between pilots.
// Hidden behind the 'marketplace_enabled' setting; admins see it in preview while it is off.
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useFeature } from '../lib/settings'
import { payments, supabase, type Tables } from '../lib/supabase'
import { fmtDate, rand } from '../lib/format'
import { Alert, Badge, Button, ButtonLink, Card, Empty, Field, Input, Loading, PageTitle, PageHero, Select, Textarea, btnBase, btnVariants, cx } from '../components/ui'

type Listing = Tables<'listings'>
type Enquiry = Tables<'listing_enquiries'> & { buyer: { full_name: string } | null }
export const MARKET_CATS = ['Drones', 'Cameras and payloads', 'Batteries and chargers', 'Spares and accessories', 'Docks and ground stations', 'Software and licences', 'Other'] as const
const CONDITIONS = ['New', 'Like new', 'Used - good', 'Used - fair', 'For parts'] as const

// Shop listings can use the shop's own product image, stored as a full https address.
export const photoUrl = (path: string) => (path.startsWith('https://') ? path : supabase.storage.from('listings').getPublicUrl(path).data.publicUrl)
export const listingPrice = (l: Pick<Listing, 'price_cents'>) => (l.price_cents == null ? 'Price on request' : rand(l.price_cents))
const shopName = (l: Pick<Listing, 'shop_name'>) => l.shop_name || 'the shop'

function PreviewBanner() {
  const { profile } = useAuth()
  const on = useFeature('marketplace_enabled')
  if (on || profile?.role !== 'admin') return null
  return <div className="mb-5"><Alert kind="warn"><b>Preview only.</b> Buy and sell is switched off, so only admins can see this. Switch it on in Admin &gt; Settings when you are ready.</Alert></div>
}

/** Shows children only when the marketplace is on, or to admins. */
function MarketGate({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  const [allowed, setAllowed] = useState<boolean | null>(null)
  useEffect(() => { supabase.rpc('can_use_marketplace').then(({ data }) => setAllowed(!!data)) }, [profile])
  if (loading || allowed === null) return <Loading />
  if (!allowed) return <Empty>Buy and sell is coming soon.</Empty>
  return <><PreviewBanner />{children}</>
}

function statusBadge(s: string) {
  if (s === 'active') return null
  const tone = s === 'sold' ? 'red' : s === 'reserved' ? 'amber' : 'slate'
  return <Badge tone={tone}>{s === 'removed' ? 'removed by Pilot File' : s}</Badge>
}

export default function Market() {
  return <MarketGate><MarketList /></MarketGate>
}

function MarketList() {
  const { session } = useAuth()
  const [rows, setRows] = useState<Listing[] | null>(null)
  const [view, setView] = useState<'all' | 'mine'>('all')
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'new' | 'low' | 'high'>('new')

  useEffect(() => {
    let qy = supabase.from('listings').select('*')
    qy = view === 'mine' && session ? qy.eq('seller_id', session.user.id) : qy.in('status', ['active', 'reserved'])
    qy = sort === 'new' ? qy.order('created_at', { ascending: false }) : qy.order('price_cents', { ascending: sort === 'low', nullsFirst: false })
    qy.then(({ data }) => setRows(data ?? []))
  }, [view, sort, session])

  const shown = (rows ?? []).filter((l) => (!cat || l.category === cat)
    && (!q || `${l.title} ${l.brand ?? ''} ${l.model ?? ''} ${l.location}`.toLowerCase().includes(q.toLowerCase())))

  return (
    <>
      <PageHero eyebrow="New and pre-owned gear" title="Buy and sell" sub="Drones, cameras, batteries, spares and docks from pilots around South Africa, and new aircraft from the Drone Air shop."
        action={<ButtonLink to={session ? '/market/new' : '/login?next=/market/new'} variant="accent">+ Sell an item</ButtonLink>} />
      {session && (
        <div className="mb-5 flex flex-wrap gap-2">
          {([['all', 'For sale'], ['mine', 'My listings']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={cx('rounded-lg px-4 py-2 text-sm font-semibold', view === k ? 'bg-navy-900 text-white' : 'bg-white ring-1 ring-slate-300')}>{l}</button>
          ))}
        </div>
      )}
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px_180px]">
        <Input placeholder="Search make, model or town" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{MARKET_CATS.map((c) => <option key={c}>{c}</option>)}</Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="new">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></Select>
      </div>
      {!rows ? <Loading /> : shown.length === 0 ? <Empty>{view === 'mine' ? "You haven't listed anything yet." : 'Nothing listed here yet.'}</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((l) => (
            <Link key={l.id} to={`/market/${l.id}`}>
              <Card className="h-full overflow-hidden !p-0 transition hover:ring-navy-600">
                <div className="aspect-[4/3] bg-slate-100">
                  {l.photos[0]
                    ? <img src={photoUrl(l.photos[0])} alt={l.title} loading="lazy" className="h-full w-full object-cover" />
                    : <div className="flex h-full items-center justify-center text-sm text-slate-400">No photo</div>}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-navy-900">{l.title}</p>
                    {statusBadge(l.status)}
                  </div>
                  <p className="mt-1 text-lg font-bold text-navy-900">{listingPrice(l)}{l.negotiable && <span className="ml-1 text-xs font-normal text-slate-500">or nearest offer</span>}</p>
                  <p className="text-sm text-slate-600">{l.condition} · {l.location}</p>
                  {l.shop_url && <p className="mt-2"><Badge tone="blue">Sold by {shopName(l)}</Badge></p>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
      <SafetyNote />
    </>
  )
}

function SafetyNote() {
  return (
    <p className="mt-8 text-xs text-slate-500">
      Pilot File lets pilots list items; the sale is between buyer and seller. Meet in a safe public place, test the item before you pay,
      check the serial number and never pay a deposit for an item you have not seen. Remember to update the aircraft registration with SACAA when a registered drone changes hands.
      See the <Link to="/terms-of-use" className="underline">terms of use</Link>.
    </p>
  )
}

// ---------------------------------------------------------------- detail
export function MarketDetail() {
  return <MarketGate><ListingView /></MarketGate>
}

function ListingView() {
  const { id } = useParams()
  const { session, profile } = useAuth()
  const nav = useNavigate()
  const [l, setL] = useState<Listing | null | undefined>()
  const [seller, setSeller] = useState<{ first_name: string; region: string | null; member_since: string; verified_pilot: boolean } | null>(null)
  const [contact, setContact] = useState<{ full_name: string; email: string; phone: string | null } | null>(null)
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [photo, setPhoto] = useState(0)
  const [msg, setMsg] = useState('')
  const [phone, setPhone] = useState('')
  const [offer, setOffer] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [reported, setReported] = useState(false)

  const mine = !!session && l?.seller_id === session.user.id

  async function load() {
    const { data } = await supabase.from('listings').select('*').eq('id', id!).maybeSingle()
    setL(data)
    if (!data) return
    supabase.rpc('listing_seller', { p_listing: id! }).then(({ data: s }) => setSeller(s?.[0] ?? null))
    if (session) {
      supabase.from('listing_enquiries').select('*, buyer:profiles(full_name)').eq('listing_id', id!).order('created_at', { ascending: false })
        .then(({ data: q }) => setEnquiries((q ?? []) as Enquiry[]))
      supabase.rpc('listing_contact', { p_listing: id! }).then(({ data: c }) => setContact(c?.[0] ?? null))
    }
  }
  useEffect(() => {
    load()
    if (id && session) supabase.rpc('count_listing_view', { p_listing: id })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, session])

  if (l === undefined) return <Loading />
  if (!l) return <Empty>This listing is not available.</Empty>

  async function enquire(e: FormEvent) {
    e.preventDefault()
    if (!session) { nav(`/login?next=/market/${id}`); return }
    setErr(''); setBusy(true)
    const enquiryId = crypto.randomUUID()
    const offer_cents = offer ? Math.round(Number(offer) * 100) : null
    const { error } = await supabase.from('listing_enquiries').insert({ id: enquiryId, listing_id: l!.id, message: msg, phone: phone || null, offer_cents })
    setBusy(false)
    if (error) return setErr(error.message)
    payments({ action: 'listing-enquiry', enquiry_id: enquiryId }).catch(() => undefined)
    setMsg(''); setOffer(''); load()
  }

  async function setStatus(status: string) {
    const { error } = await supabase.from('listings').update({ status }).eq('id', l!.id)
    if (error) setErr(error.message); else load()
  }

  async function report() {
    const reason = prompt('What is wrong with this listing?')
    if (!reason) return
    await supabase.from('listing_reports').insert({ listing_id: l!.id, reason })
    setReported(true)
  }

  const myEnquiry = enquiries.find((q) => q.buyer_id === session?.user.id)

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/market" className="text-sm text-navy-600">← Buy and sell</Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
            {l.photos.length
              ? <img src={photoUrl(l.photos[photo])} alt={l.title} className="h-full w-full object-contain" />
              : <div className="flex h-full items-center justify-center text-slate-400">No photos</div>}
          </div>
          {l.photos.length > 1 && (
            <div className="mt-2 flex gap-2 overflow-x-auto">
              {l.photos.map((p, i) => (
                <button key={p} onClick={() => setPhoto(i)} className={cx('h-16 w-20 shrink-0 overflow-hidden rounded-lg ring-2', i === photo ? 'ring-navy-600' : 'ring-transparent')}>
                  <img src={photoUrl(p)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <Card className="mt-4">
            <h2 className="mb-2 font-bold text-navy-900">Description</h2>
            <p className="whitespace-pre-line text-sm text-slate-700">{l.description || 'No description.'}</p>
            {l.includes && <><h3 className="mt-4 font-semibold text-navy-900">What's included</h3><p className="whitespace-pre-line text-sm text-slate-700">{l.includes}</p></>}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap items-center gap-2"><Badge tone="blue">{l.category}</Badge>{statusBadge(l.status)}</div>
            <h1 className="mt-2 text-2xl font-extrabold text-navy-900">{l.title}</h1>
            <p className="mt-1 text-2xl font-bold text-navy-900">{listingPrice(l)}</p>
            {l.negotiable && <p className="text-sm text-slate-500">Open to offers</p>}
            <dl className="mt-4 grid grid-cols-[110px_1fr] gap-y-1 text-sm">
              {l.brand && <><dt className="text-slate-500">Make</dt><dd>{l.brand}</dd></>}
              {l.model && <><dt className="text-slate-500">Model</dt><dd>{l.model}</dd></>}
              <dt className="text-slate-500">Condition</dt><dd>{l.condition}</dd>
              {l.flight_hours != null && <><dt className="text-slate-500">Flight hours</dt><dd>{l.flight_hours}</dd></>}
              {l.serial_number && <><dt className="text-slate-500">Serial number</dt><dd>{l.serial_number}</dd></>}
              <dt className="text-slate-500">Location</dt><dd>{l.location}</dd>
              <dt className="text-slate-500">Listed</dt><dd>{fmtDate(l.created_at)}{mine && ` · ${l.views} views`}</dd>
            </dl>
          </Card>

          {l.shop_url && (
            <Card>
              <p className="text-sm text-slate-500">Sold by</p>
              <p className="font-semibold text-navy-900">{l.shop_name || 'Online shop'}</p>
              <p className="mt-1 text-sm text-slate-600">{l.price_cents == null
                ? 'Add it to your quote list in the shop and the team will send you a price.'
                : 'You order and pay in the shop.'}</p>
              {(l.status === 'active' || l.status === 'reserved') && (
                <a href={l.shop_url} target="_blank" rel="noopener" className={cx(btnBase, btnVariants.accent, 'mt-4 w-full')}>
                  {l.price_cents == null ? 'Get a quote' : 'Buy'} from {shopName(l)}
                </a>
              )}
            </Card>
          )}

          {seller && !mine && !l.shop_url && (
            <Card>
              <p className="text-sm text-slate-500">Seller</p>
              <p className="font-semibold text-navy-900">{seller.first_name}{seller.region && ` · ${seller.region}`}</p>
              <p className="text-xs text-slate-500">Member since {fmtDate(seller.member_since)}</p>
              {seller.verified_pilot && <div className="mt-2"><Badge tone="green">Verified pilot qualifications</Badge></div>}
            </Card>
          )}

          {mine ? (
            <Card>
              <h2 className="mb-3 font-bold text-navy-900">Manage your listing</h2>
              {l.status === 'removed' ? <Alert kind="error">Pilot File removed this listing. Contact us if you think this is a mistake.</Alert> : (
                <div className="flex flex-wrap gap-2">
                  <ButtonLink to={`/market/${l.id}/edit`} variant="secondary">Edit</ButtonLink>
                  {l.status !== 'active' && <Button variant="secondary" onClick={() => setStatus('active')}>Mark available</Button>}
                  {l.status === 'active' && <Button variant="secondary" onClick={() => setStatus('reserved')}>Mark reserved</Button>}
                  {l.status !== 'sold' && <Button onClick={() => setStatus('sold')}>Mark sold</Button>}
                  {l.status !== 'withdrawn' && <Button variant="ghost" onClick={() => setStatus('withdrawn')}>Withdraw</Button>}
                </div>
              )}
              {!l.shop_url && <h3 className="mb-2 mt-5 font-semibold text-navy-900">Enquiries ({enquiries.length})</h3>}
              {l.shop_url ? null : enquiries.length === 0 ? <p className="text-sm text-slate-500">No enquiries yet. We email you when someone is interested.</p> : (
                <ul className="space-y-3">
                  {enquiries.map((q) => (
                    <li key={q.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                      <p className="font-semibold">{q.buyer?.full_name || 'Buyer'} · {fmtDate(q.created_at)}{q.offer_cents != null && ` · offer ${rand(q.offer_cents)}`}</p>
                      <p className="mt-1 whitespace-pre-line text-slate-700">{q.message}</p>
                      {q.phone && <p className="mt-1 text-slate-500">Phone: {q.phone}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : !l.shop_url && (l.status === 'active' || l.status === 'reserved') && (
            <Card>
              {contact ? (
                <>
                  <h2 className="mb-2 font-bold text-navy-900">Seller contact</h2>
                  <p className="text-sm">{contact.full_name}<br /><a className="text-navy-600" href={`mailto:${contact.email}`}>{contact.email}</a>{contact.phone && <><br /><a className="text-navy-600" href={`tel:${contact.phone}`}>{contact.phone}</a></>}</p>
                  {myEnquiry && <p className="mt-3 text-xs text-slate-500">You sent an enquiry on {fmtDate(myEnquiry.created_at)}. The seller has your details too.</p>}
                </>
              ) : (
                <form onSubmit={enquire} className="space-y-3">
                  <h2 className="font-bold text-navy-900">Interested?</h2>
                  <Field label="Message to the seller"><Textarea required rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Is it still available? Can I see it this week?" /></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Your phone (optional)"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
                    {l.negotiable && <Field label="Your offer in R (optional)"><Input inputMode="decimal" value={offer} onChange={(e) => setOffer(e.target.value)} /></Field>}
                  </div>
                  {err && <Alert kind="error">{err}</Alert>}
                  <Button type="submit" busy={busy} className="w-full">{session ? 'Send enquiry' : 'Sign in to contact the seller'}</Button>
                  <p className="text-xs text-slate-500">After you send it you see the seller's contact details and they get yours.</p>
                </form>
              )}
            </Card>
          )}
          {!mine && session && profile?.role !== 'admin' && (
            <button className="text-xs text-slate-500 underline" onClick={report} disabled={reported}>{reported ? 'Thanks, we will look at it' : 'Report this listing'}</button>
          )}
        </div>
      </div>
      {!l.shop_url && <SafetyNote />}
    </div>
  )
}

// ---------------------------------------------------------------- create and edit
export function MarketEdit() {
  return <MarketGate><ListingForm /></MarketGate>
}

const blank = {
  title: '', category: 'Drones', brand: '', model: '', condition: 'Used - good', price: '', negotiable: false, location: '',
  description: '', includes: '', flight_hours: '', serial_number: '', shop_name: '', shop_url: '',
}

function ListingForm() {
  const { id } = useParams()
  const { session, profile } = useAuth()
  const nav = useNavigate()
  const isAdmin = profile?.role === 'admin'
  const [f, setF] = useState(blank)
  const [photos, setPhotos] = useState<string[]>([])
  const [declared, setDeclared] = useState(!!id)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')
  const [loaded, setLoaded] = useState(!id)

  useEffect(() => {
    if (!id) { setF((x) => ({ ...x, location: profile?.region ?? '' })); return }
    supabase.from('listings').select('*').eq('id', id).maybeSingle().then(({ data: l }) => {
      if (l) {
        setF({
          title: l.title, category: l.category, brand: l.brand ?? '', model: l.model ?? '', condition: l.condition,
          price: l.price_cents == null ? '' : String(l.price_cents / 100), negotiable: l.negotiable, location: l.location, description: l.description,
          includes: l.includes ?? '', flight_hours: l.flight_hours != null ? String(l.flight_hours) : '', serial_number: l.serial_number ?? '',
          shop_name: l.shop_name ?? '', shop_url: l.shop_url ?? '',
        })
        setPhotos(l.photos)
      }
      setLoaded(true)
    })
  }, [id, profile?.region])

  async function addPhotos(files: FileList | null) {
    if (!files || !session) return
    setUploading(true); setErr('')
    const added: string[] = []
    for (const file of [...files].slice(0, 8 - photos.length)) {
      if (file.size > 8 * 1024 * 1024) { setErr(`${file.name} is bigger than 8 MB.`); continue }
      const path = `${session.user.id}/${crypto.randomUUID()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`
      const { error } = await supabase.storage.from('listings').upload(path, file, { contentType: file.type })
      if (error) { setErr(error.message); break }
      added.push(path)
    }
    setPhotos((p) => [...p, ...added])
    setUploading(false)
  }

  function move(i: number, d: number) {
    setPhotos((p) => { const n = [...p]; const j = i + d; if (j < 0 || j >= n.length) return p; [n[i], n[j]] = [n[j], n[i]]; return n })
  }

  async function save(e: FormEvent) {
    e.preventDefault(); setErr('')
    const onRequest = !!f.shop_url && !f.price.trim()
    const price_cents = onRequest ? null : Math.round(Number(f.price) * 100)
    if (price_cents != null && (!Number.isFinite(price_cents) || price_cents < 0)) return setErr('Enter a valid price.')
    if (!declared) return setErr('Please confirm the declaration.')
    setBusy(true)
    const row = {
      title: f.title, category: f.category, brand: f.brand || null, model: f.model || null, condition: f.condition, price_cents,
      negotiable: f.negotiable, location: f.location, description: f.description, includes: f.includes || null,
      flight_hours: f.flight_hours ? Number(f.flight_hours) : null, serial_number: f.serial_number || null, photos,
      ...(isAdmin && { shop_name: f.shop_name.trim() || null, shop_url: f.shop_url.trim() || null }),
    }
    const res = id
      ? await supabase.from('listings').update(row).eq('id', id).select('id').single()
      : await supabase.from('listings').insert(row).select('id').single()
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    nav(`/market/${res.data.id}`)
  }

  if (!loaded) return <Loading />
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/market" className="text-sm text-navy-600">← Buy and sell</Link>
      <PageTitle title={id ? 'Edit your listing' : 'Sell an item'} sub="Free to list. Good photos and an honest description sell faster." />
      <Card>
        <form onSubmit={save} className="space-y-4">
          <Field label="Title"><Input required minLength={3} maxLength={120} value={f.title} onChange={set('title')} placeholder="DJI Mavic 3 Enterprise with 3 batteries" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category"><Select value={f.category} onChange={set('category')}>{MARKET_CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Condition"><Select value={f.condition} onChange={set('condition')}>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Make"><Input value={f.brand} onChange={set('brand')} placeholder="DJI" /></Field>
            <Field label="Model"><Input value={f.model} onChange={set('model')} /></Field>
            <Field label="Price (R)"><Input required={!f.shop_url} inputMode="decimal" value={f.price} onChange={set('price')} /></Field>
            <Field label="Location"><Input required value={f.location} onChange={set('location')} placeholder="Durban North" /></Field>
          </div>
          {isAdmin && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Shop name (admin only)"><Input value={f.shop_name} onChange={set('shop_name')} placeholder="Drone Air" /></Field>
              <Field label="Shop link (admin only)" hint="Buyers go to this page to order. Leave the price empty to show Price on request."><Input type="url" pattern="https://.*" value={f.shop_url} onChange={set('shop_url')} placeholder="https://droneair.co.za/shop/product/..." /></Field>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.negotiable} onChange={(e) => setF({ ...f, negotiable: e.target.checked })} /> Open to offers</label>
          <Field label="Description"><Textarea rows={5} value={f.description} onChange={set('description')} placeholder="Age, how it was used, any repairs or damage, why you are selling" /></Field>
          <Field label="What's included (optional)"><Textarea rows={3} value={f.includes} onChange={set('includes')} placeholder="3 batteries, charging hub, case, spare props" /></Field>
          {(f.category === 'Drones' || f.category === 'Docks and ground stations') && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Flight hours (optional)"><Input inputMode="decimal" value={f.flight_hours} onChange={set('flight_hours')} /></Field>
              <Field label="Serial number (optional)" hint="Shown on the listing so buyers can check it"><Input value={f.serial_number} onChange={set('serial_number')} /></Field>
            </div>
          )}

          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">Photos (up to 8, first one is the cover)</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((p, i) => (
                <div key={p} className="relative aspect-square overflow-hidden rounded-lg bg-slate-100">
                  <img src={photoUrl(p)} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 px-1 text-xs text-white">
                    <button type="button" onClick={() => move(i, -1)} aria-label="Move left">◀</button>
                    <button type="button" onClick={() => setPhotos(photos.filter((x) => x !== p))}>Remove</button>
                    <button type="button" onClick={() => move(i, 1)} aria-label="Move right">▶</button>
                  </div>
                </div>
              ))}
              {photos.length < 8 && (
                <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:bg-slate-50">
                  {uploading ? 'Uploading…' : '+ Add photos'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
                </label>
              )}
            </div>
          </div>

          <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm">
            <input type="checkbox" className="mt-1" checked={declared} onChange={(e) => setDeclared(e.target.checked)} />
            <span>I own this item or may sell it, it is not stolen or under finance, and the description and photos are honest. I will update the SACAA aircraft registration if I sell a registered drone.</span>
          </label>
          {err && <Alert kind="error">{err}</Alert>}
          <Button type="submit" busy={busy} disabled={uploading}>{id ? 'Save changes' : 'Publish listing'}</Button>
        </form>
      </Card>
    </div>
  )
}
