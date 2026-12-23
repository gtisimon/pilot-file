// Everything that behaves differently inside the Android and iOS apps.
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { SplashScreen } from '@capacitor/splash-screen'
import { SITE_URL } from './supabase'

export const isApp = Capacitor.isNativePlatform()

/** Where links in emails and payment pages should come back to. The app's own address only works inside the app. */
export const RETURN_ORIGIN = isApp ? SITE_URL : window.location.origin

/** Opens a web page or file: in the app's browser sheet, or in a new tab on the website. */
export async function openUrl(url: string) {
  if (isApp) await Browser.open({ url })
  else window.open(url, '_blank')
}

/** Saves a text file: the share sheet in the app (Save to Files, email, WhatsApp), a download on the website. */
export async function saveTextFile(name: string, text: string, type = 'text/csv') {
  if (isApp) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    // Closing the share sheet without choosing anything counts as an error in the plugin; it isn't one for the user.
    await Share.share({ title: name, files: [uri] }).catch((e) => { if (!/cancel/i.test(String(e?.message))) throw e })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
}

/** window.print() does nothing in an app's web view, so the apps use the phone's own print dialog (which also saves PDFs). */
export async function printPage(name: string) {
  if (!isApp) return window.print()
  const { Printer } = await import('@capgo/capacitor-printer')
  await Printer.printWebView({ name })
}

/** Sets up links, the Android back button and the splash screen. Returns a clean-up function. */
export function startApp(navigate: (path: string) => void) {
  if (!isApp) return () => undefined

  // pilotfile.co.za links (Paystack, emails) that the phone hands to the app.
  const opened = CapApp.addListener('appUrlOpen', ({ url }) => {
    const u = new URL(url)
    Browser.close().catch(() => undefined)
    // Sign-in links carry their token after the #, which is only read on a full load.
    if (u.hash) window.location.href = u.pathname + u.search + u.hash
    else navigate(u.pathname + u.search)
  })

  const back = CapApp.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else CapApp.minimizeApp()
  })

  // "New tab" links: there are no tabs in an app, so show them in the browser sheet. Our own pages open from the website.
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.('a[target="_blank"]') as HTMLAnchorElement | null
    if (!a) return
    const u = new URL(a.href)
    if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'capacitor:') return
    e.preventDefault()
    e.stopPropagation()
    openUrl(u.host === window.location.host ? SITE_URL + u.pathname + u.search : u.href)
  }
  document.addEventListener('click', onClick, true)

  // White icons at the top, on the navy header (capacitor.config.ts); dark ones at the bottom, on the white tab bar.
  if (Capacitor.getPlatform() === 'android') SystemBars.setStyle({ style: SystemBarsStyle.Light, bar: SystemBarType.NavigationBar })
  SplashScreen.hide()
  return () => {
    opened.then((s) => s.remove())
    back.then((s) => s.remove())
    document.removeEventListener('click', onClick, true)
  }
}
