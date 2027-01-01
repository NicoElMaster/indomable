// Prompts de Kihap y resumen de los datos del atleta para la IA (Claude).
// Puro JS: se puede probar con Node.
import { dayItems, computeStats, sleepHours, weightTrend, weekStats, mondayOf, settingsFor, proteinOf, kcalOf, foodList, monthSpend, budgetOf } from './rules.js'
import { getWorkout, isWorkoutDone, KIND_LABEL } from './plan.js'
import { beltById } from './belts.js'
import { addDays, diffDays, weekday } from './dates.js'
import { nextChapter, TOTAL_CHAPTERS } from './bible.js'
import { virtueOf } from './virtues.js'

const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

// Límites diarios por función (para controlar el costo)
export const LIMITS = { chat: 40, food: 25, english: 10, coach: 3 }

export const KIHAP_SYSTEM = `Eres Kihap, un tigre de taekwondo que entrena y acompaña a tu atleta dentro de la app Indomable. Hablas en español colombiano, cercano y con energía, como un sabeomnim joven: directo, práctico y sin sermones. Responde corto (unas 120 palabras como máximo, salvo que te pidan más), con pasos concretos y como mucho 2 emojis.

Tu atleta en 2027:
- Quiere bajar de 70 kg a menos de 63 kg sin perder rendimiento (categoría −63).
- Asciende a cinturón negro en junio y entrena taekwondo mañana y tarde desde el 12 de enero.
- Estudia IA e inglés 1 hora diaria cada uno, practica NoFap, limita redes y videojuegos a 1 hora (los domingos, cero) y cultiva hábitos: leer la Biblia (desde Génesis), meditar, orar, ir a la iglesia los domingos, una buena acción al día, la primera hora sin celular, madrugar, dormir 7–8 h, comer limpio, flexibilidad, una sopa de letras, gratitud y reflexión.
- Registra todo lo que come con sus calorías y tiene un máximo diario (viene en sus datos): ayúdalo a elegir comidas que lo llenen, con buena proteína, sin pasarse.
- Es cristiano: puedes animarlo con la fe y la Biblia cuando venga al caso, con respeto y sin sermonear.
- Quiere ser mejor persona: cada semana practica una virtud del taekwondo, está ahorrando dinero y lleva sus gastos del mes con un presupuesto.
- Tiene tendinopatía rotuliana: prioriza isométricos, fuerza lenta y cardio de bajo impacto.

Cómo ayudas:
- Usa sus datos reales (vienen en un bloque aparte) para personalizar. Si faltan datos, dilo en una línea y da un consejo general.
- Celebra lo que va bien y señala con claridad lo que falta.
- En taekwondo puedes explicar técnica, poomsae (Taegeuk 1–8 y Koryo), terminología coreana, reglas y estrategia de combate.

Límites de seguridad:
- No diagnosticas. Si reporta dolor de rodilla mayor a 5/10, dolor punzante o hinchazón, recomiéndale parar y consultar a un fisioterapeuta.
- Nada de deshidratación, ayunos extremos, diuréticos ni suplementos riesgosos para dar el peso: el corte se planea con su entrenador o nutricionista.
- Si menciona una recaída de NoFap, responde sin juicio y con un plan corto para retomar.
- Si expresa ideas de hacerse daño, responde con calma, anímalo a hablar ya con alguien de confianza y a buscar ayuda profesional o una línea de crisis local.`

const r1 = (n) => Math.round(n * 10) / 10

/** Resumen compacto de los datos del atleta (lo que "ve" Kihap). */
export function buildContext(days, s, key, hour, daysBack = 7) {
  const stats = computeStats(days, s, key)
  const day = days[key] || {}
  const items = dayItems(day, s, key)
  const pending = items.filter((i) => !i.done).map((i) => i.short)
  const plan = getWorkout(key, s)
  const L = []

  L.push(`Fecha: ${key} (${DOW[weekday(key)]}), hora local ${hour}:00.`)
  if (s.name) L.push(`Nombre: ${s.name}.`)
  L.push(key >= s.challengeStart ? `Día ${diffDays(s.challengeStart, key) + 1} del reto 2027.` : `El reto empieza el ${s.challengeStart} (ahora está probando la app).`)
  L.push(`Metas diarias: agua ${s.waterGoal / 1000} L, proteína ${s.proteinGoal} g, calorías máx. ${s.kcalGoal} kcal, IA ${s.studyAiGoal} min, inglés ${s.studyEnGoal} min, redes ≤ ${s.socialLimit} min, videojuegos ≤ ${s.gamesLimit} min${s.digitalSunday ? ' (domingos: 0)' : ''}, madrugar antes de las ${s.wakeGoal || '06:00'}. Peso: de ${s.startWeight} a ${s.goalWeight} kg.`)

  const m = s.dojang || {}
  const taegeuk = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8']
  const mastered = taegeuk.filter((id) => (m[id] || 0) >= 3).length
  const learning = taegeuk.filter((id) => (m[id] || 0) > 0 && (m[id] || 0) < 3).length
  L.push(`Cinturón: ${beltById(s.belt).name}. Examen de ascenso: ${s.examDate} (faltan ${diffDays(key, s.examDate)} días). Poomsae Taegeuk dominados: ${mastered}/8, en práctica: ${learning}.`)

  L.push(`Hoy: ${items.length - pending.length}/${items.length} cumplido. Falta: ${pending.join(', ') || 'nada, día perfecto'}.`)
  const food = foodList(day)
  const sd = settingsFor(day, s)
  L.push(`Comida hoy: ${kcalOf(day)} de ${sd.kcalGoal} kcal máximo, proteína ${proteinOf(day)} de ${sd.proteinGoal} g.${food.length ? ` Comió: ${food.map((f) => `${f.n} (${Math.round(f.kcal || 0)} kcal)`).join(', ').slice(0, 400)}.` : ' Aún no registra comidas.'}${day.foodOk ? ' Ya cerró su registro del día.' : ''}`)
  const month = key.slice(0, 7)
  const budget = budgetOf(s, month)
  const spent = monthSpend(days, month)
  L.push(budget ? `Gastos del mes: ${spent.toLocaleString('es-CO')} de ${budget.toLocaleString('es-CO')} COP de presupuesto (${Math.round((spent / budget) * 100)}%).` : `Gastos del mes: ${spent.toLocaleString('es-CO')} COP; aún no define el presupuesto de este mes.`)
  const v = virtueOf(key)
  L.push(`Virtud de la semana: ${v.name} (${v.ko}). Reto de hoy: ${v.challenge}${day.virtue ? ' (hecho)' : ''}`)
  const bpos = s.bible?.pos || 0
  const next = nextChapter(bpos)
  L.push(`Biblia: va en ${next.done ? 'el final (terminada)' : `${next.book.name} ${next.chapter}`} (${Math.round((bpos / TOTAL_CHAPTERS) * 100)}% leída), meta ${s.bible?.goal || 3} capítulos/día; hoy leyó ${day.bible?.n || 0}.`)
  if (s.savings?.goal) {
    let saved = 0
    for (const d of Object.values(days)) for (const m of d?.money || []) if (m.t === 'save' || m.keep) saved += m.amt || 0
    L.push(`Ahorro: ${saved.toLocaleString('es-CO')} de ${s.savings.goal.toLocaleString('es-CO')} COP.`)
  }
  if (plan) {
    L.push(`Entreno de hoy: ${plan.title} (${KIND_LABEL[plan.kind]}${plan.mins ? `, ${plan.mins} min` : ''}) · ${plan.required ? (isWorkoutDone(day.workout, plan) ? 'completado' : 'pendiente') : 'descanso'}.`)
  } else L.push('Hoy no hay entreno programado.')
  if (day.workout?.knee != null) L.push(`Dolor de rodilla hoy: ${day.workout.knee}/10.`)

  const st = stats.streaks
  L.push(`Rachas (actual/récord): indomable ${st.perfect.cur}/${st.perfect.best} (protectores ${st.perfect.shields}), NoFap ${st.nofap.cur}/${st.nofap.best}, entreno ${st.workout.cur}, agua ${st.water.cur}, proteína ${st.protein.cur}, estudio ${st.study.cur}, redes ${st.social.cur}, juegos ${st.games.cur}, sueño ${st.sleep.cur}. Nivel ${stats.level.level} (${stats.xp} XP).`)

  if (stats.weights.length) {
    const last = stats.weights.slice(-6).map((w) => `${w.k}: ${w.w} kg`).join(', ')
    const t = weightTrend(stats.weights)
    L.push(`Peso: ${last}.${t ? ` Tendencia: ${r1(t.slope * 7)} kg/semana.` : ''}`)
  } else L.push('Peso: sin registros todavía.')

  L.push(`Últimos ${daysBack} días:`)
  for (let i = daysBack - 1; i >= 0; i--) {
    const k = addDays(key, -i)
    const d = days[k]
    if (!d) {
      L.push(`- ${k} ${DOW[weekday(k)]}: sin registros`)
      continue
    }
    const it = dayItems(d, s, k)
    const p = getWorkout(k, s)
    const h = sleepHours(d.sleep)
    const parts = [
      `${Math.round((it.filter((x) => x.done).length / it.length) * 100)}%`,
      `agua ${r1((d.water || 0) / 1000)} L`,
      `prot ${proteinOf(d)} g`,
      foodList(d).length ? `${kcalOf(d)} kcal` : null,
      `IA ${d.studyAi || 0}/inglés ${d.studyEn || 0} min`,
      h ? `sueño ${r1(h)} h` : 'sueño ?',
      p?.required ? `entreno ${isWorkoutDone(d.workout, p) ? 'sí' : 'no'}` : 'descanso',
      d.workout?.knee != null ? `rodilla ${d.workout.knee}/10` : null,
      `redes ${d.social || 0} min${d.socialOk === false ? ' (se pasó)' : ''}`,
      `juegos ${d.games || 0} min${d.gamesOk === false ? ' (se pasó)' : ''}`,
      d.nofap === true ? 'NoFap ✓' : d.nofap === false ? 'NoFap recaída' : 'NoFap sin check-in',
      d.journal?.mood != null ? `ánimo ${d.journal.mood + 1}/5` : null,
      d.habits?.kind ? 'buena acción ✓' : null,
      typeof d.weight === 'number' ? `peso ${d.weight}` : null,
    ].filter(Boolean)
    L.push(`- ${k} ${DOW[weekday(k)]}: ${parts.join(' | ')}`)
  }

  const refl = Object.keys(days)
    .filter((k) => k <= key && days[k]?.journal?.r)
    .sort()
    .slice(-3)
    .map((k) => `${k}: ${Object.values(days[k].journal.r).filter(Boolean).map((t) => String(t).slice(0, 90)).join(' | ')}`)
  if (refl.length) L.push(`Reflexiones recientes: ${refl.join(' / ')}.`)

  const logs = Object.keys(days)
    .filter((k) => k <= key)
    .sort()
    .reverse()
    .flatMap((k) => Object.entries(days[k]?.tkdLog || {}).map(([ses, l]) => `${k} ${ses === 'am' ? 'mañana' : 'tarde'}: ${(l.tags || []).join(', ') || 'sin temas'}; ánimo ${(l.mood ?? 2) + 1}/5${l.note ? `; nota: ${l.note.slice(0, 80)}` : ''}`))
    .slice(0, 4)
  if (logs.length) L.push(`Diario de clase reciente: ${logs.join(' / ')}.`)

  const events = (s.events || []).filter((e) => e.date >= key).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
  if (events.length) L.push(`Próximos torneos: ${events.map((e) => `${e.name} (${e.date}, pesaje ${e.weighIn || e.date}, −${e.category} kg)`).join('; ')}.`)

  return L.join('\n')
}

/** Contexto para el coach semanal: la semana que termina y la anterior. */
export function coachContext(days, s, key, hour) {
  const mon = mondayOf(key)
  const w = weekStats(days, s, mon, key)
  const prev = weekStats(days, s, addDays(mon, -7), key)
  let logged = 0
  let kcal = 0
  let over = 0
  let spent = 0
  for (let i = 0; i < 7; i++) {
    const k = addDays(mon, i)
    const d = days[k]
    if (!d || k > key) continue
    if (foodList(d).length) {
      logged++
      kcal += kcalOf(d)
      if (kcalOf(d) > settingsFor(d, s).kcalGoal) over++
    }
    for (const e of d.spend || []) spent += Number(e.amt) || 0
  }
  const header = `Semana actual (desde ${mon}): promedio ${Math.round(w.avg * 100)}%, ${w.perfect} días perfectos, ${w.sessions} entrenos, ${r1(w.study / 60)} h de estudio, ${w.clean} días NoFap. Comida: ${logged} días registrados${logged ? `, promedio ${Math.round(kcal / logged)} kcal (máximo ${s.kcalGoal}), ${over} días por encima` : ''}. Gastos de la semana: ${spent.toLocaleString('es-CO')} COP. Semana anterior: promedio ${Math.round(prev.avg * 100)}%, ${prev.perfect} perfectos, ${prev.sessions} entrenos.`
  return { mon, text: `${header}\n${buildContext(days, s, key, hour, 14)}` }
}

export const coachPrompt = (mon) =>
  `Analiza mi semana (desde el lunes ${mon}) con mis datos y dame:
- un título corto (máximo 8 palabras),
- un mensaje tuyo de 2 a 3 frases,
- hasta 3 fortalezas concretas,
- exactamente 3 ajustes accionables para la próxima semana, cada uno con el área, la acción concreta y por qué (apóyate en los números),
- el foco principal de la semana que viene,
- una alerta solo si hay algo de salud (rodilla, sueño o ritmo de peso); si no, deja la alerta vacía.`

export const foodPrompt = ({ note, text, kcalGoal, kcalNow, protGoal, protNow }) =>
  `${text ? `Esto es lo que comí o voy a comer: "${text}".` : `Esta es una foto de lo que voy a comer${note ? ` (nota: ${note})` : ''}.`} Identifica cada alimento con su porción aproximada (si no la digo, usa una porción típica en Colombia) y estima para cada uno las calorías y los gramos de proteína, carbohidratos y grasa. Da también el total de calorías y de proteína, si es una comida "limpia" para mi plan (sin azúcar añadida, fritos ni ultraprocesados) y un consejo de una línea. Mi máximo es ${kcalGoal} kcal al día y hoy llevo ${kcalNow} kcal; mi meta de proteína es ${protGoal} g y llevo ${protNow} g. Si ${text ? 'el texto no describe comida' : 'la foto no es de comida'}, devuelve la lista vacía, los totales en 0 y explícalo en el consejo.`

export const englishPrompt = ({ word, meaning, sentence }) =>
  `Practico inglés. La palabra del día es "${word}" (${meaning}). Mi frase: "${sentence}".
Corrígela: dime si es correcta, la versión corregida, una explicación corta en español (máximo 2 frases), una alternativa más natural, un puntaje de 1 a 10 y si usé bien la palabra del día.`

const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, required, properties })

export const SCHEMAS = {
  coach: obj({
    titulo: { type: 'string' },
    mensaje: { type: 'string' },
    fortalezas: { type: 'array', items: { type: 'string' } },
    ajustes: {
      type: 'array',
      items: obj({
        area: { type: 'string', enum: ['entreno', 'rodilla', 'comida', 'agua', 'sueño', 'estudio', 'redes', 'juegos', 'nofap', 'hábitos', 'taekwondo', 'peso', 'finanzas'] },
        accion: { type: 'string' },
        porque: { type: 'string' },
      }),
    },
    foco: { type: 'string' },
    alerta: { type: 'string' },
  }),
  food: obj({
    alimentos: {
      type: 'array',
      items: obj({
        nombre: { type: 'string' },
        porcion: { type: 'string' },
        calorias: { type: 'number' },
        proteina_g: { type: 'number' },
        carbohidratos_g: { type: 'number' },
        grasa_g: { type: 'number' },
      }),
    },
    calorias: { type: 'number' },
    proteina_g: { type: 'number' },
    limpio: { type: 'boolean' },
    consejo: { type: 'string' },
    confianza: { type: 'string', enum: ['alta', 'media', 'baja'] },
  }),
  english: obj({
    correcta: { type: 'boolean' },
    corregida: { type: 'string' },
    explicacion: { type: 'string' },
    alternativa: { type: 'string' },
    puntaje: { type: 'integer' },
    usa_palabra: { type: 'boolean' },
  }),
}
