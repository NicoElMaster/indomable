import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Play, Square, Siren, Info } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtL, limitFor, sleepHours } from '@shared/rules.js'
import { weekday } from '@shared/dates.js'
import { play } from '../lib/sound'
import { AnimatedNumber, Bar, Button, Chip, ProgressRing, Sheet, celebrate, haptic, useToast } from './ui'
import FoodScan from './FoodScan'

// ---------- Ficha base ----------
function TrackTile({ emoji, color, title, value, sub, progress, done, onOpen, action, over }) {
  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={() => {
        haptic()
        play('tap')
        onOpen?.()
      }}
      whileTap={{ scale: 0.97 }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="tile relative flex cursor-pointer flex-col p-3.5 text-left"
      style={done ? { borderColor: `${color}66`, background: `linear-gradient(180deg, ${color}12, #fff 70%)` } : undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="grid size-11 place-items-center rounded-2xl text-2xl" style={{ background: `${color}1c` }}>
          {emoji}
        </div>
        {done ? (
          <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} className="grid size-7 place-items-center rounded-full text-sm font-black text-white" style={{ background: '#3FC46A' }}>
            ✓
          </motion.span>
        ) : (
          action
        )}
      </div>
      <p className="mt-2 text-[12px] font-extrabold tracking-wide text-muted uppercase">{title}</p>
      <p className="text-[19px] leading-tight font-black">{value}</p>
      {sub && <p className="text-[11px] font-bold text-muted">{sub}</p>}
      {progress != null && <Bar value={progress} color={color} over={over} className="mt-2 h-2.5" />}
    </motion.div>
  )
}

const MiniBtn = ({ children, color, onClick }) => (
  <motion.button
    whileTap={{ scale: 0.85 }}
    onClick={(e) => {
      e.stopPropagation()
      haptic()
      onClick()
    }}
    className="btn3d rounded-xl px-2.5 py-1.5 text-[12px] font-black text-white"
    style={{ background: color, '--shade': `${color}aa` }}
  >
    {children}
  </motion.button>
)

// ---------- Agua ----------
function Bottle({ value, size = 1 }) {
  const v = Math.min(1, Math.max(0, value))
  const shape = 'M23 4h18v13c0 5 13 9 13 22v68c0 7-4 11-11 11H21c-7 0-11-4-11-11V39c0-13 13-17 13-22z'
  return (
    <svg width={64 * size} height={122 * size} viewBox="0 0 64 122" className="shrink-0">
      <defs>
        <clipPath id="bottle-clip">
          <path d={shape} />
        </clipPath>
        <linearGradient id="water-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7DD3FC" />
          <stop offset="1" stopColor="#1FA2FF" />
        </linearGradient>
      </defs>
      <g clipPath="url(#bottle-clip)">
        <rect width="64" height="122" fill="#EAF6FF" />
        <motion.g initial={{ y: 122 }} animate={{ y: 116 - v * 100 }} transition={{ type: 'spring', stiffness: 50, damping: 12 }}>
          <motion.path
            d="M-64 6 Q-56 0 -48 6 T-32 6 T-16 6 T0 6 T16 6 T32 6 T48 6 T64 6 T80 6 T96 6 T112 6 T128 6 V140 H-64 Z"
            fill="url(#water-g)"
            animate={{ x: [0, 32] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
          />
        </motion.g>
      </g>
      <path d={shape} fill="none" stroke="#1FA2FF" strokeOpacity=".5" strokeWidth="2.5" />
      <rect x="21" y="1" width="22" height="6" rx="2" fill="#1FA2FF" />
    </svg>
  )
}

function useAdd(dateKey, field, goal, label, emoji) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  return (n) => {
    const cur = days[dateKey]?.[field] || 0
    if (n > 0) play('check')
    if (cur < goal && cur + n >= goal) {
      celebrate()
      toast(`¡${label} cumplido! +10 XP`, emoji)
    }
    updateDay(dateKey, (d) => {
      d[field] = Math.max(0, (d[field] || 0) + n)
    })
  }
}

export function WaterTile({ dateKey }) {
  const { days, settings } = useStore()
  const [open, setOpen] = useState(false)
  const water = days[dateKey]?.water || 0
  const add = useAdd(dateKey, 'water', settings.waterGoal, 'Agua', '💧')
  return (
    <>
      <TrackTile
        emoji="💧"
        color="#22B8F0"
        title="Agua"
        value={`${(water / 1000).toLocaleString('es-CO', { maximumFractionDigits: 2 })} / ${settings.waterGoal / 1000} L`}
        progress={water / settings.waterGoal}
        done={water >= settings.waterGoal}
        onOpen={() => setOpen(true)}
        action={<MiniBtn color="#22B8F0" onClick={() => add(settings.glass)}>+{settings.glass}</MiniBtn>}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="💧 Agua">
        <div className="flex items-center gap-5">
          <Bottle value={water / settings.waterGoal} size={1.2} />
          <div className="flex-1">
            <p className="text-4xl font-black">
              <AnimatedNumber value={water / 1000} decimals={2} />
              <span className="text-lg text-muted"> / {settings.waterGoal / 1000} L</span>
            </p>
            <p className="mb-3 font-bold text-muted">{water >= settings.waterGoal ? '¡Meta cumplida!' : `Te faltan ${fmtL(settings.waterGoal - water)}`}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button color="aqua" small onClick={() => add(settings.glass)}>+ Vaso</Button>
              <Button color="aqua" small onClick={() => add(500)}>+ 500 ml</Button>
              <Button color="aqua" small onClick={() => add(1000)}>+ 1 L</Button>
              <Button variant="ghost" small onClick={() => add(-settings.glass)}>− Vaso</Button>
            </div>
          </div>
        </div>
        <div className="h-4" />
      </Sheet>
    </>
  )
}

// ---------- Proteína ----------
const FOODS = [
  { id: 'huevo', emoji: '🥚', name: 'Huevo', g: 6 },
  { id: 'pollo', emoji: '🍗', name: 'Pollo 100 g', g: 31 },
  { id: 'atun', emoji: '🐟', name: 'Atún (lata)', g: 25 },
  { id: 'batido', emoji: '🥤', name: 'Batido (scoop)', g: 24 },
  { id: 'carne', emoji: '🥩', name: 'Carne 100 g', g: 26 },
  { id: 'yogur', emoji: '🥛', name: 'Yogur griego', g: 10 },
  { id: 'lentejas', emoji: '🫘', name: 'Lentejas (taza)', g: 18 },
  { id: 'queso', emoji: '🧀', name: 'Queso (tajada)', g: 7 },
  { id: 'leche', emoji: '🥛', name: 'Leche (vaso)', g: 8 },
]

export function ProteinTile({ dateKey }) {
  const { days, settings, updateDay } = useStore()
  const [open, setOpen] = useState(false)
  const toast = useToast()
  const prot = days[dateKey]?.protein || 0
  const log = days[dateKey]?.proteinLog || []
  const add = (f) => {
    play('coin')
    if (prot < settings.proteinGoal && prot + f.g >= settings.proteinGoal) {
      celebrate()
      toast('¡Proteína cumplida! +10 XP', '🍗')
    }
    updateDay(dateKey, (d) => {
      d.protein = (d.protein || 0) + f.g
      d.proteinLog = [...(d.proteinLog || []), `${f.id}:${f.g}`].slice(-30)
    })
  }
  const undo = () =>
    updateDay(dateKey, (d) => {
      const [id, g] = String((d.proteinLog || []).pop() || '').split(':')
      const grams = g ? Number(g) : FOODS.find((x) => x.id === id)?.g ?? 5
      d.protein = Math.max(0, (d.protein || 0) - grams)
    })
  const emojiOf = (entry) => {
    const id = String(entry).split(':')[0]
    return id === 'foto' ? '📸' : FOODS.find((f) => f.id === id)?.emoji || '➕'
  }
  return (
    <>
      <TrackTile
        emoji="🍗"
        color="#FF7A45"
        title="Proteína"
        value={`${prot} / ${settings.proteinGoal} g`}
        progress={prot / settings.proteinGoal}
        done={prot >= settings.proteinGoal}
        onOpen={() => setOpen(true)}
        action={<MiniBtn color="#FF7A45" onClick={() => setOpen(true)}>+</MiniBtn>}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="🍗 Proteína">
        <div className="mb-4 flex items-center gap-4">
          <ProgressRing value={prot / settings.proteinGoal} size={96} stroke={11} color="#FF7A45" color2="#FFC93C">
            <div className="text-center">
              <p className="text-2xl leading-none font-black">{prot}</p>
              <p className="text-[11px] font-bold text-muted">de {settings.proteinGoal} g</p>
            </div>
          </ProgressRing>
          <div className="text-sm font-bold text-muted">
            <p>Toca lo que comiste. Repártela en 4–5 comidas.</p>
            <div className="mt-1 flex flex-wrap gap-1 text-lg">{log.slice(-12).map((entry, i) => <span key={i}>{emojiOf(entry)}</span>)}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {FOODS.map((f) => (
            <motion.button key={f.id} whileTap={{ scale: 0.9 }} onClick={() => add(f)} className="tile flex flex-col items-center px-1 py-2.5">
              <span className="text-3xl">{f.emoji}</span>
              <span className="mt-1 text-[11px] leading-tight font-extrabold">{f.name}</span>
              <span className="text-xs font-black text-[#FF7A45]">+{f.g} g</span>
            </motion.button>
          ))}
        </div>
        <FoodScan onAdd={(g) => add({ id: 'foto', g })} />
        <div className="mt-3 grid grid-cols-3 gap-2 pb-3">
          <Button color="orange" small onClick={() => add({ id: 'mas5', g: 5 })}>+5 g</Button>
          <Button color="orange" small onClick={() => add({ id: 'mas10', g: 10 })}>+10 g</Button>
          <Button variant="ghost" small onClick={undo} disabled={!log.length}>Deshacer</Button>
        </div>
      </Sheet>
    </>
  )
}

// ---------- Estudio ----------
const TIMER_KEY = 'indomable:timer'
const readTimer = () => {
  try {
    return JSON.parse(localStorage.getItem(TIMER_KEY))
  } catch {
    return null
  }
}
const mmss = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
// Estado compartido del cronómetro entre fichas
const timerListeners = new Set()
const setTimerGlobal = (t) => {
  if (t) localStorage.setItem(TIMER_KEY, JSON.stringify(t))
  else localStorage.removeItem(TIMER_KEY)
  timerListeners.forEach((f) => f(t))
}
function useTimer() {
  const [t, setT] = useState(readTimer)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    timerListeners.add(setT)
    return () => timerListeners.delete(setT)
  }, [])
  useEffect(() => {
    if (!t) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [t])
  return [t, now]
}

const SUBJECTS = {
  studyAi: { label: 'IA', long: 'Inteligencia Artificial', emoji: '🧠', color: '#9B6BFF', goalKey: 'studyAiGoal' },
  studyEn: { label: 'Inglés', long: 'Inglés', emoji: '🇺🇸', color: '#FF6FA5', goalKey: 'studyEnGoal' },
}

export function StudyTile({ dateKey, subject }) {
  const sub = SUBJECTS[subject]
  const { days, settings, updateDay, today } = useStore()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [timer, now] = useTimer()
  const v = days[dateKey]?.[subject] || 0
  const goal = settings[sub.goalKey]
  const add = useAdd(dateKey, subject, goal, sub.long, sub.emoji)
  const running = timer?.subject === subject
  const start = () => {
    if (timer) return toast('Ya tienes otro cronómetro corriendo', '⏱️')
    play('whoosh')
    setTimerGlobal({ subject, start: Date.now() })
  }
  const stop = () => {
    const min = Math.round((Date.now() - timer.start) / 60000)
    setTimerGlobal(null)
    if (min < 1) return toast('Menos de 1 minuto: no se guardó', '⏱️')
    const cur = days[today]?.[subject] || 0
    updateDay(today, (d) => {
      d[subject] = (d[subject] || 0) + min
    })
    if (cur < goal && cur + min >= goal) celebrate()
    else play('check')
    toast(`+${min} min de ${sub.long}`, '⏱️')
  }
  return (
    <>
      <TrackTile
        emoji={sub.emoji}
        color={sub.color}
        title={sub.label}
        value={running ? mmss(now - timer.start) : `${v} / ${goal} min`}
        sub={running ? 'Cronómetro corriendo…' : undefined}
        progress={v / goal}
        done={v >= goal && !running}
        onOpen={() => setOpen(true)}
        action={
          running ? (
            <MiniBtn color={sub.color} onClick={stop}>
              <Square size={12} fill="currentColor" />
            </MiniBtn>
          ) : (
            <MiniBtn color={sub.color} onClick={start}>
              <Play size={12} fill="currentColor" />
            </MiniBtn>
          )
        }
      />
      <Sheet open={open} onClose={() => setOpen(false)} title={`${sub.emoji} ${sub.long}`}>
        <div className="flex flex-col items-center">
          <ProgressRing value={running ? ((now - timer.start) / 60000 + v) / goal : v / goal} size={170} stroke={14} color={sub.color}>
            <div className="text-center">
              {running ? (
                <>
                  <p className="tabular text-4xl font-black">{mmss(now - timer.start)}</p>
                  <p className="text-xs font-bold text-muted">estudiando…</p>
                </>
              ) : (
                <>
                  <p className="text-4xl font-black">{v}</p>
                  <p className="text-xs font-bold text-muted">de {goal} min</p>
                </>
              )}
            </div>
          </ProgressRing>
          <div className="mt-4 w-full">
            {running ? (
              <Button color="red" className="w-full" onClick={stop}>
                <Square size={16} fill="currentColor" /> Parar y guardar
              </Button>
            ) : (
              <Button color={subject === 'studyAi' ? 'purple' : 'pink'} className="w-full" onClick={start}>
                <Play size={16} fill="currentColor" /> Empezar cronómetro
              </Button>
            )}
          </div>
          <div className="mt-3 grid w-full grid-cols-4 gap-2 pb-3">
            {[10, 15, 30].map((m) => (
              <Button key={m} variant="ghost" small onClick={() => add(m)}>+{m}</Button>
            ))}
            <Button variant="ghost" small onClick={() => add(-5)}>−5</Button>
          </div>
        </div>
      </Sheet>
    </>
  )
}

// ---------- Sueño ----------
export function SleepTile({ dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const sl = days[dateKey]?.sleep
  const h = sleepHours(sl)
  const [bed, setBed] = useState(sl?.bed || '22:30')
  const [wake, setWake] = useState(sl?.wake || '06:00')
  useEffect(() => {
    if (open) {
      setBed(sl?.bed || '22:30')
      setWake(sl?.wake || '06:00')
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const preview = sleepHours({ bed, wake })
  const save = () => {
    updateDay(dateKey, (d) => {
      d.sleep = { bed, wake }
    })
    if (preview >= 7) {
      celebrate()
      toast('Dormiste bien: hábito cumplido', '😴')
    } else toast('Sueño guardado. Hoy acuéstate más temprano', '🌙')
    setOpen(false)
  }
  const fmtH = (x) => `${Math.floor(x)} h ${Math.round((x % 1) * 60)} min`
  return (
    <>
      <TrackTile
        emoji="🌙"
        color="#7C6CF2"
        title="Sueño"
        value={h ? fmtH(h) : 'Registrar'}
        sub={sl ? `${sl.bed} → ${sl.wake}` : 'Anoche'}
        progress={h ? Math.min(1, h / 8) : 0}
        done={h >= 7}
        onOpen={() => setOpen(true)}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="🌙 ¿Cómo dormiste?">
        <div className="grid grid-cols-2 gap-3">
          <label className="tile p-3 text-center">
            <span className="text-2xl">🛏️</span>
            <p className="text-xs font-extrabold text-muted uppercase">Me acosté</p>
            <input type="time" value={bed} onChange={(e) => setBed(e.target.value)} className="w-full bg-transparent text-center text-2xl font-black outline-none" />
          </label>
          <label className="tile p-3 text-center">
            <span className="text-2xl">⏰</span>
            <p className="text-xs font-extrabold text-muted uppercase">Me levanté</p>
            <input type="time" value={wake} onChange={(e) => setWake(e.target.value)} className="w-full bg-transparent text-center text-2xl font-black outline-none" />
          </label>
        </div>
        <motion.div key={preview} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="my-4 text-center">
          <p className="text-4xl font-black" style={{ color: preview >= 7 ? '#3FC46A' : preview >= 6 ? '#FF9F1C' : '#FF4D4F' }}>
            {preview ? fmtH(preview) : '—'}
          </p>
          <p className="font-bold text-muted">{preview >= 7 ? '¡Bien! Recuperación al máximo' : 'Meta: 7–8 horas para recuperar y bajar de peso'}</p>
        </motion.div>
        <Button color="purple" className="mb-3 w-full" onClick={save}>
          Guardar
        </Button>
      </Sheet>
    </>
  )
}

// ---------- Redes y videojuegos ----------
const LIMITS = {
  social: { emoji: '📱', title: 'Redes', color: '#FF9F1C', field: 'social', okField: 'socialOk', limitKey: 'socialLimit', tip: 'Ajustes → Bienestar digital → Temporizadores de apps: pon 1 h a Instagram, TikTok, etc.' },
  games: { emoji: '🎮', title: 'Videojuegos', color: '#3FC46A', field: 'games', okField: 'gamesOk', limitKey: 'gamesLimit', tip: 'Pon un temporizador de 1 h a tus juegos en Bienestar digital, o una alarma al empezar a jugar.' },
}

export function LimitTile({ dateKey, kind }) {
  const L = LIMITS[kind]
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const day = days[dateKey] || {}
  const used = day[L.field] || 0
  const limit = limitFor(settings, kind, dateKey)
  const digital = settings.digitalSunday && weekday(dateKey) === 0
  const over = used > limit
  const ok = day[L.okField]
  const add = (m) => {
    play('tap')
    updateDay(dateKey, (d) => {
      d[L.field] = Math.max(0, (d[L.field] || 0) + m)
      if (d[L.field] > limit) d[L.okField] = false
    })
    if (used <= limit && used + m > limit) toast(`Te pasaste del límite de ${L.title.toLowerCase()}`, '⚠️')
  }
  const checkin = (v) => {
    updateDay(dateKey, (d) => {
      if (v == null) delete d[L.okField]
      else d[L.okField] = v
    })
    if (v === true) {
      celebrate()
      toast(`${L.title} bajo control. +10 XP`, L.emoji)
    }
  }
  return (
    <>
      <TrackTile
        emoji={L.emoji}
        color={L.color}
        title={digital ? `${L.title} · domingo` : L.title}
        value={digital ? (used ? `${used} min 😬` : '0 min 🙌') : `${used} / ${limit} min`}
        sub={ok == null ? 'Falta el check-in' : ok && !over ? 'Check-in ✓' : 'Hoy te pasaste'}
        progress={digital ? (used ? 1 : 0) : used / limit}
        over={over}
        done={ok === true && !over}
        onOpen={() => setOpen(true)}
        action={<MiniBtn color={L.color} onClick={() => add(15)}>+15</MiniBtn>}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title={`${L.emoji} ${L.title}`}>
        <p className="text-4xl font-black">
          <AnimatedNumber value={used} />
          <span className="text-lg text-muted"> / {limit} min</span>
        </p>
        <p className={`mb-2 font-extrabold ${over ? 'text-hong' : 'text-muted'}`}>{digital ? (used ? 'Hoy es domingo digital: cero es la meta' : 'Domingo digital: hoy nada de esto 🙌') : over ? `Te pasaste ${used - limit} min` : `Te quedan ${limit - used} min`}</p>
        <Bar value={digital ? (used ? 1 : 0) : used / limit} color={L.color} over={over} className="h-4" />
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[5, 15, 30].map((m) => (
            <Button key={m} variant="ghost" small onClick={() => add(m)}>+{m}</Button>
          ))}
          <Button variant="ghost" small onClick={() => add(-5)}>−5</Button>
        </div>
        <div className="mt-4 rounded-3xl bg-paper p-4">
          {ok == null ? (
            <>
              <p className="mb-3 font-extrabold">Al final del día: ¿respetaste la hora?</p>
              <div className="grid grid-cols-2 gap-2">
                <Button color="green" disabled={over} onClick={() => checkin(true)}>Sí, cumplí</Button>
                <Button color="red" onClick={() => checkin(false)}>Me pasé</Button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <p className="font-extrabold">{ok && !over ? '✅ Cumpliste hoy' : '❌ Hoy te pasaste. Mañana lo recuperas'}</p>
              <button className="text-xs font-bold text-muted underline" onClick={() => checkin(null)}>Deshacer</button>
            </div>
          )}
        </div>
        <p className="mt-3 mb-3 flex gap-2 text-xs leading-relaxed font-semibold text-muted">
          <Info size={14} className="mt-0.5 shrink-0" />
          {L.tip}
        </p>
      </Sheet>
    </>
  )
}

// ---------- NoFap ----------
export function NoFapTile({ dateKey, onSos }) {
  const { days, updateDay, stats } = useStore()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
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
    <>
      <TrackTile
        emoji="🛡️"
        color="#9B6BFF"
        title="NoFap"
        value={`${cur} ${cur === 1 ? 'día' : 'días'}`}
        sub={v === true ? 'Check-in ✓' : v === false ? 'Hoy recaíste' : `Récord ${best}`}
        progress={Math.min(1, cur / 90)}
        done={v === true}
        onOpen={() => setOpen(true)}
        action={v == null && <MiniBtn color="#9B6BFF" onClick={() => set(true)}>✓</MiniBtn>}
      />
      <Sheet
        open={open}
        onClose={() => {
          setOpen(false)
          setConfirm(false)
        }}
        title="🛡️ NoFap"
      >
        <div className="flex items-center gap-4">
          <ProgressRing value={Math.min(1, cur / 90)} size={110} stroke={11} color="#9B6BFF" color2="#1FA2FF">
            <div className="text-center">
              <p className="text-4xl leading-none font-black">{cur}</p>
              <p className="text-[11px] font-bold text-muted">días</p>
            </div>
          </ProgressRing>
          <div className="font-bold text-muted">
            <p>Récord: <b className="text-ink">{best}</b> días</p>
            <p>Meta: <b className="text-ink">90</b> días</p>
            <p className="mt-1 text-xs">Autocontrol (Guk Gi): domina tus impulsos.</p>
          </div>
        </div>
        <div className="mt-4">
          <AnimatePresence mode="wait">
            {v === true ? (
              <motion.div key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-between rounded-3xl bg-[#F1EBFF] p-4">
                <span className="font-extrabold">🛡️ Hoy te mantuviste firme</span>
                <button className="text-xs font-bold text-muted underline" onClick={() => set(undefined)}>Deshacer</button>
              </motion.div>
            ) : v === false ? (
              <motion.div key="no" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-3xl bg-paper p-4">
                <p className="font-extrabold">Hoy caíste. Mañana empieza una racha nueva.</p>
                <button className="mt-1 text-xs font-bold text-muted underline" onClick={() => set(undefined)}>Deshacer</button>
              </motion.div>
            ) : confirm ? (
              <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-3xl bg-paper p-4">
                <p className="mb-3 font-bold">¿Seguro? Tu racha vuelve a 0. Ser honesto también es disciplina.</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="ghost" onClick={() => setConfirm(false)}>Cancelar</Button>
                  <Button color="red" onClick={() => { setConfirm(false); set(false) }}>Sí, recaí</Button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                <Button color="purple" className="w-full" onClick={() => set(true)}>🛡️ Hoy me mantuve firme</Button>
                <button className="w-full py-1 text-center text-xs font-bold text-muted" onClick={() => setConfirm(true)}>Recaí hoy</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <Button color="pink" className="mt-3 mb-3 w-full" onClick={() => { setOpen(false); onSos() }}>
          <Siren size={18} /> Tengo ganas · SOS
        </Button>
      </Sheet>
    </>
  )
}
