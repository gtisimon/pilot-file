import { Browser } from '@capacitor/browser'
import { isApp, RETURN_ORIGIN } from './native'
import { payments } from './supabase'

/** Starts Paystack for a booking or purchase reference and sends the user to the payment page. */
export async function goToPaystack(reference: string, returnPath: string) {
  const res = await payments<{ authorization_url?: string; status?: string }>({
    action: 'start', reference, callback_url: RETURN_ORIGIN + returnPath,
  })
  if (res.authorization_url) {
    if (isApp) await Browser.open({ url: res.authorization_url })
    else window.location.href = res.authorization_url
  }
  return res
}
