import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Reads an on/off site setting (for example 'marketplace_enabled'). */
export function useFeature(key: string) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', key).maybeSingle()
      .then(({ data }) => setOn(data?.value === true))
  }, [key])
  return on
}

export async function setFeature(key: string, on: boolean) {
  return supabase.from('site_settings').upsert({ key, value: on, updated_at: new Date().toISOString() })
}
