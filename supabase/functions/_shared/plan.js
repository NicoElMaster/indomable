// Plan de pre-temporada (1–11 de enero de 2027) pensado para:
// - Volver a tomar forma tras más de un mes sin entrenar.
// - Cuidar el tendón rotuliano: isométricos, fuerza lenta, cardio de bajo impacto.
// - Preparar el cuerpo para taekwondo (cadera, core, piernas, resistencia).
import { weekday } from './dates.js'

const ISO_PARED = { name: 'Isométrico en pared (sentadilla a ~60°)', dose: '5 × 30–45 s · 1–2 min descanso', note: 'Calma el dolor del tendón. Dolor permitido ≤ 3/10.' }
const ISO_MAQUINA = { name: 'Isométrico en extensión de cuádriceps (máquina)', dose: '5 × 45 s · peso exigente pero sin dolor > 3/10' }
const MOV_CADERA = { name: 'Movilidad de cadera: 90/90, mariposa, flexor de cadera', dose: '8–10 min' }
const ESTIRAR = { name: 'Estiramiento final (cuádriceps, isquios, aductores, glúteo)', dose: '8–10 min' }

const g = (name, items) => ({ name, items })

export const PRESEASON = {
  '2027-01-01': {
    kind: 'home', title: 'Arranque en casa', short: 'Arranque en casa', duration: '45–55 min', rpe: '5–6/10',
    focus: 'El gym está cerrado: activa el cuerpo, suda un poco y deja la rodilla contenta. Hoy no se trata de destruirte, se trata de empezar.',
    blocks: [
      g('Cardio suave', [{ name: 'Caminata rápida (o bici si tienes)', dose: '30–40 min', note: 'Ritmo en el que puedes hablar pero cuesta un poco.' }]),
      g('Rodilla', [ISO_PARED]),
      g('Circuito × 3 rondas (1 min descanso entre rondas)', [
        { name: 'Sentadilla a silla, lenta (3 s bajando)', dose: '10 reps' },
        { name: 'Flexiones (rodillas apoyadas si hace falta)', dose: '8–10 reps' },
        { name: 'Puente de glúteo', dose: '12 reps' },
        { name: 'Plancha', dose: '30 s' },
        { name: 'Plancha lateral', dose: '20 s por lado' },
      ]),
      g('Cierre', [MOV_CADERA, ESTIRAR]),
    ],
  },
  '2027-01-02': {
    kind: 'gym', title: 'Full Body A · Readaptación', short: 'Gym: Full Body A', duration: '60–70 min', rpe: '6–7/10',
    focus: 'Primer día de gym: técnica limpia, deja 2–3 repeticiones en reserva en cada serie. Mañana debes poder caminar normal.',
    blocks: [
      g('Calentamiento', [{ name: 'Bici o elíptica', dose: '10 min' }, ISO_MAQUINA]),
      g('Fuerza', [
        { name: 'Prensa de piernas lenta (3 s bajando, 3 s subiendo)', dose: '3 × 15', note: 'Rango cómodo, sin bajar demasiado si molesta.' },
        { name: 'Press de pecho con mancuernas', dose: '3 × 10–12' },
        { name: 'Jalón al pecho', dose: '3 × 12' },
        { name: 'Peso muerto rumano con mancuernas', dose: '3 × 10' },
        { name: 'Remo sentado en máquina', dose: '3 × 12' },
        { name: 'Plancha', dose: '3 × 30 s' },
      ]),
      g('Cardio y cierre', [{ name: 'Cardio zona 2 (bici/elíptica)', dose: '15 min' }, ESTIRAR]),
    ],
  },
  '2027-01-03': {
    kind: 'rest', title: 'Descanso', short: 'Descanso', duration: '—', rpe: '—',
    focus: 'Domingo de recuperación. Si quieres, camina 20–30 min y estira. Duerme bien y prepara la comida de la semana.',
    blocks: [g('Opcional', [{ name: 'Caminata ligera', dose: '20–30 min' }, MOV_CADERA])],
  },
  '2027-01-04': {
    kind: 'gym', title: 'Cardio base + Core + Cadera', short: 'Gym: cardio y core', duration: '60 min', rpe: '6/10',
    focus: 'Construye la base aeróbica que vas a necesitar en los combates. Nada de impacto: bici o elíptica.',
    blocks: [
      g('Rodilla', [ISO_PARED]),
      g('Cardio', [{ name: 'Zona 2 en bici o elíptica', dose: '35 min', note: 'Respiras por la nariz casi todo el tiempo.' }]),
      g('Core', [
        { name: 'Dead bug', dose: '3 × 10' },
        { name: 'Pallof press', dose: '3 × 10 por lado' },
        { name: 'Plancha lateral', dose: '3 × 25 s por lado' },
        { name: 'Elevación de piernas colgado o en banco', dose: '3 × 10' },
      ]),
      g('Flexibilidad', [{ name: 'Cadera y aductores (pensando en las patadas)', dose: '15 min' }]),
    ],
  },
  '2027-01-05': {
    kind: 'gym', title: 'Pierna · fuerza amigable con la rodilla', short: 'Gym: pierna', duration: '65 min', rpe: '7/10',
    focus: 'Fuerza lenta y pesada controlada: es lo que más ayuda al tendón rotuliano. Ojo a la regla del dolor.',
    blocks: [
      g('Calentamiento', [{ name: 'Bici', dose: '8 min' }, ISO_MAQUINA]),
      g('Fuerza', [
        { name: 'Prensa lenta (3 s – 3 s)', dose: '4 × 12' },
        { name: 'Peso muerto rumano', dose: '3 × 10' },
        { name: 'Hip thrust', dose: '3 × 12' },
        { name: 'Step-up a caja baja, controlado', dose: '3 × 8 por pierna', note: 'Caja a media espinilla. Si duele > 3/10, cámbialo por más hip thrust.' },
        { name: 'Curl femoral', dose: '3 × 12' },
        { name: 'Elevación de talones', dose: '3 × 15' },
        { name: 'Abductores y aductores en máquina', dose: '2 × 15 cada uno' },
      ]),
      g('Cierre', [{ name: 'Cardio muy suave', dose: '10 min' }, ESTIRAR]),
    ],
  },
  '2027-01-06': {
    kind: 'gym', title: 'Torso + Core', short: 'Gym: torso', duration: '60–65 min', rpe: '7/10',
    focus: 'Tren superior fuerte para la guardia y el equilibrio. La rodilla descansa hoy.',
    blocks: [
      g('Fuerza', [
        { name: 'Press de banca o mancuernas', dose: '4 × 8–10' },
        { name: 'Remo con mancuerna', dose: '4 × 10 por brazo' },
        { name: 'Press militar sentado', dose: '3 × 10' },
        { name: 'Dominadas asistidas o jalón', dose: '3 × 8–10' },
        { name: 'Face pull', dose: '3 × 15' },
        { name: 'Flexiones', dose: '2 × al máximo con buena técnica' },
      ]),
      g('Core', [{ name: 'Crunch en polea o rueda abdominal', dose: '3 × 12' }, { name: 'Plancha', dose: '3 × 40 s' }]),
      g('Cardio', [{ name: 'Zona 2 (bici, elíptica o remo)', dose: '20 min' }]),
    ],
  },
  '2027-01-07': {
    kind: 'gym', title: 'Acondicionamiento + Técnica', short: 'Gym: intervalos y técnica', duration: '55–60 min', rpe: '7–8/10',
    focus: 'Primeros intervalos: simulan los rounds. Técnica de patadas suave, sin bloquear la rodilla.',
    blocks: [
      g('Calentamiento', [{ name: 'Bici o elíptica', dose: '10 min' }, { ...ISO_PARED, dose: '4 × 30 s' }]),
      g('Intervalos en bici', [{ name: '30 s fuerte / 90 s suave', dose: '8 rondas' }]),
      g('Técnica sin impacto', [
        { name: 'Patadas al aire controladas: bandal, dollyo, ap chagui', dose: '5 × 1 min alternando piernas', note: 'Altura media, rodilla nunca bloqueada al extender.' },
        { name: 'Cuerda suave (saltos bajos)', dose: '5 × 1 min', note: 'SOLO si la rodilla está ≤ 2/10. Si no: 5 min de remo.' },
      ]),
      g('Cierre', [{ name: 'Core libre', dose: '10 min' }, { name: 'Flexibilidad', dose: '10 min' }]),
    ],
  },
  '2027-01-08': {
    kind: 'gym', title: 'Full Body B · Potencia controlada', short: 'Gym: Full Body B', duration: '60–70 min', rpe: '7/10',
    focus: 'Potencia desde la cadera (no desde la rodilla). Movimientos explosivos pero controlados.',
    blocks: [
      g('Calentamiento', [{ name: 'Bici', dose: '8 min' }, ISO_MAQUINA]),
      g('Fuerza y potencia', [
        { name: 'Sentadilla goblet a caja, lenta', dose: '4 × 10' },
        { name: 'Kettlebell swing', dose: '4 × 12', note: 'La fuerza sale de la cadera.' },
        { name: 'Press inclinado con mancuernas', dose: '3 × 10' },
        { name: 'Remo en polea', dose: '3 × 12' },
        { name: 'Zancada inversa corta', dose: '3 × 8 por pierna', note: 'Si molesta la rodilla, cámbiala por puente a una pierna.' },
        { name: 'Paseo del granjero', dose: '3 × 30 m' },
      ]),
      g('Cardio', [{ name: 'Zona 2', dose: '15 min' }, ESTIRAR]),
    ],
  },
  '2027-01-09': {
    kind: 'gym', title: 'Cardio largo + Flexibilidad', short: 'Gym: cardio largo', duration: '75 min', rpe: '6/10',
    focus: 'Sesión larga y tranquila: motor aeróbico + la flexibilidad que piden tus patadas.',
    blocks: [
      g('Rodilla', [ISO_PARED]),
      g('Cardio', [{ name: 'Zona 2: bici, elíptica o caminadora inclinada', dose: '45 min' }]),
      g('Flexibilidad', [{ name: 'Rutina completa: aperturas, pigeon, isquios, spagat progresivo', dose: '20 min' }]),
      g('Core ligero', [{ name: 'Plancha + dead bug', dose: '2 rondas' }]),
    ],
  },
  '2027-01-10': {
    kind: 'rest', title: 'Descanso total', short: 'Descanso', duration: '—', rpe: '—',
    focus: 'Descanso completo. Alista el dobok, las protecciones y la comida. Acuéstate temprano: la semana que viene es doble.',
    blocks: [g('Preparación', [{ name: 'Dobok, protecciones y maleta listos', dose: '✓' }, { name: 'Comida de la semana planeada', dose: '✓' }])],
  },
  '2027-01-11': {
    kind: 'light', title: 'Activación pre-taekwondo', short: 'Activación suave', duration: '40 min', rpe: '4–5/10',
    focus: 'Sesión suave para llegar fresco mañana. Termina con ganas de más.',
    blocks: [
      g('Activación', [{ name: 'Cardio muy suave', dose: '20 min' }, ISO_PARED]),
      g('Técnica', [{ name: 'Movilidad + patadas técnicas suaves', dose: '10 min' }]),
      g('Core', [{ name: 'Core ligero', dose: '10 min' }]),
      g('Mañana empieza lo bueno', [{ name: 'Dormir temprano (8 h)', dose: '✓' }]),
    ],
  },
}

export const TKD_DAY = {
  kind: 'tkd', title: 'Taekwondo · doble sesión', short: 'Taekwondo AM + PM', duration: 'Mañana y tarde', rpe: '—',
  focus: 'Dos entrenos al día: come bien entre sesiones, hidrátate de más y cuida la rodilla antes y después.',
  blocks: [
    g('Sesiones', [
      { id: 'am', name: 'Entreno de la mañana', dose: 'Taekwondo', required: true },
      { id: 'pm', name: 'Entreno de la tarde', dose: 'Taekwondo', required: true },
    ]),
    g('Cuidado de rodilla', [
      { id: 'iso', name: 'Isométricos antes de entrenar', dose: '5 × 30–45 s' },
      { id: 'stretch', name: 'Estiramiento al terminar', dose: '10 min' },
    ]),
  ],
}

export const TKD_REST = {
  kind: 'rest', title: 'Descanso', short: 'Descanso', duration: '—', rpe: '—',
  focus: 'Domingo sin entreno. Recupera, estira y prepara la semana.',
  blocks: [g('Opcional', [{ name: 'Caminata y flexibilidad suave', dose: '20–30 min' }])],
}

export const KIND_LABEL = { home: 'En casa', gym: 'Gimnasio', rest: 'Descanso', light: 'Suave', tkd: 'Taekwondo' }

/** Devuelve el entreno de un día (o null si ese día no hay plan). Cada ítem lleva un id estable. */
export function getWorkout(key, settings) {
  let w = null
  if (PRESEASON[key]) w = PRESEASON[key]
  else if (key >= (settings?.tkdStart || '2027-01-12')) w = weekday(key) === 0 ? TKD_REST : TKD_DAY
  if (!w) return null
  const blocks = w.blocks.map((b, bi) => ({ ...b, items: b.items.map((it, ii) => ({ ...it, id: it.id || `${bi}-${ii}` })) }))
  return { ...w, key, blocks, required: w.kind !== 'rest' }
}

export function isWorkoutDone(w = {}, plan) {
  if (!plan || !plan.required) return true
  if (plan.kind === 'tkd') return !!(w.done || (w.checks?.am && w.checks?.pm))
  return !!w.done
}

export const PRESEASON_KEYS = Object.keys(PRESEASON)
