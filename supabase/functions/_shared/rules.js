// Reglas del reto: qué cuenta como cumplido, rachas (con protector), niveles,
// monedas, logros y resúmenes. Se usa igual en la app y en el servidor.
import { addDays, diffDays, todayKey, weekday } from './dates.js'
import { getWorkout, isWorkoutDone, PRESEASON_KEYS } from './plan.js'
import { coinsSpent } from './shop.js'

export const DEFAULT_HABITS = [
  { id: 'read', name: 'Leer', short: 'Leer', detail: 'Mínimo 10 páginas', icon: 'read', active: true },
  { id: 'meditate', name: 'Meditar', short: 'Meditar', detail: '10 min de respiración', icon: 'meditate', active: true },
  { id: 'pray', name: 'Orar', short: 'Orar', detail: 'Agradecer y pedir fuerza', icon: 'pray', active: true },
  { id: 'sleep', name: 'Dormir 7–8 h', short: 'Dormir', detail: 'Se marca solo con el registro de sueño', icon: 'sleep', active: true },
  { id: 'clean', name: 'Comer limpio', short: 'Comer limpio', detail: 'Sin azúcar añadida ni chatarra', icon: 'clean', active: true },
  { id: 'flex', name: 'Flexibilidad 10 min', short: 'Flexibilidad', detail: 'Cadera y piernas para tus patadas', icon: 'flex', active: true },
  { id: 'gratitude', name: 'Diario de gratitud', short: 'Gratitud', detail: '3 cosas por las que agradeces', icon: 'gratitude', active: true },
]

export const DEFAULT_SETTINGS = {
  name: '',
  why: '',
  challengeStart: '2027-01-01',
  tkdStart: '2027-01-12',
  waterGoal: 3000,
  glass: 250,
  proteinGoal: 140,
  studyAiGoal: 30,
  studyEnGoal: 30,
  socialLimit: 60,
  gamesLimit: 60,
  startWeight: 70,
  goalWeight: 63,
  belt: 'rojo-negra',
  examDate: '2027-06-01',
  habits: DEFAULT_HABITS,
  reminders: { enabled: true, start: 7, end: 22, every: 2 },
  timezone: 'America/Bogota',
  sound: true,
  shop: { owned: [], equipped: {} },
  dojang: {},
  learn: {},
  events: [],
  photos: [],
  seenWeek: '',
  seenLevel: 1,
  _u: 0,
}

export function mergeSettings(s = {}) {
  const out = { ...DEFAULT_SETTINGS, ...s }
  out.reminders = { ...DEFAULT_SETTINGS.reminders, ...(s.reminders || {}) }
  out.shop = { owned: s.shop?.owned || [], equipped: s.shop?.equipped || {} }
  out.habits = Array.isArray(s.habits) && s.habits.length ? s.habits.map((h) => ({ ...(DEFAULT_HABITS.find((d) => d.id === h.id) || {}), ...h })) : DEFAULT_HABITS
  for (const k of ['events', 'photos']) out[k] = Array.isArray(s[k]) ? s[k] : []
  for (const k of ['dojang', 'learn']) out[k] = s[k] && typeof s[k] === 'object' ? s[k] : {}
  return out
}

export const fmtL = (ml) => `${(ml / 1000).toLocaleString('es-CO', { maximumFractionDigits: 2 })} L`

export function sleepHours(sl) {
  if (!sl?.bed || !sl?.wake) return null
  const [bh, bm] = sl.bed.split(':').map(Number)
  const [wh, wm] = sl.wake.split(':').map(Number)
  let m = wh * 60 + wm - (bh * 60 + bm)
  if (m <= 0) m += 1440
  return m / 60
}

const habitDone = (h, day) => (h.id === 'sleep' && day.sleep ? (sleepHours(day.sleep) || 0) >= 7 : !!day.habits?.[h.id])

/** Lista de tareas obligatorias de un día con su estado. */
export function dayItems(day = {}, s, key) {
  const items = []
  const water = day.water || 0
  items.push({ id: 'water', label: 'Agua', short: `${fmtL(Math.max(0, s.waterGoal - water))} de agua`, done: water >= s.waterGoal })
  const prot = day.protein || 0
  items.push({ id: 'protein', label: 'Proteína', short: `${Math.max(0, s.proteinGoal - prot)} g de proteína`, done: prot >= s.proteinGoal })
  const ai = day.studyAi || 0
  const en = day.studyEn || 0
  items.push({ id: 'studyAi', label: 'Estudio IA', short: `${Math.max(0, s.studyAiGoal - ai)} min de IA`, done: ai >= s.studyAiGoal })
  items.push({ id: 'studyEn', label: 'Inglés', short: `${Math.max(0, s.studyEnGoal - en)} min de inglés`, done: en >= s.studyEnGoal })
  const plan = getWorkout(key, s)
  if (plan?.required) items.push({ id: 'workout', label: plan.short, short: plan.short, done: isWorkoutDone(day.workout, plan) })
  for (const h of s.habits.filter((h) => h.active)) items.push({ id: `h:${h.id}`, label: h.name, short: h.short || h.name, done: habitDone(h, day) })
  items.push({ id: 'nofap', label: 'NoFap', short: 'Check-in NoFap', done: day.nofap === true, checkin: true })
  items.push({ id: 'social', label: 'Redes', short: 'Check-in redes', done: day.socialOk === true && (day.social || 0) <= s.socialLimit, checkin: true })
  items.push({ id: 'games', label: 'Videojuegos', short: 'Check-in videojuegos', done: day.gamesOk === true && (day.games || 0) <= s.gamesLimit, checkin: true })
  return items
}

export function dayScore(day, s, key) {
  const it = dayItems(day, s, key)
  return it.filter((i) => i.done).length / it.length
}

// ---------- Rachas ----------
// Un predicado devuelve true (cumplido), false (fallado) o null (neutro).
function runStreak(minKey, today, pred) {
  let cur = pred(today) === true ? 1 : 0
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

// Racha principal con protector: cada 7 días perfectos ganas un escudo (máx. 2)
// que salva automáticamente un día fallado.
function perfectStreak(minKey, today, isPerfect) {
  let run = 0
  let best = 0
  let shields = 0
  let since = 0
  const saved = []
  for (let k = minKey; k <= today; k = addDays(k, 1)) {
    if (isPerfect(k)) {
      best = Math.max(best, ++run)
      if (++since >= 7) {
        since = 0
        shields = Math.min(2, shields + 1)
      }
    } else if (k !== today) {
      if (shields > 0 && run > 0) {
        shields--
        saved.push(k)
      } else {
        run = 0
        since = 0
      }
    }
  }
  return { cur: run, best, shields, saved, toNext: 7 - since }
}

// ---------- Niveles ----------
export const xpForLevel = (L) => 100 * (L - 1) + 10 * (L - 1) * (L - 2)
const TITLES = [
  [1, 'Aprendiz'],
  [10, 'Guerrero'],
  [20, 'Veterano'],
  [30, 'Maestro del hábito'],
  [45, 'Leyenda indomable'],
]
export function levelFor(xp) {
  let L = 1
  while (xpForLevel(L + 1) <= xp) L++
  const base = xpForLevel(L)
  const next = xpForLevel(L + 1)
  const title = TITLES.filter(([l]) => L >= l).pop()[1]
  return { level: L, base, next, progress: (xp - base) / (next - base), title, toNext: next - xp }
}

/** XP y monedas que da un día. */
export function dayRewards(day = {}, items) {
  const done = items.filter((i) => i.done).length
  const perfect = done === items.length
  const quiz = (day.quiz?.en === true ? 1 : 0) + (day.quiz?.ai === true ? 1 : 0)
  const diary = Object.values(day.tkdLog || {}).filter(Boolean).length
  const lessons = day.lessons || 0
  const english = Math.min(3, day.english?.n || 0)
  return {
    xp: done * 10 + (perfect ? 50 : 0) + quiz * 10 + diary * 10 + lessons * 15 + english * 10,
    coins: done + (perfect ? 10 : 0) + quiz * 3 + diary * 3 + lessons * 5 + english * 3,
    perfect,
    done,
  }
}

export const mondayOf = (k) => addDays(k, -((weekday(k) + 6) % 7))

/** Resumen de una semana (lunes a domingo). */
export function weekStats(days, s, monday, today = todayKey()) {
  let sum = 0
  let n = 0
  let perfect = 0
  let study = 0
  let sessions = 0
  let clean = 0
  const scores = []
  for (let i = 0; i < 7; i++) {
    const k = addDays(monday, i)
    if (k > today) break
    const d = days[k] || {}
    const items = dayItems(d, s, k)
    const sc = items.filter((x) => x.done).length / items.length
    scores.push(sc)
    sum += sc
    n++
    if (sc === 1) perfect++
    study += (d.studyAi || 0) + (d.studyEn || 0)
    const plan = getWorkout(k, s)
    if (plan?.required && isWorkoutDone(d.workout, plan)) sessions++
    if (d.nofap === true) clean++
  }
  return { monday, avg: n ? sum / n : 0, perfect, study, sessions, clean, days: n, scores }
}

/** Tendencia de peso (kg/día) con los últimos registros. */
export function weightTrend(weights) {
  const pts = weights.slice(-12)
  if (pts.length < 2) return null
  const x0 = pts[0].k
  const xs = pts.map((p) => diffDays(x0, p.k))
  const ys = pts.map((p) => p.w)
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length
  const my = ys.reduce((a, b) => a + b, 0) / ys.length
  let num = 0
  let den = 0
  xs.forEach((x, i) => {
    num += (x - mx) * (ys[i] - my)
    den += (x - mx) ** 2
  })
  if (!den) return null
  const slope = num / den
  return { slope, last: ys[ys.length - 1], lastKey: pts[pts.length - 1].k }
}

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🥋', name: 'Primer paso', desc: 'Primer día perfecto', test: (x) => x.perfectTotal >= 1 },
  { id: 's7', icon: '⚡', name: 'Semana indomable', desc: '7 días perfectos seguidos', test: (x) => x.streaks.perfect.best >= 7 },
  { id: 's21', icon: '🔨', name: 'Hábito forjado', desc: '21 días seguidos', test: (x) => x.streaks.perfect.best >= 21 },
  { id: 's30', icon: '🗡️', name: 'Mes de acero', desc: '30 días seguidos', test: (x) => x.streaks.perfect.best >= 30 },
  { id: 's66', icon: '🧬', name: 'Automático', desc: '66 días seguidos', test: (x) => x.streaks.perfect.best >= 66 },
  { id: 's100', icon: '💯', name: 'Centurión', desc: '100 días seguidos', test: (x) => x.streaks.perfect.best >= 100 },
  { id: 'nf30', icon: '🛡️', name: 'Escudo de plata', desc: '30 días NoFap', test: (x) => x.streaks.nofap.best >= 30 },
  { id: 'nf90', icon: '👑', name: 'Reinicio total', desc: '90 días NoFap', test: (x) => x.streaks.nofap.best >= 90 },
  { id: 'w7', icon: '💧', name: 'Bien hidratado', desc: '7 días con la meta de agua', test: (x) => x.streaks.water.best >= 7 },
  { id: 'p7', icon: '🍗', name: 'Proteína al día', desc: '7 días con la meta de proteína', test: (x) => x.streaks.protein.best >= 7 },
  { id: 'g14', icon: '🎮', name: 'Control total', desc: '14 días con juegos y redes bajo control', test: (x) => x.streaks.games.best >= 14 && x.streaks.social.best >= 14 },
  { id: 'st10', icon: '🧠', name: 'Mente en forma', desc: '10 horas de estudio', test: (x) => x.totals.studyMin >= 600 },
  { id: 'st100', icon: '🎓', name: 'Erudito', desc: '100 horas de estudio', test: (x) => x.totals.studyMin >= 6000 },
  { id: 'pre', icon: '💪', name: 'Pre-temporada completa', desc: 'Todo el plan del 1 al 11 de enero', test: (x) => x.preseasonDone },
  { id: 'kg1', icon: '⚖️', name: 'Primer kilo', desc: '1 kg menos', test: (x) => x.lostKg >= 1 },
  { id: 'kg3', icon: '📉', name: 'Tres abajo', desc: '3 kg menos', test: (x) => x.lostKg >= 3 },
  { id: 'goal', icon: '🏆', name: 'En categoría', desc: 'Llegaste a tu peso meta', test: (x) => x.reachedGoal },
  { id: 'lv10', icon: '⭐', name: 'Nivel 10', desc: 'Llega al nivel 10', test: (x) => x.level.level >= 10 },
  { id: 'lv25', icon: '🌟', name: 'Nivel 25', desc: 'Llega al nivel 25', test: (x) => x.level.level >= 25 },
  { id: 'ko10', icon: '🇰🇷', name: 'Hablo dojang', desc: '10 lecciones de coreano', test: (x) => x.totals.lessons >= 10 },
  { id: 'shield', icon: '🧊', name: 'Salvado', desc: 'Un protector salvó tu racha', test: (x) => x.streaks.perfect.saved.length >= 1 },
]

/** Todas las estadísticas a partir de los días guardados. */
export function computeStats(days, s, today = todayKey()) {
  const keys = Object.keys(days).sort()
  const started = today >= s.challengeStart
  // Antes del reto cuentan los días de prueba; desde el día 1 solo cuenta el reto.
  const minKey = started ? s.challengeStart : keys[0] || today
  const inRange = (k) => k >= minKey && k <= today
  const d = (k) => days[k]
  const itemsCache = {}
  const itemsOf = (k) => (itemsCache[k] ??= dayItems(d(k) || {}, s, k))
  const score = (k) => {
    if (!d(k)) return 0
    const it = itemsOf(k)
    return it.filter((x) => x.done).length / it.length
  }

  const streaks = {
    perfect: perfectStreak(minKey, today, (k) => score(k) === 1),
    nofap: runStreak(minKey, today, (k) => d(k)?.nofap === true),
    water: runStreak(minKey, today, (k) => (d(k)?.water || 0) >= s.waterGoal),
    protein: runStreak(minKey, today, (k) => (d(k)?.protein || 0) >= s.proteinGoal),
    study: runStreak(minKey, today, (k) => (d(k)?.studyAi || 0) >= s.studyAiGoal && (d(k)?.studyEn || 0) >= s.studyEnGoal),
    social: runStreak(minKey, today, (k) => d(k)?.socialOk === true && (d(k)?.social || 0) <= s.socialLimit),
    games: runStreak(minKey, today, (k) => d(k)?.gamesOk === true && (d(k)?.games || 0) <= s.gamesLimit),
    sleep: runStreak(minKey, today, (k) => (sleepHours(d(k)?.sleep) || 0) >= 7),
    workout: runStreak(minKey, today, (k) => {
      const plan = getWorkout(k, s)
      if (!plan?.required) return null
      return isWorkoutDone(d(k)?.workout, plan)
    }),
  }

  let xp = 0
  let earned = 0
  let perfectTotal = 0
  const totals = { studyMin: 0, aiMin: 0, enMin: 0, waterMl: 0, proteinG: 0, cleanDays: 0, sessions: 0, lessons: 0, poomsae: 0 }
  for (const k of keys) {
    if (!inRange(k)) continue
    const day = d(k)
    const r = dayRewards(day, itemsOf(k))
    xp += r.xp
    earned += r.coins
    if (r.perfect) perfectTotal++
    totals.aiMin += day.studyAi || 0
    totals.enMin += day.studyEn || 0
    totals.waterMl += day.water || 0
    totals.proteinG += day.protein || 0
    totals.lessons += day.lessons || 0
    totals.poomsae += Object.values(day.poomsae || {}).reduce((a, b) => a + b, 0)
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

  const level = levelFor(xp)
  const coins = Math.max(0, earned - coinsSpent(s.shop?.owned))
  const base = { streaks, xp, coins, earned, level, perfectTotal, totals, weights, lastWeight, lostKg, reachedGoal, preseasonDone }
  const achievements = ACHIEVEMENTS.map((a) => ({ id: a.id, icon: a.icon, name: a.name, desc: a.desc, unlocked: !!a.test(base) }))
  return { ...base, achievements, score, itemsOf, minKey }
}
