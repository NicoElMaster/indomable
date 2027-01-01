// Estado de ánimo de Kihap y datos para el widget de Android.
import { dayItems, computeStats, proteinOf, kcalOf } from './rules.js'
import { getWorkout } from './plan.js'
import { addDays } from './dates.js'
import { QUOTES } from './quotes.js'
import { virtueOf } from './virtues.js'

/** Qué cara pone Kihap y qué te dice, según la hora y lo que llevas. */
export function mascotState({ items, hour, plan, brokeYesterday }) {
  const total = items.length
  const done = items.filter((i) => i.done).length
  const pending = items.filter((i) => !i.done)
  const pct = done / total
  if (!pending.length) return { mood: 'celebrate', msg: '¡Día perfecto! Eres indomable 🔥' }
  if (hour < 5) return { mood: 'sleep', msg: 'A descansar. Mañana seguimos' }
  if (brokeYesterday && done === 0) return { mood: 'sad', msg: 'Ayer se rompió la racha. Hoy empezamos otra 💪' }
  if (hour >= 21) return { mood: 'worried', msg: `¡Se acaba el día! Te faltan ${pending.length}` }
  if (hour < 11 && done === 0) {
    return plan?.required ? { mood: 'kick', msg: `Hoy toca: ${plan.short}` } : { mood: 'happy', msg: '¡Buenos días! Empieza con un vaso de agua' }
  }
  if (pct >= 0.6) return { mood: 'fire', msg: `¡Vas en ${Math.round(pct * 100)}%! No pares` }
  const water = items.find((i) => i.id === 'water')
  if (water && !water.done && hour >= 13) return { mood: 'drink', msg: `Toma agua: te faltan ${water.short.replace(' de agua', '')}` }
  if (plan?.kind === 'rest') return { mood: 'happy', msg: 'Hoy es de descanso: recupera y estira' }
  return { mood: 'happy', msg: `Te faltan ${pending.length}. Una a la vez` }
}

export function brokeYesterday(stats, days, s, key) {
  const y = addDays(key, -1)
  if (!days[y] || stats.streaks.perfect.cur > 0 || stats.streaks.perfect.best === 0) return false
  return stats.score(y) < 1 && !stats.streaks.perfect.saved.includes(y)
}

/** Foto del día para el widget (se guarda en widget_state). */
export function buildSnapshot(days, s, key, hour) {
  const day = days[key] || {}
  const items = dayItems(day, s, key)
  const stats = computeStats(days, s, key)
  const pending = items.filter((i) => !i.done)
  const plan = getWorkout(key, s)
  const m = mascotState({ items, hour, plan, brokeYesterday: brokeYesterday(stats, days, s, key) })
  const p = stats.streaks.perfect
  // frase corta del día para el widget
  const shorts = QUOTES.filter((q) => q.t.length <= 75)
  const [y, mo, dd] = key.split('-').map(Number)
  const quote = shorts[(Math.floor(Date.UTC(y, mo - 1, dd) / 864e5) * 7919) % shorts.length]
  const virtue = virtueOf(key)
  return {
    v: 2,
    date: key,
    name: s.name || '',
    perfect: pending.length === 0,
    pendingIcons: pending.slice(0, 4).map((i) => `${i.emoji} ${i.tiny}`),
    quote: { t: quote.t, a: quote.a },
    virtue: `${virtue.emoji} ${virtue.name}`,
    streak: p.cur,
    shields: p.shields,
    done: items.length - pending.length,
    total: items.length,
    pending: pending.slice(0, 3).map((i) => i.short),
    mood: m.mood,
    msg: m.msg,
    water: day.water || 0,
    waterGoal: s.waterGoal,
    protein: proteinOf(day),
    kcal: kcalOf(day),
    kcalGoal: s.kcalGoal,
    proteinGoal: s.proteinGoal,
    level: stats.level.level,
    coins: stats.coins,
    nofap: stats.streaks.nofap.cur,
    // si el día termina así, ¿con qué racha amanece mañana?
    nextStreak: pending.length === 0 || p.shields > 0 ? p.cur : 0,
    nextTotal: dayItems({}, s, addDays(key, 1)).length,
    updatedAt: new Date().toISOString(),
  }
}
