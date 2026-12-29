import { useState } from 'react'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Scale } from 'lucide-react'
import { useStore } from '../lib/store'
import { BELTS } from '@shared/rules.js'
import { pad } from '@shared/dates.js'
import { AnimatedNumber, Bar, Button, Card, CardHeader, haptic, useToast, celebrate } from '../components/ui'

const STREAKS = [
  { id: 'perfect', label: 'Indomable', emoji: '🔥', color: '#ff5a1f' },
  { id: 'nofap', label: 'NoFap', emoji: '🛡️', color: '#a78bfa' },
  { id: 'workout', label: 'Entreno', emoji: '🥋', color: '#ef4444' },
  { id: 'water', label: 'Agua', emoji: '💧', color: '#38bdf8' },
  { id: 'study', label: 'Estudio', emoji: '🧠', color: '#f472b6' },
  { id: 'social', label: 'Redes', emoji: '📵', color: '#f59e0b' },
]

function BeltCard() {
  const { stats } = useStore()
  const b = stats.belt
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-white/8 bg-gradient-to-br from-ink-800 to-ink-900 p-5">
      <p className="text-[11px] font-bold tracking-[0.2em] text-white/45 uppercase">Tu cinturón</p>
      <div className="mt-2 flex items-center gap-4">
        <motion.svg
          viewBox="0 0 120 64"
          width="116"
          height="62"
          initial={{ rotate: -10, scale: 0.7 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 12 }}
          className="shrink-0"
          style={{ filter: `drop-shadow(0 8px 18px ${b.color}55)` }}
        >
          <rect x="2" y="12" width="116" height="16" rx="4" fill={b.color} />
          <rect x="2" y="12" width="116" height="16" rx="4" fill="url(#belt-shade)" />
          <path d="M53 26 L38 60 L50 62 L60 32 Z" fill={b.color} />
          <path d="M67 26 L82 60 L70 62 L60 32 Z" fill={b.color} />
          <path d="M53 26 L38 60 L50 62 L60 32 Z M67 26 L82 60 L70 62 L60 32 Z" fill="#000" opacity=".18" />
          {b.stripe && <path d="M41 53 L51 55 L49 60 L39 58 Z M79 53 L69 55 L71 60 L81 58 Z" fill={b.stripe} />}
          <rect x="49" y="8" width="22" height="24" rx="5" fill={b.color} stroke="#000" strokeOpacity=".25" strokeWidth="1.5" />
          <defs>
            <linearGradient id="belt-shade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".25" />
              <stop offset="1" stopColor="#000" stopOpacity=".2" />
            </linearGradient>
          </defs>
        </motion.svg>
        <div>
          <p className="text-2xl font-extrabold">{b.name}</p>
          <p className="text-sm text-white/55">
            <AnimatedNumber value={stats.xp} /> XP
          </p>
        </div>
      </div>
      {b.next ? (
        <div className="mt-4">
          <Bar value={b.progress} color={b.next.color === '#111114' ? '#d4af37' : b.next.color} className="h-2.5" />
          <p className="mt-1.5 text-xs text-white/50">
            Faltan {(b.next.xp - stats.xp).toLocaleString('es-CO')} XP para cinturón {b.next.name}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-amber-200">Llegaste a lo más alto. Respeto.</p>
      )}
      <div className="mt-4 flex gap-1.5">
        {BELTS.map((x, i) => (
          <span key={x.name} className="h-1.5 flex-1 rounded-full" style={{ background: i <= b.index ? (x.stripe ? x.stripe : x.color) : 'rgba(255,255,255,0.08)' }} />
        ))}
      </div>
      <p className="mt-2 text-[11px] text-white/35">10 XP por cada tarea cumplida · +50 XP por día perfecto</p>
    </section>
  )
}

function Calendar() {
  const { stats, today, settings } = useStore()
  const [month, setMonth] = useState(() => today.slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const daysIn = new Date(y, m, 0).getDate()
  const offset = (first.getDay() + 6) % 7 // lunes primero
  const shift = (n) => {
    const d = new Date(y, m - 1 + n, 1)
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`)
  }
  const cells = []
  for (let i = 0; i < offset; i++) cells.push(null)
  for (let d = 1; d <= daysIn; d++) cells.push(`${month}-${pad(d)}`)
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => shift(-1)} className="grid size-8 place-items-center rounded-full bg-white/6">
          <ChevronLeft size={16} />
        </button>
        <p className="font-bold capitalize">{first.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}</p>
        <button onClick={() => shift(1)} className="grid size-8 place-items-center rounded-full bg-white/6">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold text-white/35">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
        {cells.map((k, i) => {
          if (!k) return <span key={i} />
          const future = k > today
          const sc = future ? 0 : stats.score(k)
          const perfect = sc === 1
          return (
            <motion.div
              key={k}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.008 }}
              className={`relative grid aspect-square place-items-center rounded-lg text-xs font-semibold ${k === today ? 'ring-2 ring-white/70' : ''}`}
              style={{
                background: future ? 'transparent' : perfect ? 'linear-gradient(135deg,#ff2d55,#ffb020)' : sc > 0 ? `rgba(255,90,31,${0.12 + sc * 0.5})` : 'rgba(255,255,255,0.05)',
                color: future ? 'rgba(255,255,255,0.25)' : '#fff',
              }}
            >
              {Number(k.slice(8))}
              {k === settings.challengeStart && <span className="absolute -top-1 -right-1 text-[9px]">🚩</span>}
            </motion.div>
          )
        })}
      </div>
      <div className="mt-3 flex items-center justify-center gap-3 text-[11px] text-white/45">
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-sm bg-white/10" /> 0%
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-sm" style={{ background: 'rgba(255,90,31,0.45)' }} /> parcial
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-sm bg-gradient-to-br from-[#ff2d55] to-[#ffb020]" /> perfecto
        </span>
      </div>
    </Card>
  )
}

function WeightCard() {
  const { stats, settings, today, days, updateDay } = useStore()
  const toast = useToast()
  const [val, setVal] = useState(() => String(days[today]?.weight ?? stats.lastWeight ?? settings.startWeight))
  const pts = stats.weights
  const cur = stats.lastWeight ?? settings.startWeight
  const toGo = Math.max(0, +(cur - settings.goalWeight).toFixed(1))
  const progress = (settings.startWeight - cur) / (settings.startWeight - settings.goalWeight)

  const save = () => {
    const w = parseFloat(String(val).replace(',', '.'))
    if (!(w > 30 && w < 200)) return toast('Escribe un peso válido', '⚠️')
    const before = stats.lastWeight ?? settings.startWeight
    updateDay(today, (d) => {
      d.weight = w
    })
    if (w <= settings.goalWeight) {
      celebrate('big')
      toast('¡Estás en tu categoría!', '🏆')
    } else toast(w < before ? `−${(before - w).toFixed(1)} kg. ¡Vas bien!` : 'Peso guardado', '⚖️')
  }

  // gráfico
  const W = 300
  const H = 120
  const ws = pts.map((p) => p.w)
  const lo = Math.min(settings.goalWeight - 0.5, ...ws)
  const hi = Math.max(settings.startWeight + 0.5, ...ws)
  const x = (i) => (pts.length < 2 ? W / 2 : 8 + (i / (pts.length - 1)) * (W - 16))
  const yy = (w) => 8 + ((hi - w) / (hi - lo)) * (H - 16)
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${yy(p.w).toFixed(1)}`).join(' ')

  return (
    <Card>
      <CardHeader icon={Scale} color="#34d399" title="Peso" subtitle={`De ${settings.startWeight} kg a −${settings.goalWeight} kg`} />
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white/5 p-2.5">
          <p className="text-xl font-extrabold">{cur}</p>
          <p className="text-[11px] text-white/45">actual (kg)</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-2.5">
          <p className="text-xl font-extrabold text-emerald-300">{stats.lostKg > 0 ? `−${stats.lostKg}` : stats.lostKg < 0 ? `+${-stats.lostKg}` : '0'}</p>
          <p className="text-[11px] text-white/45">desde inicio</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-2.5">
          <p className="text-xl font-extrabold text-orange-300">{toGo}</p>
          <p className="text-[11px] text-white/45">por bajar</p>
        </div>
      </div>
      <Bar value={progress} color="#34d399" className="mt-3 h-2.5" />
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full">
        <line x1="0" x2={W} y1={yy(settings.goalWeight)} y2={yy(settings.goalWeight)} stroke="#34d399" strokeDasharray="4 4" strokeOpacity=".6" />
        <text x={W - 4} y={yy(settings.goalWeight) - 4} textAnchor="end" fill="#34d399" fontSize="10" fontWeight="700">
          meta {settings.goalWeight}
        </text>
        {pts.length > 1 && <motion.path d={path} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />}
        {pts.map((p, i) => (
          <circle key={p.k} cx={x(i)} cy={yy(p.w)} r="3.5" fill="#ff5a1f" />
        ))}
        {!pts.length && (
          <text x={W / 2} y={H / 2} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="11">
            Registra tu peso para ver la gráfica
          </text>
        )}
      </svg>
      <div className="mt-3 flex gap-2">
        <input
          inputMode="decimal"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-base font-bold outline-none focus:border-emerald-400/60"
        />
        <Button variant="done" onClick={save} className="shrink-0">
          Guardar hoy
        </Button>
      </div>
      <p className="mt-2 text-xs text-white/40">Pésate los lunes, en ayunas y después de ir al baño.</p>
    </Card>
  )
}

export default function Progress() {
  const { stats } = useStore()
  const t = stats.totals
  const unlocked = stats.achievements.filter((a) => a.unlocked).length
  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm text-white/50">Cada día cuenta</p>
        <h1 className="text-2xl font-extrabold">Progreso</h1>
      </header>

      <BeltCard />

      <div className="grid grid-cols-2 gap-3">
        {STREAKS.map((s, i) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass rounded-3xl p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xl">{s.emoji}</span>
              <span className="text-[11px] text-white/40">récord {stats.streaks[s.id].best}</span>
            </div>
            <p className="mt-2 text-3xl font-extrabold" style={{ color: s.color }}>
              <AnimatedNumber value={stats.streaks[s.id].cur} />
            </p>
            <p className="text-xs font-semibold text-white/60">racha {s.label}</p>
          </motion.div>
        ))}
      </div>

      <Calendar />
      <WeightCard />

      <Card>
        <h3 className="mb-3 text-[15px] font-bold">Acumulado del reto</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          {[
            ['🧠', 'Horas de IA', (t.aiMin / 60).toFixed(1)],
            ['🇺🇸', 'Horas de inglés', (t.enMin / 60).toFixed(1)],
            ['💧', 'Litros de agua', (t.waterMl / 1000).toFixed(1)],
            ['🛡️', 'Días limpios', t.cleanDays],
            ['🥋', 'Sesiones de entreno', t.sessions],
            ['🔥', 'Días perfectos', stats.perfectTotal],
          ].map(([e, l, v]) => (
            <div key={l} className="rounded-2xl bg-white/5 p-3">
              <p className="text-lg font-extrabold">
                {e} {v}
              </p>
              <p className="text-xs text-white/45">{l}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[15px] font-bold">Logros</h3>
          <span className="text-sm text-white/50">
            {unlocked}/{stats.achievements.length}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {stats.achievements.map((a) => (
            <motion.button
              key={a.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => haptic()}
              className={`rounded-2xl p-3 text-center ${a.unlocked ? 'bg-gradient-to-br from-orange-500/20 to-rose-500/10' : 'bg-white/4 opacity-45 grayscale'}`}
            >
              <p className="text-2xl">{a.icon}</p>
              <p className="mt-1 text-[11px] leading-tight font-bold">{a.name}</p>
              <p className="mt-0.5 text-[10px] leading-tight text-white/45">{a.desc}</p>
            </motion.button>
          ))}
        </div>
      </Card>
    </div>
  )
}
