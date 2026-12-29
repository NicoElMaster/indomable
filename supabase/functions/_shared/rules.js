// Reglas del reto: qué cuenta como cumplido, rachas, XP, cinturones y logros.
// Se usa igual en la app y en el servidor de recordatorios.
import { addDays, todayKey } from './dates.js'
import { getWorkout, isWorkoutDone, PRESEASON_KEYS } from './plan.js'

export const DEFAULT_HABITS = [
  { id: 'read', name: 'Leer', detail: 'Mínimo 10 páginas', icon: 'read', active: true },
  { id: 'meditate', name: 'Meditar', detail: '10 min de respiración consciente', icon: 'meditate', active: true },
  { id: 'pray', name: 'Orar', detail: 'Un momento para agradecer y pedir fuerza', icon: 'pray', active: true },
  { id: 'sleep', name: 'Dormir 7–8 horas', detail: 'Márcalo al despertar si dormiste bien', icon: 'sleep', active: true },
  { id: 'clean', name: 'Comer limpio', detail: 'Sin azúcar añadida ni chatarra · proteína en cada comida', icon: 'clean', active: true },
  { id: 'flex', name: 'Flexibilidad 10 min', detail: 'Cadera y piernas para tus patadas', icon: 'flex', active: true },
  { id: 'gratitude', name: 'Diario de gratitud', detail: '3 cosas por las que estás agradecido', icon: 'gratitude', active: true },
]

export const DEFAULT_SETTINGS = {
  name: '',
  why: '',
  challengeStart: '2027-01-01',
  tkdStart: '2027-01-12',
  waterGoal: 3000,
  glass: 250,
  studyAiGoal: 30,
  studyEnGoal: 30,
  socialLimit: 60,
  startWeight: 70,
  goalWeight: 63,
  habits: DEFAULT_HABITS,
  reminders: { enabled: true, start: 7, end: 22, every: 2 },
  timezone: 'America/Bogota',
  _u: 0,
}

export function mergeSettings(s = {}) {
  const out = { ...DEFAULT_SETTINGS, ...s, reminders: { ...DEFAULT_SETTINGS.reminders, ...(s.reminders || {}) } }
  out.habits = Array.isArray(s.habits) && s.habits.length ? s.habits : DEFAULT_HABITS
  return out
}

export const fmtL = (ml) => `${(ml / 1000).toLocaleString('es-CO', { maximumFractionDigits: 2 })} L`

/** Lista de tareas de un día con su estado. */
export function dayItems(day = {}, s, key) {
  const items = []
  const water = day.water || 0
  items.push({ id: 'water', label: 'Agua', short: `${fmtL(Math.max(0, s.waterGoal - water))} de agua`, done: water >= s.waterGoal })
  const ai = day.studyAi || 0
  const en = day.studyEn || 0
  items.push({ id: 'studyAi', label: 'Estudio IA', short: `${Math.max(0, s.studyAiGoal - ai)} min de IA`, done: ai >= s.studyAiGoal })
  items.push({ id: 'studyEn', label: 'Inglés', short: `${Math.max(0, s.studyEnGoal - en)} min de inglés`, done: en >= s.studyEnGoal })
  const plan = getWorkout(key, s)
  if (plan?.required) items.push({ id: 'workout', label: plan.short, short: plan.short, done: isWorkoutDone(day.workout, plan) })
  for (const h of s.habits.filter((h) => h.active)) {
    items.push({ id: `h:${h.id}`, label: h.name, short: h.name, done: !!day.habits?.[h.id] })
  }
  items.push({ id: 'nofap', label: 'Check-in NoFap', short: 'Check-in NoFap', done: day.nofap === true, checkin: true })
  const socialOk = day.socialOk === true && (day.social || 0) <= s.socialLimit
  items.push({ id: 'social', label: `Redes ≤ ${s.socialLimit} min`, short: 'Check-in de redes', done: socialOk, checkin: true })
  return items
}

export function dayScore(day, s, key) {
  const it = dayItems(day, s, key)
  return it.filter((i) => i.done).length / it.length
}

// ---------- Rachas ----------
// Un predicado devuelve true (cumplido), false (fallado) o null (neutro: no cuenta ni rompe).
function runStreak(minKey, today, pred) {
  let cur = 0
  if (pred(today) === true) cur = 1
  for (let k = addDays(today, -1); k >= minKey; k = addDays(k, -1)) {
    const r = pred(k)
    if (r === false) break
    if (r === true) cur++
  }
  let best = 0
  let run = 0
  for (let k = minKey; k <= today; k = addDays(k, 1)) {
    const r = pred(k)
    if (r === true) best = Math.max(best, ++run)
    else if (r === false && k !== today) run = 0
  }
  return { cur, best: Math.max(best, cur) }
}

export const BELTS = [
  { name: 'Blanco', xp: 0, color: '#f4f4f5', ink: '#18181b' },
  { name: 'Amarillo', xp: 800, color: '#facc15', ink: '#422006' },
  { name: 'Verde', xp: 2500, color: '#22c55e', ink: '#052e16' },
  { name: 'Azul', xp: 6000, color: '#3b82f6', ink: '#ffffff' },
  { name: 'Rojo', xp: 12000, color: '#ef4444', ink: '#ffffff' },
  { name: 'Negro · 1er Dan', xp: 20000, color: '#111114', ink: '#facc15', stripe: '#d4af37' },
  { name: 'Negro · 2º Dan', xp: 32000, color: '#111114', ink: '#facc15', stripe: '#d4af37' },
  { name: 'Negro · 3er Dan', xp: 45000, color: '#111114', ink: '#facc15', stripe: '#d4af37' },
]

export function beltFor(xp) {
  let i = 0
  while (i + 1 < BELTS.length && xp >= BELTS[i + 1].xp) i++
  const cur = BELTS[i]
  const next = BELTS[i + 1] || null
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1
  return { ...cur, index: i, next, progress }
}

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🥋', name: 'Primer paso', desc: 'Tu primer día perfecto', test: (x) => x.perfectTotal >= 1 },
  { id: 's3', icon: '🔥', name: 'Encendido', desc: '3 días perfectos seguidos', test: (x) => x.streaks.perfect.best >= 3 },
  { id: 's7', icon: '⚡', name: 'Semana indomable', desc: '7 días perfectos seguidos', test: (x) => x.streaks.perfect.best >= 7 },
  { id: 's21', icon: '🔨', name: 'Hábito forjado', desc: '21 días perfectos seguidos', test: (x) => x.streaks.perfect.best >= 21 },
  { id: 's30', icon: '🗡️', name: 'Un mes de acero', desc: '30 días perfectos seguidos', test: (x) => x.streaks.perfect.best >= 30 },
  { id: 's66', icon: '🧬', name: 'Automático', desc: '66 días seguidos: ya es parte de ti', test: (x) => x.streaks.perfect.best >= 66 },
  { id: 's100', icon: '💯', name: 'Centurión', desc: '100 días perfectos seguidos', test: (x) => x.streaks.perfect.best >= 100 },
  { id: 'nf7', icon: '🛡️', name: 'Escudo de bronce', desc: '7 días NoFap', test: (x) => x.streaks.nofap.best >= 7 },
  { id: 'nf30', icon: '🛡️', name: 'Escudo de plata', desc: '30 días NoFap', test: (x) => x.streaks.nofap.best >= 30 },
  { id: 'nf90', icon: '👑', name: 'Reinicio total', desc: '90 días NoFap', test: (x) => x.streaks.nofap.best >= 90 },
  { id: 'w7', icon: '💧', name: 'Bien hidratado', desc: '7 días seguidos con la meta de agua', test: (x) => x.streaks.water.best >= 7 },
  { id: 'st10', icon: '🧠', name: 'Mente en forma', desc: '10 horas de estudio en total', test: (x) => x.totals.studyMin >= 600 },
  { id: 'st100', icon: '🎓', name: 'Erudito', desc: '100 horas de estudio en total', test: (x) => x.totals.studyMin >= 6000 },
  { id: 'pre', icon: '💪', name: 'Pre-temporada completa', desc: 'Todas las sesiones del 1 al 11 de enero', test: (x) => x.preseasonDone },
  { id: 'kg1', icon: '⚖️', name: 'Primer kilo', desc: '1 kg menos que tu peso inicial', test: (x) => x.lostKg >= 1 },
  { id: 'kg3', icon: '📉', name: 'Tres abajo', desc: '3 kg menos', test: (x) => x.lostKg >= 3 },
  { id: 'goal', icon: '🏆', name: 'En categoría', desc: 'Llegaste a tu peso meta', test: (x) => x.reachedGoal },
]

/** Todas las estadísticas a partir de los días guardados. */
export function computeStats(days, s, today = todayKey()) {
  const keys = Object.keys(days).sort()
  const started = today >= s.challengeStart
  // Antes del reto cuentan los días de prueba; desde el día 1 solo cuenta el reto.
  const minKey = started ? s.challengeStart : keys[0] || today
  const inRange = (k) => k >= minKey && k <= today
  const d = (k) => days[k]

  const scoreCache = {}
  const score = (k) => (scoreCache[k] ??= d(k) ? dayScore(d(k), s, k) : 0)

  const preds = {
    perfect: (k) => score(k) === 1,
    nofap: (k) => d(k)?.nofap === true,
    water: (k) => (d(k)?.water || 0) >= s.waterGoal,
    study: (k) => (d(k)?.studyAi || 0) >= s.studyAiGoal && (d(k)?.studyEn || 0) >= s.studyEnGoal,
    social: (k) => d(k)?.socialOk === true && (d(k)?.social || 0) <= s.socialLimit,
    workout: (k) => {
      const plan = getWorkout(k, s)
      if (!plan?.required) return null
      return isWorkoutDone(d(k)?.workout, plan)
    },
  }
  const streaks = {}
  for (const [name, p] of Object.entries(preds)) streaks[name] = runStreak(minKey, today, p)

  let xp = 0
  let perfectTotal = 0
  const totals = { studyMin: 0, aiMin: 0, enMin: 0, waterMl: 0, cleanDays: 0, sessions: 0 }
  for (const k of keys) {
    if (!inRange(k)) continue
    const day = d(k)
    const items = dayItems(day, s, k)
    const done = items.filter((i) => i.done).length
    xp += done * 10
    if (done === items.length) { xp += 50; perfectTotal++ }
    totals.aiMin += day.studyAi || 0
    totals.enMin += day.studyEn || 0
    totals.waterMl += day.water || 0
    if (day.nofap === true) totals.cleanDays++
    const plan = getWorkout(k, s)
    if (plan?.required && isWorkoutDone(day.workout, plan)) totals.sessions++
  }
  totals.studyMin = totals.aiMin + totals.enMin

  const weights = keys.filter((k) => typeof days[k]?.weight === 'number').map((k) => ({ k, w: days[k].weight }))
  const lastWeight = weights.length ? weights[weights.length - 1].w : null
  const lostKg = lastWeight != null ? +(s.startWeight - lastWeight).toFixed(1) : 0
  const reachedGoal = lastWeight != null && lastWeight <= s.goalWeight

  const preseasonDone = PRESEASON_KEYS.every((k) => {
    const plan = getWorkout(k, s)
    return !plan.required || isWorkoutDone(days[k]?.workout, plan)
  })

  const base = { streaks, xp, perfectTotal, totals, weights, lastWeight, lostKg, reachedGoal, preseasonDone }
  const achievements = ACHIEVEMENTS.map((a) => ({ ...a, unlocked: !!a.test(base) }))
  return { ...base, belt: beltFor(xp), achievements, score }
}
