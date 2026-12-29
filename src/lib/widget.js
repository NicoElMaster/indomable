// Conexión con la app mini del widget de Android.
import { supabase } from './supabase'

export const WIDGET_APK = import.meta.env.VITE_WIDGET_APK_URL || 'https://github.com/NicoElMaster/indomable/releases/latest/download/indomable-widget.apk'

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** Crea un código secreto para el widget y guarda solo su huella (hash) en la nube. */
export async function connectWidget(userId) {
  const token = hex(crypto.getRandomValues(new Uint8Array(24)))
  const hash = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))
  const { error } = await supabase.from('widget_state').upsert({ user_id: userId, token_hash: hash }, { onConflict: 'user_id' })
  if (error) throw error
  return token
}

export const widgetIntent = (token) =>
  `intent://connect?t=${token}#Intent;scheme=indomable;package=app.indomable.widget;S.browser_fallback_url=${encodeURIComponent(WIDGET_APK)};end`

export async function pushSnapshot(userId, data) {
  await supabase.from('widget_state').upsert({ user_id: userId, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
}
