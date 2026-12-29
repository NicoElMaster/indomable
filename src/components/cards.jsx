import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Droplet, BrainCircuit, Languages, Smartphone, ShieldCheck, Siren, Dumbbell, Play, Square, Sparkles, ChevronRight, Moon, Info } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtL } from '@shared/rules.js'
import { getWorkout, isWorkoutDone, KIND_LABEL } from '@shared/plan.js'
import { AnimatedNumber, Bar, Button, Card, CardHeader, Check, Chip, HABIT_ICONS, ProgressRing, celebrate, haptic, useToast } from './ui'

export const HABIT_COLORS = {
  read: '#f59e0b',
  meditate: '#22d3ee',
  pray: '#fb7185',
  sleep: '#818cf8',
  clean: '#4ade80',
  flex: '#f97316',
  gratitude: '#e879f9',
  custom: '#facc15',
}

const DoneBadge = () => (
  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
    ✓ Listo
  </motion.span>
)

// ---------------- Agua ----------------
function Bottle({ value }) {
  const v = Math.min(1, Math.max(0, value))
  const shape = 'M23 4h18v13c0 5 13 9 13 22v68c0 7-4 11-11 11H21c-7 0-11-4-11-11V39c0-13 13-17 13-22z'
  return (
    <svg width="64" height="122" viewBox="0 0 64 122" className="shrink-0">
      <defs>
        <clipPath id="bottle-clip">
          <path d={shape} />
        </clipPath>
        <linearGradient id="water-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <g clipPath="url(#bottle-clip)">
        <rect width="64" height="122" fill="rgba(255,255,255,0.05)" />
        <motion.g initial={{ y: 122 }} animate={{ y: 116 - v * 100 }} transition={{ type: 'spring', stiffness: 50, damping: 12 }}>
          <motion.path
            d="M-64 6 Q-56 0 -48 6 T-32 6 T-16 6 T0 6 T16 6 T32 6 T48 6 T64 6 T80 6 T96 6 T112 6 T128 6 V140 H-64 Z"
            fill="url(#water-g)"
            animate={{ x: [0, 32] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
          />
        </motion.g>
      </g>
      <path d={shape} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
      <rect x="21" y="1" width="22" height="6" rx="2" fill="rgba(255,255,255,0.35)" />
    </svg>
  )
}

export function WaterCard({ dateKey }) {
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  const water = days[dateKey]?.water || 0
  const goal = settings.waterGoal
  const add = (ml) => {
    if (water < goal && water + ml >= goal) {
      celebrate()
      toast('¡Meta de agua cumplida! +10 XP', '💧')
    }
    updateDay(dateKey, (d) => {
      d.water = Math.max(0, (d.water || 0) + ml)
    })
  }
  const glasses = Math.ceil(goal / settings.glass)
  const filled = Math.floor(water / settings.glass)
  return (
    <Card id="water">
      <CardHeader icon={Droplet} color="#38bdf8" title="Agua" subtitle={`Meta ${fmtL(goal)} · vaso de ${settings.glass} ml`} right={water >= goal && <DoneBadge />} />
      <div className="flex items-center gap-4">
        <Bottle value={water / goal} />
        <div className="min-w-0 flex-1">
          <p className="text-3xl font-extrabold">
            <AnimatedNumber value={water / 1000} decimals={2} />
            <span className="text-base font-semibold text-white/40"> / {goal / 1000} L</span>
          </p>
          <div className="my-2.5 flex flex-wrap gap-1.5">
            {Array.from({ length: glasses }).map((_, i) => (
              <motion.span
                key={i}
                animate={{ backgroundColor: i < filled ? '#38bdf8' : 'rgba(255,255,255,0.1)', scale: i === filled - 1 ? [1, 1.5, 1] : 1 }}
                className="size-2.5 rounded-full"
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip color="#38bdf8" onClick={() => add(settings.glass)}>
              + Vaso
            </Chip>
            <Chip color="#38bdf8" onClick={() => add(500)}>
              + 500 ml
            </Chip>
            <Chip onClick={() => add(-settings.glass)}>−</Chip>
          </div>
        </div>
      </div>
    </Card>
  )
}

// ---------------- Estudio ----------------
const SUBJECTS = [
  { id: 'studyAi', label: 'Inteligencia Artificial', goalKey: 'studyAiGoal', color: '#a78bfa', icon: BrainCircuit },
  { id: 'studyEn', label: 'Inglés', goalKey: 'studyEnGoal', color: '#f472b6', icon: Languages },
]
const TIMER_KEY = 'indomable:timer'
const readTimer = () => {
  try {
    return JSON.parse(localStorage.getItem(TIMER_KEY))
  } catch {
    return null
  }
}
const mmss = (ms) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function StudyCard({ dateKey }) {
  const { days, settings, updateDay, today } = useStore()
  const toast = useToast()
  const [timer, setTimer] = useState(readTimer)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!timer) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timer])

  const day = days[dateKey] || {}
  const add = (sub, min) => {
    const goal = settings[sub.goalKey]
    const cur = day[sub.id] || 0
    if (cur < goal && cur + min >= goal) {
      celebrate()
      toast(`¡${sub.label}: meta cumplida! +10 XP`, '🧠')
    }
    updateDay(dateKey, (d) => {
      d[sub.id] = Math.max(0, (d[sub.id] || 0) + min)
    })
  }
  const start = (sub) => {
    const t = { subject: sub.id, start: Date.now() }
    localStorage.setItem(TIMER_KEY, JSON.stringify(t))
    setTimer(t)
    setNow(Date.now())
  }
  const stop = () => {
    const sub = SUBJECTS.find((s) => s.id === timer.subject)
    const min = Math.round((Date.now() - timer.start) / 60000)
    localStorage.removeItem(TIMER_KEY)
    setTimer(null)
    if (min >= 1) {
      // el tiempo se suma al día de hoy, aunque estés viendo otro día
      const goal = settings[sub.goalKey]
      const cur = days[today]?.[sub.id] || 0
      updateDay(today, (d) => {
        d[sub.id] = (d[sub.id] || 0) + min
      })
      if (cur < goal && cur + min >= goal) celebrate()
      toast(`+${min} min de ${sub.label}`, '⏱️')
    } else toast('Menos de 1 minuto: no se guardó', '⏱️')
  }

  const total = SUBJECTS.reduce((a, s) => a + Math.min(1, (day[s.id] || 0) / settings[s.goalKey]), 0) / SUBJECTS.length
  return (
    <Card id="study">
      <CardHeader icon={BrainCircuit} color="#a78bfa" title="Estudio" subtitle="Un poco cada día, sin excusas" right={total >= 1 && <DoneBadge />} />
      <div className="space-y-4">
        {SUBJECTS.map((sub) => {
          const v = day[sub.id] || 0
          const goal = settings[sub.goalKey]
          const running = timer?.subject === sub.id
          const Icon = sub.icon
          return (
            <div key={sub.id}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon size={15} style={{ color: sub.color }} /> {sub.label}
                </span>
                <span className="tabular text-sm text-white/60">
                  <b className="text-white">{v}</b> / {goal} min
                </span>
              </div>
              <Bar value={v / goal} color={sub.color} />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {[10, 15, 30].map((m) => (
                  <Chip key={m} color={sub.color} onClick={() => add(sub, m)}>
                    +{m}
                  </Chip>
                ))}
                <Chip onClick={() => add(sub, -5)}>−5</Chip>
                <div className="flex-1" />
                {running ? (
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={stop}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold text-ink-950"
                    style={{ background: sub.color }}
                  >
                    <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                      <Square size={12} fill="currentColor" />
                    </motion.span>
                    <span className="tabular">{mmss(now - timer.start)}</span>
                  </motion.button>
                ) : (
                  <Chip onClick={() => (timer ? toast('Ya tienes otro cronómetro corriendo', '⏱️') : start(sub))}>
                    <span className="flex items-center gap-1">
                      <Play size={12} fill="currentColor" /> Cronómetro
                    </span>
                  </Chip>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

// ---------------- Redes sociales ----------------
export function SocialCard({ dateKey }) {
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  const day = days[dateKey] || {}
  const used = day.social || 0
  const limit = settings.socialLimit
  const over = used > limit
  const add = (m) =>
    updateDay(dateKey, (d) => {
      d.social = Math.max(0, (d.social || 0) + m)
      if (d.social > limit) d.socialOk = false
    })
  const checkin = (ok) => {
    updateDay(dateKey, (d) => {
      d.socialOk = ok
    })
    if (ok) {
      celebrate()
      toast('Redes bajo control. +10 XP', '📵')
    }
  }
  return (
    <Card id="social">
      <CardHeader icon={Smartphone} color="#f59e0b" title="Redes sociales" subtitle={`Límite: ${limit} min al día`} right={day.socialOk === true && !over && <DoneBadge />} />
      <div className="mb-2 flex items-end justify-between">
        <p className="text-3xl font-extrabold">
          <AnimatedNumber value={used} />
          <span className="text-base font-semibold text-white/40"> min usados</span>
        </p>
        <p className={`text-sm font-semibold ${over ? 'text-red-400' : 'text-white/60'}`}>
          {over ? `Te pasaste ${used - limit} min` : `Te quedan ${limit - used} min`}
        </p>
      </div>
      <Bar value={used / limit} color="#f59e0b" over={over} className="h-2.5" />
      <div className="mt-3 flex flex-wrap gap-2">
        {[5, 15, 30].map((m) => (
          <Chip key={m} color="#f59e0b" onClick={() => add(m)}>
            +{m} min
          </Chip>
        ))}
        <Chip onClick={() => add(-5)}>−5</Chip>
      </div>
      <div className="mt-4 rounded-2xl bg-white/5 p-3">
        {day.socialOk == null ? (
          <>
            <p className="mb-2 text-sm font-semibold">Al final del día: ¿respetaste el límite?</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="done" disabled={over} onClick={() => checkin(true)}>
                Sí, cumplí
              </Button>
              <Button variant="danger" onClick={() => checkin(false)}>
                Me pasé
              </Button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">{day.socialOk && !over ? '✓ Cumpliste el límite hoy' : '✗ Hoy te pasaste. Mañana lo recuperas.'}</p>
            <button className="text-xs text-white/40 underline" onClick={() => updateDay(dateKey, (d) => delete d.socialOk)}>
              Deshacer
            </button>
          </div>
        )}
      </div>
      <p className="mt-3 flex gap-2 text-xs leading-relaxed text-white/45">
        <Info size={14} className="mt-0.5 shrink-0" />
        Para que Android te bloquee las apps al llegar a 1 h: Ajustes → Bienestar digital → Temporizadores de apps.
      </p>
    </Card>
  )
}

// ---------------- NoFap ----------------
export function NoFapCard({ dateKey, onSos }) {
  const { days, updateDay, stats } = useStore()
  const toast = useToast()
  const [confirmRelapse, setConfirmRelapse] = useState(false)
  const v = days[dateKey]?.nofap
  const { cur, best } = stats.streaks.nofap
  const set = (val) => {
    updateDay(dateKey, (d) => {
      if (val === undefined) delete d.nofap
      else d.nofap = val
    })
    if (val === true) {
      celebrate()
      toast('Un día más de autocontrol. +10 XP', '🛡️')
    }
    if (val === false) toast('Caer siete veces, levantarse ocho.', '🥋')
  }
  return (
    <section id="nofap" className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#2b1660] via-[#1a1236] to-[#0f1630] p-4">
      <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-violet-500/20 blur-3xl" />
      <CardHeader icon={ShieldCheck} color="#c4b5fd" title="NoFap" subtitle="Autocontrol · Guk Gi" right={v === true && <DoneBadge />} />
      <div className="flex items-center gap-4">
        <ProgressRing value={Math.min(1, cur / 90)} size={96} stroke={8} from="#8b5cf6" to="#60a5fa">
          <div className="text-center">
            <p className="text-3xl leading-none font-extrabold">
              <AnimatedNumber value={cur} />
            </p>
            <p className="text-[10px] font-bold tracking-wider text-white/50 uppercase">días</p>
          </div>
        </ProgressRing>
        <div className="flex-1 text-sm">
          <p className="font-semibold">Racha limpia</p>
          <p className="text-white/55">Récord: {best} días · Meta: 90</p>
        </div>
      </div>
      <div className="mt-4">
        <AnimatePresence mode="wait">
          {v === true ? (
            <motion.div key="ok" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center justify-between rounded-2xl bg-white/8 p-3">
              <span className="text-sm font-semibold">🛡️ Hoy te mantuviste firme</span>
              <button className="text-xs text-white/40 underline" onClick={() => set(undefined)}>
                Deshacer
              </button>
            </motion.div>
          ) : v === false ? (
            <motion.div key="no" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-white/8 p-3 text-sm">
              <p className="font-semibold">Hoy caíste. No pasa nada: mañana empieza una racha nueva.</p>
              <button className="mt-1 text-xs text-white/40 underline" onClick={() => set(undefined)}>
                Deshacer
              </button>
            </motion.div>
          ) : confirmRelapse ? (
            <motion.div key="confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl bg-white/8 p-3">
              <p className="mb-2 text-sm">¿Seguro? Tu racha volverá a 0. Ser honesto también es disciplina.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" onClick={() => setConfirmRelapse(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setConfirmRelapse(false)
                    set(false)
                  }}
                >
                  Sí, recaí
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
              <Button variant="blue" className="w-full" onClick={() => set(true)}>
                🛡️ Hoy me mantuve firme
              </Button>
              <button className="w-full text-center text-xs text-white/40" onClick={() => setConfirmRelapse(true)}>
                Recaí hoy
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={() => {
          haptic(30)
          onSos()
        }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/10 py-3 text-sm font-bold text-rose-200"
      >
        <Siren size={16} /> Tengo ganas · SOS
      </motion.button>
    </section>
  )
}

// ---------------- Hábitos ----------------
export function HabitsCard({ dateKey, onJournal }) {
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  const day = days[dateKey] || {}
  const habits = settings.habits.filter((h) => h.active)
  const done = habits.filter((h) => day.habits?.[h.id]).length
  const toggle = (h) => {
    const next = !day.habits?.[h.id]
    updateDay(dateKey, (d) => {
      d.habits = { ...(d.habits || {}), [h.id]: next }
    })
    if (next) {
      toast(`${h.name} ✓ +10 XP`, '✨')
      if (done + 1 === habits.length) celebrate()
    }
  }
  return (
    <Card id="habits">
      <CardHeader
        icon={Sparkles}
        color="#facc15"
        title="Hábitos"
        subtitle={`${done} de ${habits.length} completados`}
        right={
          <ProgressRing value={done / habits.length} size={38} stroke={4} from="#facc15" to="#34d399">
            <span className="text-[10px] font-bold">{Math.round((done / habits.length) * 100)}%</span>
          </ProgressRing>
        }
      />
      <div className="-mx-1 space-y-1">
        {habits.map((h) => {
          const Icon = HABIT_ICONS[h.icon] || HABIT_ICONS.custom
          const color = HABIT_COLORS[h.icon] || HABIT_COLORS.custom
          const isDone = !!day.habits?.[h.id]
          return (
            <motion.button
              key={h.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                haptic()
                if (h.id === 'gratitude' && !isDone) onJournal()
                else toggle(h)
              }}
              className="flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left active:bg-white/5"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: `${color}1f`, color }}>
                <Icon size={18} strokeWidth={2.3} />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold transition-colors ${isDone ? 'text-white/45 line-through decoration-white/30' : ''}`}>{h.name}</p>
                <p className="truncate text-xs text-white/45">{h.detail}</p>
              </div>
              <Check done={isDone} color={color} />
            </motion.button>
          )
        })}
      </div>
    </Card>
  )
}

// ---------------- Entreno ----------------
export function KneeSlider({ dateKey }) {
  const { days, updateDay } = useStore()
  const knee = days[dateKey]?.workout?.knee
  const color = knee == null ? '#ffffff55' : knee <= 3 ? '#34d399' : knee <= 5 ? '#facc15' : '#ef4444'
  const msg = knee == null ? 'Sin registrar' : knee <= 3 ? 'Bien: sigue el plan' : knee <= 5 ? 'Cuidado: baja carga y saltos' : 'Para y consulta a un fisio'
  return (
    <div className="mt-3 rounded-2xl bg-white/5 p-3">
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-semibold">Dolor de rodilla</span>
        <span className="tabular font-bold" style={{ color }}>
          {knee ?? '–'}/10
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="10"
        value={knee ?? 0}
        onChange={(e) =>
          updateDay(dateKey, (d) => {
            d.workout = { ...(d.workout || {}), knee: Number(e.target.value) }
          })
        }
        className="w-full"
      />
      <p className="text-xs" style={{ color }}>
        {msg}
      </p>
    </div>
  )
}

export function WorkoutCard({ dateKey, onOpenPlan }) {
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  const plan = getWorkout(dateKey, settings)
  const w = days[dateKey]?.workout || {}

  if (!plan) {
    return (
      <Card id="workout">
        <CardHeader icon={Dumbbell} color="#ef4444" title="Entreno" subtitle="Calentando motores" />
        <p className="text-sm text-white/60">
          Tu pre-temporada arranca el <b className="text-white">1 de enero</b>. Hoy, si quieres: 20–30 min de caminata y movilidad de cadera.
        </p>
        <button onClick={() => onOpenPlan('2027-01-01')} className="mt-3 flex items-center gap-1 text-sm font-semibold text-orange-300">
          Ver el plan completo <ChevronRight size={16} />
        </button>
      </Card>
    )
  }

  if (plan.kind === 'rest') {
    return (
      <Card id="workout">
        <CardHeader icon={Moon} color="#818cf8" title="Descanso" subtitle="Recuperar también es entrenar" />
        <p className="text-sm text-white/60">{plan.focus}</p>
      </Card>
    )
  }

  const done = isWorkoutDone(w, plan)
  const toggleCheck = (id) => {
    const next = !w.checks?.[id]
    updateDay(dateKey, (d) => {
      d.workout = { ...(d.workout || {}), checks: { ...(d.workout?.checks || {}), [id]: next } }
    })
    if (plan.kind === 'tkd' && next) {
      const other = id === 'am' ? 'pm' : id === 'pm' ? 'am' : null
      if (other && w.checks?.[other]) {
        celebrate('big')
        toast('¡Doble sesión completada! Eres indomable', '🥋')
      } else toast('Sesión registrada', '🥋')
    }
  }
  const complete = () => {
    updateDay(dateKey, (d) => {
      d.workout = { ...(d.workout || {}), done: !done }
    })
    if (!done) {
      celebrate('big')
      toast('¡Sesión completada! +10 XP', '💪')
    }
  }

  return (
    <Card id="workout">
      <CardHeader
        icon={Dumbbell}
        color="#ef4444"
        title={plan.title}
        subtitle={`${KIND_LABEL[plan.kind]} · ${plan.duration}${plan.rpe !== '—' ? ` · esfuerzo ${plan.rpe}` : ''}`}
        right={done && <DoneBadge />}
      />
      {plan.kind === 'tkd' ? (
        <div className="space-y-1">
          {plan.blocks.flatMap((b) => b.items).map((it) => (
            <button key={it.id} onClick={() => toggleCheck(it.id)} className="flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left active:bg-white/5">
              <Check done={!!w.checks?.[it.id]} color={it.required ? '#ef4444' : '#3b82f6'} />
              <div className="flex-1">
                <p className="text-sm font-semibold">{it.name}</p>
                <p className="text-xs text-white/45">{it.dose}</p>
              </div>
              {it.required && <span className="text-[10px] font-bold tracking-wider text-red-300/70 uppercase">Obligatorio</span>}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-white/60">{plan.focus}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => onOpenPlan(dateKey)}>
              Ver rutina <ChevronRight size={16} />
            </Button>
            <Button variant={done ? 'done' : 'primary'} onClick={complete}>
              {done ? '✓ Completada' : 'Completar'}
            </Button>
          </div>
        </>
      )}
      <KneeSlider dateKey={dateKey} />
    </Card>
  )
}
