import { supabase, VAPID_PUBLIC_KEY, hasCloud } from './supabase'

const b64ToBytes = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const permission = () => ('Notification' in window ? Notification.permission : 'unsupported')

export async function currentSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}

/** Pide permiso, suscribe el celular y guarda la suscripción en la nube. */
export async function enablePush(userId) {
  if (!pushSupported()) throw new Error('Este navegador no soporta notificaciones. Instala la app desde Chrome.')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('Permiso de notificaciones denegado. Actívalo en Ajustes de Android → Apps → Indomable.')
  const reg = await navigator.serviceWorker.ready
  if (!hasCloud || !VAPID_PUBLIC_KEY) return { local: true }
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) })
  const j = sub.toJSON()
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ user_id: userId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' })
  if (error) throw error
  return { local: false }
}

/** Notificación local inmediata + una desde el servidor (si está configurado). */
export async function testPush() {
  const reg = await navigator.serviceWorker.ready
  await reg.showNotification('Indomable 🔥', { body: 'Así te van a llegar los recordatorios.', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png' })
  if (hasCloud && VAPID_PUBLIC_KEY) {
    const { error } = await supabase.functions.invoke('send-reminders', { body: { test: true } })
    if (error) throw new Error('La notificación local funcionó, pero el servidor no respondió. Revisa que la función esté desplegada.')
  }
}

export function setBadge(n) {
  if (!('setAppBadge' in navigator)) return
  if (n > 0) navigator.setAppBadge(n).catch(() => {})
  else navigator.clearAppBadge().catch(() => {})
}
