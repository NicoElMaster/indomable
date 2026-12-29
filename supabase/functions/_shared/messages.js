// Arma el recordatorio que se envía a cierta hora (o null si no toca enviar nada).
import { dayItems, computeStats, fmtL } from './rules.js'
import { getWorkout } from './plan.js'
import { diffDays, weekday } from './dates.js'
import { quoteOfDay, randomQuote } from './quotes.js'

const list = (arr) => arr.slice(0, 4).map((i) => i.short).join(' · ') + (arr.length > 4 ? ` y ${arr.length - 4} más` : '')

export function buildMessage(settings, days, key, hour) {
  const r = settings.reminders
  if (!r.enabled || hour < r.start || hour > r.end) return null
  const isFirst = hour === r.start
  const isLast = hour === r.end
  if (!isFirst && !isLast && (hour - r.start) % r.every !== 0) return null

  const day = days[key] || {}
  const pending = dayItems(day, settings, key).filter((i) => !i.done)
  const streak = computeStats(days, settings, key).streaks.perfect.cur
  const started = key >= settings.challengeStart

  if (isFirst) {
    const plan = getWorkout(key, settings)
    const q = quoteOfDay(key)
    const parts = []
    if (plan) parts.push(plan.kind === 'rest' ? '😴 Hoy toca descanso' : `🥋 Hoy: ${plan.short}`)
    if (weekday(key) === 1) parts.push('⚖️ Es lunes: pésate en ayunas')
    parts.push(`“${q.t}” — ${q.a}`)
    return {
      title: started ? `☀️ Día ${diffDays(settings.challengeStart, key) + 1} · racha ${streak} 🔥` : '☀️ A ganar el día',
      body: parts.join('\n'),
      pending: pending.length,
      tag: 'morning',
    }
  }

  if (!pending.length) return null // todo cumplido: no molestar

  if (isLast) {
    return {
      title: '🌙 Cierre del día',
      body: `Antes de dormir: ${list(pending)}.${streak ? ` No rompas tu racha de ${streak} días.` : ' Hoy puede ser el día 1.'}`,
      pending: pending.length,
      tag: 'night',
    }
  }

  const tasks = pending.filter((i) => !i.checkin)
  const q = randomQuote()
  return {
    title: `⏳ Te ${pending.length === 1 ? 'falta 1 cosa' : `faltan ${pending.length} cosas`}`,
    body: `${list(tasks.length ? tasks : pending)}\n💧 Llevas ${fmtL(day.water || 0)} de ${fmtL(settings.waterGoal)}\n“${q.t}”`,
    pending: pending.length,
    tag: 'nudge',
  }
}
