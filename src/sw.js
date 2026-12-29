/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
try {
  registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))
} catch {
  // en desarrollo no existe index.html precacheado
}

// Notificaciones push enviadas por el servidor de recordatorios
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data?.text() } }
  const title = data.title || 'Indomable'
  const options = {
    body: data.body || 'Revisa lo que te falta hoy 🔥',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    tag: data.tag || 'indomable',
    renotify: true,
    vibrate: [80, 40, 80],
    data: { url: data.url || './' },
  }
  const tasks = [self.registration.showNotification(title, options)]
  if (typeof data.pending === 'number' && self.navigator.setAppBadge) {
    tasks.push(data.pending > 0 ? self.navigator.setAppBadge(data.pending) : self.navigator.clearAppBadge())
  }
  event.waitUntil(Promise.all(tasks))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if ('focus' in c) return c.focus()
      return self.clients.openWindow(url)
    }),
  )
})
