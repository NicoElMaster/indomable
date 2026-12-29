// Plan de entreno: pre-temporada (1–11 ene 2027) y temporada de taekwondo.
// Cuida el tendón rotuliano: isométricos, fuerza lenta y cardio sin impacto.
import { weekday } from './dates.js'

// Catálogo de ejercicios. img = archivo en /ex (2 cuadros), frames = cuadros a mostrar.
export const EX = {
  walk: { name: 'Caminata rápida', img: 'walk', tip: 'Ritmo en el que hablas con esfuerzo', kind: 'cardio' },
  bike: { name: 'Bici estática', img: 'bike', tip: 'Cadencia 80–90 rpm, resistencia media', kind: 'cardio' },
  elliptical: { name: 'Elíptica', img: 'elliptical', tip: 'Cero impacto: ideal para la rodilla', kind: 'cardio' },
  row: { name: 'Remo en máquina', img: 'row', tip: 'Primero piernas, luego jala con la espalda', kind: 'cardio' },
  rope: { name: 'Cuerda suave', img: 'rope', tip: 'Saltos bajos. Solo si la rodilla está ≤ 2/10', knee: 'care' },
  wallsit: { name: 'Sentadilla isométrica en pared', img: 'squat', frames: [1], tip: 'Espalda pegada a la pared, rodillas a ~60°', knee: 'iso' },
  legextIso: { name: 'Isométrico de cuádriceps (máquina)', img: 'legext', frames: [1], tip: 'Sostén arriba. Peso exigente, dolor ≤ 3/10', knee: 'iso', loaded: true },
  legpress: { name: 'Prensa de piernas', img: 'legpress', tip: '3 s bajando y 3 s subiendo', loaded: true },
  dbbench: { name: 'Press de pecho con mancuernas', img: 'dbbench', tip: 'Codos a 45°, baja controlado', loaded: true },
  latpull: { name: 'Jalón al pecho', img: 'latpull', tip: 'Pecho arriba, lleva la barra a la clavícula', loaded: true },
  rdl: { name: 'Peso muerto rumano', img: 'rdl', tip: 'Cadera atrás, espalda recta, rodilla suave', loaded: true },
  cablerow: { name: 'Remo sentado en polea', img: 'cablerow', tip: 'Junta escápulas al final', loaded: true },
  plank: { name: 'Plancha', img: 'plank', frames: [0], tip: 'Cuerpo en línea, aprieta glúteo y abdomen' },
  sideplank: { name: 'Plancha lateral', img: 'sideplank', frames: [1], tip: 'Cadera arriba, no la dejes caer' },
  chairsquat: { name: 'Sentadilla a silla', img: 'chairsquat', tip: '3 s bajando, toca la silla y sube' },
  pushup: { name: 'Flexiones', img: 'pushup', tip: 'Rodillas al piso si hace falta' },
  glutebridge: { name: 'Puente de glúteo', img: 'glutebridge', tip: 'Aprieta glúteo 1 s arriba' },
  singlebridge: { name: 'Puente a una pierna', img: 'singlebridge', tip: 'Cadera nivelada' },
  deadbug: { name: 'Dead bug', img: 'deadbug', tip: 'Zona lumbar pegada al piso' },
  pallof: { name: 'Pallof press', img: 'pallof', tip: 'No dejes que la polea te gire' },
  hangleg: { name: 'Elevación de piernas colgado', img: 'hangleg', tip: 'Sin balanceo, sube con el abdomen' },
  hipthrust: { name: 'Hip thrust', img: 'hipthrust', tip: 'Mentón abajo, empuja con talones', loaded: true },
  stepup: { name: 'Step-up a caja baja', img: 'stepup', tip: 'Caja a media espinilla, sube lento', loaded: true, knee: 'care' },
  legcurl: { name: 'Curl femoral', img: 'legcurl', tip: 'Baja en 3 segundos', loaded: true },
  calf: { name: 'Elevación de talones', img: 'calf', tip: 'Pausa 1 s arriba', loaded: true },
  abductor: { name: 'Abductores en máquina', img: 'abductor', tip: 'Abre controlado', loaded: true },
  adductor: { name: 'Aductores en máquina', img: 'adductor', tip: 'Cierra sin rebotar', loaded: true },
  bench: { name: 'Press de banca', img: 'bench', tip: 'Pies firmes, escápulas juntas', loaded: true },
  dbrow: { name: 'Remo con mancuerna', img: 'dbrow', tip: 'Codo hacia la cadera', loaded: true },
  dbpress: { name: 'Press militar sentado', img: 'dbpress', tip: 'Abdomen firme, no arquees', loaded: true },
  pullup: { name: 'Dominadas asistidas', img: 'pullup', tip: 'Pecho a la barra, baja lento' },
  facepull: { name: 'Face pull', img: 'facepull', tip: 'Jala hacia la frente, codos altos', loaded: true },
  cablecrunch: { name: 'Crunch en polea', img: 'cablecrunch', tip: 'Enrolla la columna, no la cadera', loaded: true },
  goblet: { name: 'Sentadilla goblet a caja', img: 'goblet', tip: '3 s bajando hasta la caja', loaded: true },
  kbswing: { name: 'Kettlebell swing', img: 'kbswing', tip: 'La fuerza sale de la cadera', loaded: true },
  inclinedb: { name: 'Press inclinado con mancuernas', img: 'inclinedb', tip: 'Banco a 30°', loaded: true },
  revlunge: { name: 'Zancada inversa corta', img: 'revlunge', tip: 'Paso corto. Si duele: puente a una pierna', loaded: true, knee: 'care' },
  farmer: { name: 'Paseo del granjero', img: 'farmer', tip: 'Hombros atrás, pasos cortos', loaded: true },
  hipflexor: { name: 'Estiramiento flexor de cadera', img: 'hipflexor', frames: [0], tip: 'Aprieta el glúteo de atrás' },
  butterfly: { name: 'Mariposa', img: 'butterfly', frames: [0], tip: 'Rodillas hacia el piso, espalda recta' },
  hamstretch: { name: 'Estiramiento de isquios', img: 'hamstretch', frames: [0], tip: 'Inclínate desde la cadera' },
  quadstretch: { name: 'Estiramiento de cuádriceps', img: 'quadstretch', frames: [0], tip: 'Suave, sin dolor en la rodilla' },
  groin: { name: 'Apertura de aductores', img: 'groin', frames: [0], tip: 'Respira y suelta en cada exhalación' },
  hipcircles: { name: 'Círculos de cadera', img: 'hipcircles', tip: 'Amplios y lentos' },
  twist: { name: 'Torsión de columna', img: 'twist', frames: [0], tip: 'Crece hacia arriba y gira' },
  child: { name: 'Postura del niño', img: 'child', frames: [0], tip: 'Respira hacia la espalda' },
  kicks: { name: 'Patadas al aire: bandal, dollyo, ap chagi', tiger: 'kick', tip: 'Altura media, nunca bloquees la rodilla' },
  tkd: { name: 'Entreno de taekwondo', tiger: 'kick', tip: 'Calienta bien y cuida la rodilla' },
  prep: { name: 'Preparación', tiger: 'happy', tip: 'Deja todo listo' },
}

const it = (ex, o = {}) => ({ ex, ...o })
const b = (name, items, extra = {}) => ({ name, items, ...extra })

const STRETCH = (secs = 30, sets = 2) => [
  it('quadstretch', { sets, secs, rest: 10 }),
  it('hamstretch', { sets, secs, rest: 10 }),
  it('butterfly', { sets, secs, rest: 10 }),
]

export const PRESEASON = {
  '2027-01-01': {
    kind: 'home', title: 'Arranque en casa', short: 'Arranque en casa', mins: 50, level: 1, focus: ['cardio', 'core', 'rodilla'],
    blocks: [
      b('Cardio', [it('walk', { mins: 35, zone: 2 })]),
      b('Rodilla', [it('wallsit', { sets: 5, secs: 30, rest: 60 })]),
      b('Circuito', [
        it('chairsquat', { reps: 10, tempo: '3-1-1' }),
        it('pushup', { reps: '8–10' }),
        it('glutebridge', { reps: 12 }),
        it('plank', { secs: 30 }),
        it('sideplank', { secs: 20, note: 'por lado' }),
      ], { circuit: 3, rest: 60 }),
      b('Movilidad', [it('hipflexor', { sets: 2, secs: 30, rest: 10, note: 'por lado' }), it('butterfly', { sets: 2, secs: 30, rest: 10 })]),
    ],
  },
  '2027-01-02': {
    kind: 'gym', title: 'Full body A', short: 'Gym: full body A', mins: 65, level: 2, focus: ['pierna', 'torso', 'cardio'],
    blocks: [
      b('Calentamiento', [it('bike', { mins: 8, zone: 1 }), it('legextIso', { sets: 5, secs: 45, rest: 60 })]),
      b('Fuerza', [
        it('legpress', { sets: 3, reps: 15, rest: 90, rpe: 6, tempo: '3-0-3' }),
        it('dbbench', { sets: 3, reps: 10, rest: 90, rpe: 7 }),
        it('latpull', { sets: 3, reps: 12, rest: 75, rpe: 7 }),
        it('rdl', { sets: 3, reps: 10, rest: 90, rpe: 6 }),
        it('cablerow', { sets: 3, reps: 12, rest: 75, rpe: 7 }),
        it('plank', { sets: 3, secs: 30, rest: 45 }),
      ]),
      b('Cardio', [it('elliptical', { mins: 15, zone: 2 })]),
      b('Estiramiento', STRETCH()),
    ],
  },
  '2027-01-03': {
    kind: 'rest', title: 'Descanso', short: 'Descanso', mins: 25, level: 0, focus: ['movilidad'],
    blocks: [b('Opcional', [it('walk', { mins: 25, zone: 1 }), it('hipflexor', { sets: 2, secs: 30, rest: 10 }), it('butterfly', { sets: 2, secs: 30, rest: 10 })])],
  },
  '2027-01-04': {
    kind: 'gym', title: 'Cardio base + core', short: 'Gym: cardio y core', mins: 60, level: 2, focus: ['cardio', 'core', 'movilidad'],
    blocks: [
      b('Rodilla', [it('wallsit', { sets: 5, secs: 30, rest: 60 })]),
      b('Cardio', [it('bike', { mins: 35, zone: 2 })]),
      b('Core', [
        it('deadbug', { reps: 10 }),
        it('pallof', { reps: 10, note: 'por lado' }),
        it('sideplank', { secs: 25, note: 'por lado' }),
        it('hangleg', { reps: 10 }),
      ], { circuit: 3, rest: 60 }),
      b('Cadera', [it('hipflexor', { sets: 2, secs: 40, rest: 10 }), it('groin', { sets: 2, secs: 40, rest: 10 }), it('butterfly', { sets: 2, secs: 40, rest: 10 }), it('hamstretch', { sets: 2, secs: 40, rest: 10 })]),
    ],
  },
  '2027-01-05': {
    kind: 'gym', title: 'Pierna fuerte', short: 'Gym: pierna', mins: 65, level: 3, focus: ['pierna', 'rodilla'],
    blocks: [
      b('Calentamiento', [it('bike', { mins: 8, zone: 1 }), it('legextIso', { sets: 5, secs: 45, rest: 60 })]),
      b('Fuerza', [
        it('legpress', { sets: 4, reps: 12, rest: 120, rpe: 7, tempo: '3-0-3' }),
        it('rdl', { sets: 3, reps: 10, rest: 90, rpe: 7 }),
        it('hipthrust', { sets: 3, reps: 12, rest: 90, rpe: 7 }),
        it('stepup', { sets: 3, reps: 8, rest: 75, note: 'por pierna' }),
        it('legcurl', { sets: 3, reps: 12, rest: 60 }),
        it('calf', { sets: 3, reps: 15, rest: 45 }),
        it('abductor', { sets: 2, reps: 15, rest: 45 }),
        it('adductor', { sets: 2, reps: 15, rest: 45 }),
      ]),
      b('Vuelta a la calma', [it('bike', { mins: 10, zone: 1 }), ...STRETCH()]),
    ],
  },
  '2027-01-06': {
    kind: 'gym', title: 'Torso + core', short: 'Gym: torso', mins: 60, level: 3, focus: ['torso', 'core', 'cardio'],
    blocks: [
      b('Fuerza', [
        it('bench', { sets: 4, reps: '8–10', rest: 120, rpe: 7 }),
        it('dbrow', { sets: 4, reps: 10, rest: 90, note: 'por brazo' }),
        it('dbpress', { sets: 3, reps: 10, rest: 90 }),
        it('pullup', { sets: 3, reps: 8, rest: 90 }),
        it('facepull', { sets: 3, reps: 15, rest: 60 }),
        it('pushup', { sets: 2, reps: 'máx', rest: 60 }),
      ]),
      b('Core', [it('cablecrunch', { sets: 3, reps: 12, rest: 45 }), it('plank', { sets: 3, secs: 40, rest: 45 })]),
      b('Cardio', [it('row', { mins: 20, zone: 2 })]),
    ],
  },
  '2027-01-07': {
    kind: 'gym', title: 'Intervalos + técnica', short: 'Gym: intervalos', mins: 55, level: 3, focus: ['cardio', 'tecnica'],
    blocks: [
      b('Calentamiento', [it('elliptical', { mins: 10, zone: 1 }), it('wallsit', { sets: 4, secs: 30, rest: 60 })]),
      b('Intervalos', [it('bike', { intervals: { rounds: 8, work: 30, rest: 90 } })]),
      b('Técnica', [it('kicks', { sets: 5, secs: 60, rest: 30 }), it('rope', { sets: 5, secs: 60, rest: 30 })]),
      b('Core y cadera', [it('deadbug', { sets: 3, reps: 10, rest: 30 }), it('butterfly', { sets: 2, secs: 40, rest: 10 }), it('hipflexor', { sets: 2, secs: 40, rest: 10 })]),
    ],
  },
  '2027-01-08': {
    kind: 'gym', title: 'Full body B · potencia', short: 'Gym: full body B', mins: 65, level: 3, focus: ['potencia', 'pierna', 'torso'],
    blocks: [
      b('Calentamiento', [it('bike', { mins: 8, zone: 1 }), it('legextIso', { sets: 5, secs: 45, rest: 60 })]),
      b('Fuerza y potencia', [
        it('goblet', { sets: 4, reps: 10, rest: 90, tempo: '3-1-1' }),
        it('kbswing', { sets: 4, reps: 12, rest: 75 }),
        it('inclinedb', { sets: 3, reps: 10, rest: 90 }),
        it('cablerow', { sets: 3, reps: 12, rest: 75 }),
        it('revlunge', { sets: 3, reps: 8, rest: 75, note: 'por pierna' }),
        it('farmer', { sets: 3, meters: 30, rest: 60 }),
      ]),
      b('Cardio', [it('elliptical', { mins: 15, zone: 2 }), ...STRETCH()]),
    ],
  },
  '2027-01-09': {
    kind: 'gym', title: 'Cardio largo + flexibilidad', short: 'Gym: cardio largo', mins: 75, level: 2, focus: ['cardio', 'movilidad'],
    blocks: [
      b('Rodilla', [it('wallsit', { sets: 5, secs: 30, rest: 60 })]),
      b('Cardio', [it('elliptical', { mins: 45, zone: 2 })]),
      b('Flexibilidad', [
        it('hipflexor', { sets: 3, secs: 40, rest: 10 }),
        it('groin', { sets: 3, secs: 40, rest: 10 }),
        it('butterfly', { sets: 3, secs: 40, rest: 10 }),
        it('hamstretch', { sets: 3, secs: 40, rest: 10 }),
        it('twist', { sets: 2, secs: 30, rest: 10 }),
      ]),
      b('Core', [it('plank', { sets: 2, secs: 45, rest: 30 }), it('deadbug', { sets: 2, reps: 10, rest: 30 })]),
    ],
  },
  '2027-01-10': {
    kind: 'rest', title: 'Descanso total', short: 'Descanso', mins: 0, level: 0, focus: ['descanso'],
    blocks: [b('Deja todo listo', [it('prep', { label: 'Dobok, protecciones y maleta' }), it('prep', { label: 'Comida de la semana planeada' })])],
  },
  '2027-01-11': {
    kind: 'light', title: 'Activación pre-taekwondo', short: 'Activación suave', mins: 40, level: 1, focus: ['cardio', 'tecnica'],
    blocks: [
      b('Activación', [it('bike', { mins: 20, zone: 1 }), it('wallsit', { sets: 5, secs: 30, rest: 60 })]),
      b('Técnica suave', [it('kicks', { sets: 5, secs: 60, rest: 30 })]),
      b('Core', [it('deadbug', { sets: 2, reps: 10, rest: 30 }), it('plank', { sets: 2, secs: 30, rest: 30 })]),
    ],
  },
}

export const TKD_DAY = {
  kind: 'tkd', title: 'Taekwondo · doble sesión', short: 'Taekwondo AM + PM', mins: 180, level: 3, focus: ['tecnica', 'cardio'],
  blocks: [
    b('Antes de entrenar', [it('wallsit', { sets: 5, secs: 30, rest: 60 })]),
    b('Sesiones', [it('tkd', { id: 'am', session: 'am', label: 'Entreno de la mañana' }), it('tkd', { id: 'pm', session: 'pm', label: 'Entreno de la tarde' })]),
    b('Al terminar', STRETCH(30, 2)),
  ],
}

export const TKD_REST = {
  kind: 'rest', title: 'Descanso', short: 'Descanso', mins: 25, level: 0, focus: ['movilidad'],
  blocks: [b('Opcional', [it('walk', { mins: 25, zone: 1 }), it('hipflexor', { sets: 2, secs: 30, rest: 10 }), it('butterfly', { sets: 2, secs: 30, rest: 10 })])],
}

export const KIND_LABEL = { home: 'En casa', gym: 'Gimnasio', rest: 'Descanso', light: 'Suave', tkd: 'Taekwondo' }
export const FOCUS = {
  pierna: '🦵 Pierna', torso: '💪 Torso', core: '🎯 Core', cardio: '❤️ Cardio', movilidad: '🧘 Movilidad',
  tecnica: '🥋 Técnica', rodilla: '🩹 Rodilla', potencia: '⚡ Potencia', descanso: '😴 Descanso',
}

/** Texto corto de la dosis: "4 × 12", "5 × 30 s", "35 min", "8 × 30/90 s". */
export function doseOf(item) {
  if (item.intervals) return `${item.intervals.rounds} × ${item.intervals.work}/${item.intervals.rest} s`
  if (item.mins) return `${item.mins} min`
  if (item.session) return 'Clase'
  if (item.label) return '✓'
  const sets = item.sets ? `${item.sets} × ` : ''
  if (item.secs) return `${sets}${item.secs} s`
  if (item.meters) return `${sets}${item.meters} m`
  return `${sets}${item.reps}`
}

/** Entreno de un día (o null si no hay). Cada ítem lleva id estable y su ficha del catálogo. */
export function getWorkout(key, settings) {
  let w = null
  if (PRESEASON[key]) w = PRESEASON[key]
  else if (key >= (settings?.tkdStart || '2027-01-12')) w = weekday(key) === 0 ? TKD_REST : TKD_DAY
  if (!w) return null
  const blocks = w.blocks.map((bl, bi) => ({
    ...bl,
    items: bl.items.map((x, ii) => {
      const info = EX[x.ex] || { name: x.ex }
      const sets = bl.circuit || x.sets || 1
      return { ...x, id: x.id || `${bi}-${ii}`, info, name: x.label || info.name, sets, dose: doseOf({ ...x, sets: bl.circuit ? undefined : x.sets }) }
    }),
  }))
  const totalSets = blocks.reduce((a, bl) => a + bl.items.reduce((s, x) => s + (x.session ? 0 : x.sets), 0), 0)
  return { ...w, key, blocks, totalSets, required: w.kind !== 'rest' }
}

export function isWorkoutDone(w = {}, plan) {
  if (!plan || !plan.required) return true
  if (plan.kind === 'tkd') return !!(w.done || (w.checks?.am && w.checks?.pm))
  return !!w.done
}

export const PRESEASON_KEYS = Object.keys(PRESEASON)
