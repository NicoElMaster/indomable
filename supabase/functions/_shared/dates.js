// Utilidades de fecha basadas en claves "YYYY-MM-DD" (hora local).
export const pad = (n) => String(n).padStart(2, '0')
export const toKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const addDays = (k, n) => {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}
export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000)
export const weekday = (k) => fromKey(k).getDay()
export const todayKey = () => toKey(new Date())

/** Fecha y hora locales en una zona horaria (sirve en el servidor). */
export function zonedNow(timeZone, date = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  })
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]))
  return { key: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
/** "Martes, 29 de diciembre" */
export const longDate = (k) => cap(fromKey(k).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }))
export const shortDate = (k) => cap(fromKey(k).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }))
