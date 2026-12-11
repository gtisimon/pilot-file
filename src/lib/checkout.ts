import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { payments } from './supabase'

/** Starts Paystack for a booking or purchase reference and sends the user to the payment page. */
export async function goToPaystack(reference: string, returnPath: string) {
  const native = Capacitor.isNativePlatform()
  const base = native ? (import.meta.env.VITE_SITE_URL as string) : window.location.origin
  const res = await payments<{ authorization_url?: string; status?: string }>({
    action: 'start', reference, callback_url: `${base}${returnPath}`,
  })
  if (res.authorization_url) {
    if (native) await Browser.open({ url: res.authorization_url })
    else window.location.href = res.authorization_url
  }
  return res
}
