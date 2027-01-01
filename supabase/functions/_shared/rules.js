// Reglas del reto: qué cuenta como cumplido, rachas (con protector), niveles,
// monedas, logros y resúmenes. Se usa igual en la app y en el servidor.
import { addDays, diffDays, todayKey, weekday } from './dates.js'
import { getWorkout, isWorkoutDone, PRESEASON_KEYS } from './plan.js'
import { coinsSpent } from './shop.js'

export const DEFAULT_HABITS = [
  { id: 'read', name: 'Leer la Biblia', short: 'Biblia', detail: 'Tus capítulos del día', icon: 'read', active: true },
  { id: 'meditate', name: 'Meditar', short: 'Meditar', detail: '10 min de respiración', icon: 'meditate', active: true },
  { id: 'pray', name: 'Orar', short: 'Orar', detail: 'Agradecer y pedir fuerza', icon: 'pray', active: true },
  { id: 'church', name: 'Ir a la iglesia', short: 'Iglesia', detail: 'Los domingos', icon: 'church', days: [0], active: true },
  { id: 'kind', name: 'Buena acción', short: 'Buena acción', detail: 'Un acto de bondad al día', icon: 'kind', active: true },
  { id: 'nophone', name: 'Primera hora sin celular', short: 'Sin celular', detail: 'Al despertar, 1 hora sin redes ni celular', icon: 'nophone', active: true },
  { id: 'early', name: 'Madrugar', short: 'Madrugar', detail: 'Se marca solo con tu hora de levantarte', icon: 'early', active: true },
  { id: 'sleep', name: 'Dormir 7–8 h', short: 'Dormir', detail: 'Se marca solo con el registro de sueño', icon: 'sleep', active: true },
  { id: 'clean', name: 'Comer limpio', short: 'Comer limpio', detail: 'Sin azúcar añadida ni chatarra', icon: 'clean', active: true },
  { id: 'flex', name: 'Flexibilidad 10 min', short: 'Flexibilidad', detail: 'Cadera y piernas para tus patadas', icon: 'flex', active: true },
  { id: 'wordsearch', name: 'Sopa de letras', short: 'Sopa de letras', detail: 'Una al día para entrenar la mente', icon: 'wordsearch', since: '2027-01-02', active: true },
  { id: 'gratitude', name: 'Gratitud y reflexión', short: 'Gratitud', detail: 'Cierre del día: 3 gracias y una reflexión', icon: 'gratitude', active: true },
]

export const DEFAULT_SETTINGS = {
  name: '',
  why: '',
  challengeStart: '2027-01-01',
  tkdStart: '2027-01-12',
  waterGoal: 3000,
  glass: 250,
  proteinGoal: 140,
  kcalGoal: 2200,
  kcalTrack: true,
  kcalSince: '2027-01-02',
  body: {},
  studyAiGoal: 60,
  studyEnGoal: 60,
  socialLimit: 60,
  gamesLimit: 60,
  digitalSunday: true,
  wakeGoal: '06:00',
  bible: { pos: 0, goal: 3 },
  savings: { goal: 1000000 },
  budgets: { '2027-01': 1000000 },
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
  v: 2,
  _u: 0,
}

export function mergeSettings(s = {}) {
  const out = { ...DEFAULT_SETTINGS, ...s }
  out.reminders = { ...DEFAULT_SETTINGS.reminders, ...(s.reminders || {}) }
  out.shop = { owned: s.shop?.owned || [], equipped: s.shop?.equipped || {} }
  out.bible = { ...DEFAULT_SETTINGS.bible, ...(s.bible || {}) }
  out.savings = { ...DEFAULT_SETTINGS.savings, ...(s.savings || {}) }
  out.budgets = { ...DEFAULT_SETTINGS.budgets, ...(s.budgets || {}) }
  out.body = { ...(s.body || {}) }
  let habits = Array.isArray(s.habits) && s.habits.length ? s.habits.map((h) => ({ ...(DEFAULT_HABITS.find((d) => d.id === h.id) || {}), ...h })) : DEFAULT_HABITS
  // Hábitos nuevos que aún no estén en tus ajustes (se agregan en su orden por defecto)
  for (const [i, d] of DEFAULT_HABITS.entries()) {
    if (!habits.some((h) => h.id === d.id)) habits = [...habits.slice(0, i), d, ...habits.slice(i)]
  }
  // v2: estudio de 1 hora y "Leer" pasa a ser la Biblia
  if ((s.v || 1) < 2) {
    out.studyAiGoal = Math.max(out.studyAiGoal || 0, 60)
    out.studyEnGoal = Math.max(out.studyEnGoal || 0, 60)
    habits = habits.map((h) => (h.id === 'read' && h.name === 'Leer' ? { ...h, ...DEFAULT_HABITS[0] } : h.id === 'gratitude' && h.name === 'Diario de gratitud' ? { ...h, ...DEFAULT_HABITS.find((d) => d.id === 'gratitude') } : h))
  }
  out.habits = habits
  out.v = 2
  for (const k of ['events', 'photos']) out[k] = Array.isArray(s[k]) ? s[k] : []
  for (const k of ['dojang', 'learn']) out[k] = s[k] && typeof s[k] === 'object' ? s[k] : {}
  return out
}

/** ¿El hábito aplica ese día? (p. ej., iglesia solo domingo) */
export const isHabitToday = (h, key) => (!h.since || key >= h.since) && (!Array.isArray(h.days) || h.days.includes(weekday(key)))

/** Límite de redes/juegos para el día (domingo digital = 0). */
export const limitFor = (s, kind, key) => (s.digitalSunday && weekday(key) === 0 ? 0 : kind === 'social' ? s.socialLimit : s.gamesLimit)

// ---------- Comida ----------
export const foodList = (day) => (Array.isArray(day?.food) ? day.food : [])
/** Proteína del día: lo registrado rápido (antes) + lo de cada comida. */
export const proteinOf = (day = {}) => Math.round((day.protein || 0) + foodList(day).reduce((a, f) => a + (Number(f.p) || 0), 0))
export const kcalOf = (day = {}) => Math.round(foodList(day).reduce((a, f) => a + (Number(f.kcal) || 0), 0))
/** ¿Cumplió las calorías? Registró algo, hizo el check-in y no se pasó del máximo. */
export const kcalDone = (day = {}, s) => day.foodOk === true && foodList(day).length > 0 && kcalOf(day) <= s.kcalGoal

// ---------- Gastos ----------
export const spendList = (day) => (Array.isArray(day?.spend) ? day.spend : [])
/** Total gastado en un mes ("2027-01"). */
export const monthSpend = (days, month) =>
  Object.keys(days)
    .filter((k) => k.startsWith(month))
    .reduce((a, k) => a + spendList(days[k]).reduce((x, e) => x + (Number(e.amt) || 0), 0), 0)
/** Presupuesto de un mes: el que definiste para ese mes (o null si falta). */
export const budgetOf = (s, month) => (s.budgets && s.budgets[month] > 0 ? s.budgets[month] : null)

// ---------- Metas guardadas en cada día ----------
// Cada día guarda las metas con que se vivió. Así, si luego cambias una meta
// o agregas un hábito, los días pasados no cambian y la racha no se rompe sola.
const GOAL_KEYS = ['waterGoal', 'proteinGoal', 'studyAiGoal', 'studyEnGoal', 'socialLimit', 'gamesLimit', 'kcalGoal', 'kcalTrack', 'wakeGoal', 'digitalSunday']
export function stampGoals(s, key) {
  const g = {}
  for (const k of GOAL_KEYS) if (s[k] !== undefined) g[k] = s[k]
  g.bibleGoal = s.bible?.goal || 3
  g.habits = (s.habits || []).filter((h) => h.active && isHabitToday(h, key)).map((h) => h.id)
  return g
}
/** Ajustes que valen para un día: los guardados en el día por encima de los actuales. */
export function settingsFor(day, s) {
  const g = day?.goals
  if (!g || typeof g !== 'object') return s
  const out = { ...s }
  for (const k of GOAL_KEYS) if (g[k] !== undefined) out[k] = g[k]
  if (g.bibleGoal) out.bible = { ...(s.bible || {}), goal: g.bibleGoal }
  if (Array.isArray(g.habits)) {
    out.habits = g.habits
      .map((id) => (s.habits || []).find((h) => h.id === id) || DEFAULT_HABITS.find((h) => h.id === id))
      .filter(Boolean)
      .map((h) => ({ ...h, active: true, since: undefined }))
  }
  return out
}
/** Hábitos que cuentan ese día. */
export const habitsFor = (day, s, key) => settingsFor(day, s).habits.filter((h) => h.active && isHabitToday(h, key))

const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number)
  return Number.isFinite(h) ? h * 60 + (m || 0) : null
}

export const HABIT_EMOJI = { read: '📖', meditate: '🧘', pray: '🙏', church: '⛪', kind: '🤝', nophone: '📵', early: '🌅', sleep: '😴', clean: '🥗', flex: '🤸', wordsearch: '🔤', gratitude: '📓', custom: '✨' }

export const fmtL = (ml) => `${(ml / 1000).toLocaleString('es-CO', { maximumFractionDigits: 2 })} L`

export function sleepHours(sl) {
  if (!sl?.bed || !sl?.wake) return null
  const [bh, bm] = sl.bed.split(':').map(Number)
  const [wh, wm] = sl.wake.split(':').map(Number)
  let m = wh * 60 + wm - (bh * 60 + bm)
  if (m <= 0) m += 1440
  return m / 60
}

function habitDone(h, day, s) {
  if (h.id === 'sleep' && day.sleep) return (sleepHours(day.sleep) || 0) >= 7
  if (h.id === 'early' && day.sleep?.wake) return toMin(day.sleep.wake) <= toMin(s.wakeGoal)
  if (h.id === 'read' && day.bible?.n) return day.bible.n >= (s.bible?.goal || 3)
  if (h.id === 'wordsearch') return !!(day.habits?.wordsearch || day.ws?.done)
  return !!day.habits?.[h.id]
}

/** Lista de tareas obligatorias de un día con su estado. */
export function dayItems(day = {}, s0, key) {
  const s = settingsFor(day, s0)
  const items = []
  const add = (o) => items.push(o)
  const water = day.water || 0
  const L = (ml) => fmtL(Math.max(0, ml))
  add({ id: 'water', emoji: '💧', label: 'Agua', short: `${L(s.waterGoal - water)} de agua`, tiny: L(s.waterGoal - water), done: water >= s.waterGoal })
  const prot = proteinOf(day)
  add({ id: 'protein', emoji: '🍗', label: 'Proteína', short: `${Math.max(0, s.proteinGoal - prot)} g de proteína`, tiny: `${Math.max(0, s.proteinGoal - prot)} g`, done: prot >= s.proteinGoal })
  if (s.kcalTrack !== false && key >= (s.kcalSince || '')) {
    const kc = kcalOf(day)
    const over = kc > s.kcalGoal
    add({ id: 'kcal', emoji: '🍽️', label: 'Calorías', short: over ? `Te pasaste ${kc - s.kcalGoal} kcal` : 'Registrar comidas', tiny: over ? 'Calorías' : 'Comidas', done: kcalDone(day, s), checkin: true })
  }
  const ai = day.studyAi || 0
  const en = day.studyEn || 0
  add({ id: 'studyAi', emoji: '🧠', label: 'Estudio IA', short: `${Math.max(0, s.studyAiGoal - ai)} min de IA`, tiny: `IA ${Math.max(0, s.studyAiGoal - ai)}'`, done: ai >= s.studyAiGoal })
  add({ id: 'studyEn', emoji: '🇺🇸', label: 'Inglés', short: `${Math.max(0, s.studyEnGoal - en)} min de inglés`, tiny: `Inglés ${Math.max(0, s.studyEnGoal - en)}'`, done: en >= s.studyEnGoal })
  const plan = getWorkout(key, s)
  if (plan?.required) add({ id: 'workout', emoji: '🥋', label: plan.short, short: plan.short, tiny: 'Entreno', done: isWorkoutDone(day.workout, plan) })
  for (const h of s.habits.filter((h) => h.active && isHabitToday(h, key))) {
    add({ id: `h:${h.id}`, emoji: HABIT_EMOJI[h.icon] || '✨', label: h.name, short: h.short || h.name, tiny: h.short || h.name, done: habitDone(h, day, s) })
  }
  add({ id: 'nofap', emoji: '🛡️', label: 'NoFap', short: 'Check-in NoFap', tiny: 'Check-in', done: day.nofap === true, checkin: true })
  const sunday = s.digitalSunday && weekday(key) === 0
  const sl = limitFor(s, 'social', key)
  const gl = limitFor(s, 'games', key)
  add({ id: 'social', emoji: '📱', label: sunday ? 'Domingo digital: redes' : 'Redes', short: sunday ? 'Domingo sin redes' : 'Check-in redes', tiny: 'Redes', done: day.socialOk === true && (day.social || 0) <= sl, checkin: true })
  add({ id: 'games', emoji: '🎮', label: sunday ? 'Domingo digital: juegos' : 'Videojuegos', short: sunday ? 'Domingo sin juegos' : 'Check-in videojuegos', tiny: 'Juegos', done: day.gamesOk === true && (day.games || 0) <= gl, checkin: true })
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
  const virtue = day.virtue === true ? 1 : 0
  const devo = day.devo === true ? 1 : 0
  const reflect = day.journal?.r ? 1 : 0
  const money = Math.min(2, (day.money || []).length)
  return {
    xp: done * 10 + (perfect ? 50 : 0) + quiz * 10 + diary * 10 + lessons * 15 + english * 10 + virtue * 10 + devo * 5 + reflect * 10 + money * 5,
    coins: done + (perfect ? 10 : 0) + quiz * 3 + diary * 3 + lessons * 5 + english * 3 + virtue * 3 + devo + reflect * 3 + money * 2,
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
  { id: 'genesis', icon: '📜', name: 'En el principio', desc: 'Terminaste Génesis', test: (x) => x.biblePos >= 50 },
  { id: 'torah', icon: '📖', name: 'Pentateuco', desc: 'Los 5 primeros libros', test: (x) => x.biblePos >= 187 },
  { id: 'bible', icon: '✝️', name: 'Toda la Palabra', desc: 'Leíste la Biblia completa', test: (x) => x.biblePos >= 1189 },
  { id: 'church4', icon: '⛪', name: 'Fiel', desc: '4 domingos seguidos en la iglesia', test: (x) => x.streaks.church.best >= 4 },
  { id: 'early7', icon: '🌅', name: 'Madrugador', desc: '7 días seguidos madrugando', test: (x) => x.streaks.early.best >= 7 },
  { id: 'deeds30', icon: '🤝', name: 'Buen corazón', desc: '30 buenas acciones', test: (x) => x.totals.deeds >= 30 },
  { id: 'save50', icon: '🐷', name: 'Ahorrador', desc: 'La mitad de tu meta de ahorro', test: (x) => x.savingsGoal > 0 && x.totals.saved >= x.savingsGoal / 2 },
  { id: 'kcal7', icon: '🍽️', name: 'Comida en línea', desc: '7 días seguidos dentro de tus calorías', test: (x) => x.streaks.kcal.best >= 7 },
  { id: 'ws7', icon: '🔤', name: 'Mente ágil', desc: '7 sopas de letras seguidas', test: (x) => x.streaks.wordsearch.best >= 7 },
  { id: 'budget1', icon: '💸', name: 'Mes en verde', desc: 'Cerraste un mes dentro del presupuesto', test: (x) => x.budgetOk >= 1 },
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
  const sf = (k) => settingsFor(d(k), s)
  const score = (k) => {
    if (!d(k)) return 0
    const it = itemsOf(k)
    return it.filter((x) => x.done).length / it.length
  }

  const streaks = {
    perfect: perfectStreak(minKey, today, (k) => score(k) === 1),
    nofap: runStreak(minKey, today, (k) => d(k)?.nofap === true),
    water: runStreak(minKey, today, (k) => (d(k)?.water || 0) >= sf(k).waterGoal),
    protein: runStreak(minKey, today, (k) => proteinOf(d(k)) >= sf(k).proteinGoal),
    study: runStreak(minKey, today, (k) => (d(k)?.studyAi || 0) >= sf(k).studyAiGoal && (d(k)?.studyEn || 0) >= sf(k).studyEnGoal),
    social: runStreak(minKey, today, (k) => d(k)?.socialOk === true && (d(k)?.social || 0) <= limitFor(sf(k), 'social', k)),
    games: runStreak(minKey, today, (k) => d(k)?.gamesOk === true && (d(k)?.games || 0) <= limitFor(sf(k), 'games', k)),
    sleep: runStreak(minKey, today, (k) => (sleepHours(d(k)?.sleep) || 0) >= 7),
    church: runStreak(minKey, today, (k) => (weekday(k) !== 0 ? null : !!d(k)?.habits?.church)),
    early: runStreak(minKey, today, (k) => (d(k)?.sleep?.wake ? toMin(d(k).sleep.wake) <= toMin(sf(k).wakeGoal) : !!d(k)?.habits?.early)),
    kind: runStreak(minKey, today, (k) => !!d(k)?.habits?.kind),
    bible: runStreak(minKey, today, (k) => (d(k)?.bible?.n || 0) >= (sf(k).bible?.goal || 3)),
    kcal: runStreak(minKey, today, (k) => (k < (s.kcalSince || '') ? null : kcalDone(d(k) || {}, sf(k)))),
    wordsearch: runStreak(minKey, today, (k) => (k < '2027-01-02' ? null : !!(d(k)?.habits?.wordsearch || d(k)?.ws?.done))),
    workout: runStreak(minKey, today, (k) => {
      const plan = getWorkout(k, s)
      if (!plan?.required) return null
      return isWorkoutDone(d(k)?.workout, plan)
    }),
  }

  let xp = 0
  let earned = 0
  let perfectTotal = 0
  const totals = { studyMin: 0, aiMin: 0, enMin: 0, waterMl: 0, proteinG: 0, cleanDays: 0, sessions: 0, lessons: 0, poomsae: 0, deeds: 0, saved: 0, avoided: 0, churchDays: 0, puzzles: 0, meals: 0 }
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
    totals.proteinG += proteinOf(day)
    totals.meals += foodList(day).length
    if (day.ws?.done || day.habits?.wordsearch) totals.puzzles++
    totals.lessons += day.lessons || 0
    totals.poomsae += Object.values(day.poomsae || {}).reduce((a, b) => a + b, 0)
    if (day.nofap === true) totals.cleanDays++
    if (day.habits?.kind) totals.deeds++
    if (day.habits?.church && weekday(k) === 0) totals.churchDays++
    const plan = getWorkout(k, s)
    if (plan?.required && isWorkoutDone(day.workout, plan)) totals.sessions++
  }
  totals.studyMin = totals.aiMin + totals.enMin
  for (const k of keys) {
    for (const m of days[k]?.money || []) {
      if (m.t === 'save' || m.keep) totals.saved += m.amt || 0
      if (m.t === 'avoid') totals.avoided += m.amt || 0
    }
  }

  const weights = keys.filter((k) => typeof days[k]?.weight === 'number').map((k) => ({ k, w: days[k].weight }))
  const lastWeight = weights.length ? weights[weights.length - 1].w : null
  const lostKg = lastWeight != null ? +(s.startWeight - lastWeight).toFixed(1) : 0
  const reachedGoal = lastWeight != null && lastWeight <= s.goalWeight
  const preseasonDone = PRESEASON_KEYS.every((k) => {
    const plan = getWorkout(k, s)
    return !plan.required || isWorkoutDone(days[k]?.workout, plan)
  })

  // Meses cerrados dentro del presupuesto
  const month = today.slice(0, 7)
  const budgetOk = Object.keys(s.budgets || {}).filter((m) => m < month && budgetOf(s, m) && keys.some((k) => k.startsWith(m)) && monthSpend(days, m) <= budgetOf(s, m)).length

  const level = levelFor(xp)
  const coins = Math.max(0, earned - coinsSpent(s.shop?.owned))
  const base = { streaks, xp, coins, earned, level, perfectTotal, totals, weights, lastWeight, lostKg, reachedGoal, preseasonDone, biblePos: s.bible?.pos || 0, savingsGoal: s.savings?.goal || 0, budgetOk }
  const achievements = ACHIEVEMENTS.map((a) => ({ id: a.id, icon: a.icon, name: a.name, desc: a.desc, unlocked: !!a.test(base) }))
  return { ...base, achievements, score, itemsOf, minKey }
}
