import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Camera, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { weekStats, mondayOf, weightTrend, sleepHours } from '@shared/rules.js'
import { addDays, fromKey, pad, shortDate } from '@shared/dates.js'
import { savePhoto, photoUrl, deletePhoto } from '../lib/photos'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { AnimatedNumber, Bar, Button, Sheet, Tile, celebrate, haptic, useToast } from '../components/ui'
import { WeeklySummary } from '../components/sheets'
import CoachCard from '../components/CoachCard'
import { SavingsCard } from '../components/growth'

const STREAKS = [
  { id: 'perfect', label: 'Indomable', emoji: '🔥', color: '#FF9F1C' },
  { id: 'nofap', label: 'NoFap', emoji: '🛡️', color: '#9B6BFF' },
  { id: 'workout', label: 'Entreno', emoji: '🥋', color: '#FF4D4F' },
  { id: 'water', label: 'Agua', emoji: '💧', color: '#22B8F0' },
  { id: 'protein', label: 'Proteína', emoji: '🍗', color: '#FF7A45' },
  { id: 'study', label: 'Estudio', emoji: '🧠', color: '#C158DC' },
  { id: 'social', label: 'Redes', emoji: '📱', color: '#F5A623' },
  { id: 'games', label: 'Juegos', emoji: '🎮', color: '#3FC46A' },
  { id: 'bible', label: 'Biblia', emoji: '📖', color: '#B7791F' },
  { id: 'church', label: 'Iglesia', emoji: '⛪', color: '#8B5CF6' },
  { id: 'early', label: 'Madrugar', emoji: '🌅', color: '#F59E0B' },
  { id: 'kind', label: 'Buenas acciones', emoji: '🤝', color: '#F43F5E' },
  { id: 'kcal', label: 'Calorías', emoji: '🍽️', color: '#FF7A45' },
  { id: 'wordsearch', label: 'Sopa de letras', emoji: '🔤', color: '#6366F1' },
]
const MONTHS_LONG = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function LevelCard() {
  const { stats } = useStore()
  const { belt, items } = useMascot()
  const L = stats.level
  return (
    <section className="tile relative overflow-hidden p-4" style={{ background: 'linear-gradient(140deg,#FFF6DD,#FFFFFF 55%)' }}>
      <div className="flex items-center gap-3">
        <div className="relative grid size-20 shrink-0 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0">
            <path d="M50 4 L61 37 L96 37 L68 58 L79 92 L50 71 L21 92 L32 58 L4 37 L39 37 Z" fill="#FFC93C" stroke="#E0A800" strokeWidth="4" strokeLinejoin="round" />
          </svg>
          <span className="relative mt-1 text-2xl font-black text-white drop-shadow">{L.level}</span>
        </div>
        <div className="flex-1">
          <p className="text-xs font-black tracking-wider text-[#C98500] uppercase">Nivel {L.level}</p>
          <p className="text-2xl leading-tight font-black">{L.title}</p>
          <p className="text-sm font-bold text-muted">
            <AnimatedNumber value={stats.xp} /> XP · <AnimatedNumber value={stats.coins} /> 🪙
          </p>
        </div>
        <Tiger mood="fire" size={74} belt={belt} items={items} />
      </div>
      <Bar value={L.progress} color="#FFC93C" className="mt-3 h-4" />
      <p className="mt-1 text-xs font-bold text-muted">Faltan {L.toNext} XP para el nivel {L.level + 1}</p>
    </section>
  )
}

function WeeksChart({ onOpen }) {
  const { days, settings, today } = useStore()
  const weeks = useMemo(() => {
    const out = []
    const mon = mondayOf(today)
    for (let i = 7; i >= 0; i--) {
      const m = addDays(mon, -7 * i)
      const has = Array.from({ length: 7 }, (_, d) => addDays(m, d)).some((k) => days[k])
      out.push({ m, has, ...weekStats(days, settings, m, today) })
    }
    return out
  }, [days, settings, today])
  return (
    <Tile>
      <h3 className="mb-3 font-black">Semanas</h3>
      <div className="flex h-32 items-end gap-2">
        {weeks.map((w, i) => (
          <button key={w.m} onClick={() => onOpen(w.m)} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] font-black text-muted">{w.has ? `${Math.round(w.avg * 100)}%` : ''}</span>
            <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(4, w.avg * 90)}%` }} transition={{ delay: i * 0.05, type: 'spring' }} className="w-full rounded-lg" style={{ background: i === weeks.length - 1 ? 'linear-gradient(#1FA2FF,#22B8F0)' : w.avg >= 0.85 ? 'linear-gradient(#FFC93C,#FF9F1C)' : '#BFE6FF' }} />
            <span className="text-[10px] font-black text-muted">{fromKey(w.m).getDate()}/{fromKey(w.m).getMonth() + 1}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs font-bold text-muted">Toca una semana para ver su resumen</p>
    </Tile>
  )
}

function Calendar() {
  const { stats, today, settings } = useStore()
  const [month, setMonth] = useState(() => today.slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const daysIn = new Date(y, m, 0).getDate()
  const offset = (first.getDay() + 6) % 7
  const shift = (n) => {
    const d = new Date(y, m - 1 + n, 1)
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`)
  }
  const saved = new Set(stats.streaks.perfect.saved)
  const cells = [...Array(offset).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${month}-${pad(i + 1)}`)]
  return (
    <Tile>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => shift(-1)} className="grid size-9 place-items-center rounded-full border-2 border-line"><ChevronLeft size={16} strokeWidth={3} /></button>
        <p className="font-black">{MONTHS_LONG[m - 1]} {y}</p>
        <button onClick={() => shift(1)} className="grid size-9 place-items-center rounded-full border-2 border-line"><ChevronRight size={16} strokeWidth={3} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-black text-muted">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}
        {cells.map((k, i) => {
          if (!k) return <span key={i} />
          const future = k > today
          const sc = future ? 0 : stats.score(k)
          const perfect = sc === 1
          return (
            <div
              key={k}
              className={`relative grid aspect-square place-items-center rounded-xl text-xs font-black ${k === today ? 'ring-2 ring-chung' : ''}`}
              style={{
                background: future ? 'transparent' : perfect ? 'linear-gradient(135deg,#FFC93C,#FF9F1C)' : saved.has(k) ? '#DFF3FF' : sc > 0 ? `rgba(63,196,106,${0.15 + sc * 0.45})` : '#F0F1F6',
                color: future ? '#C9CDD8' : perfect ? '#fff' : '#2B2D42',
              }}
            >
              {saved.has(k) ? '🧊' : Number(k.slice(8))}
              {k === settings.challengeStart && <span className="absolute -top-1.5 -right-1 text-[10px]">🚩</span>}
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-muted">
        <span className="flex items-center gap-1"><span className="size-3 rounded bg-[#F0F1F6]" /> 0%</span>
        <span className="flex items-center gap-1"><span className="size-3 rounded" style={{ background: 'rgba(63,196,106,.45)' }} /> parcial</span>
        <span className="flex items-center gap-1"><span className="size-3 rounded bg-gradient-to-br from-[#FFC93C] to-[#FF9F1C]" /> perfecto</span>
        <span>🧊 salvado</span>
      </div>
    </Tile>
  )
}

function WeightCard() {
  const { stats, settings, today, days, updateDay } = useStore()
  const toast = useToast()
  const [val, setVal] = useState(() => String(days[today]?.weight ?? stats.lastWeight ?? settings.startWeight))
  const pts = stats.weights
  const cur = stats.lastWeight ?? settings.startWeight
  const toGo = Math.max(0, +(cur - settings.goalWeight).toFixed(1))
  const trend = weightTrend(pts)
  const eta = trend && trend.slope < 0 && toGo > 0 ? addDays(trend.lastKey, Math.ceil((trend.last - settings.goalWeight) / -trend.slope)) : null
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
    } else {
      play('check')
      toast(w < before ? `−${(before - w).toFixed(1)} kg. ¡Vas bien!` : 'Peso guardado', '⚖️')
    }
  }
  const W = 300
  const H = 130
  const ws = pts.map((p) => p.w)
  const lo = Math.min(settings.goalWeight - 0.5, ...ws)
  const hi = Math.max(settings.startWeight + 0.5, ...ws)
  const x = (i) => (pts.length < 2 ? W / 2 : 10 + (i / (pts.length - 1)) * (W - 20))
  const yy = (w) => 10 + ((hi - w) / (hi - lo)) * (H - 20)
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${yy(p.w).toFixed(1)}`).join(' ')
  return (
    <Tile>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-2xl">⚖️</span>
        <h3 className="flex-1 font-black">Peso → −{settings.goalWeight} kg</h3>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [cur, 'actual', '#2B2D42'],
          [stats.lostKg > 0 ? `−${stats.lostKg}` : stats.lostKg < 0 ? `+${-stats.lostKg}` : '0', 'bajados', '#3FC46A'],
          [toGo, 'por bajar', '#FF9F1C'],
        ].map(([v, l, c]) => (
          <div key={l} className="rounded-2xl bg-paper p-2">
            <p className="text-xl font-black" style={{ color: c }}>{v}</p>
            <p className="text-[11px] font-bold text-muted">{l}</p>
          </div>
        ))}
      </div>
      <Bar value={(settings.startWeight - cur) / (settings.startWeight - settings.goalWeight)} color="#3FC46A" className="mt-3 h-3" />
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full">
        <line x1="0" x2={W} y1={yy(settings.goalWeight)} y2={yy(settings.goalWeight)} stroke="#3FC46A" strokeDasharray="5 5" strokeWidth="2" />
        <text x={W - 4} y={yy(settings.goalWeight) - 5} textAnchor="end" fill="#3FC46A" fontSize="11" fontWeight="900">meta {settings.goalWeight}</text>
        {pts.length > 1 && <motion.path d={path} fill="none" stroke="#1FA2FF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />}
        {pts.map((p, i) => <circle key={p.k} cx={x(i)} cy={yy(p.w)} r="4.5" fill="#fff" stroke="#1FA2FF" strokeWidth="3" />)}
        {!pts.length && <text x={W / 2} y={H / 2} textAnchor="middle" fill="#8A8FA3" fontSize="12" fontWeight="700">Registra tu peso para ver la gráfica</text>}
      </svg>
      {eta && <p className="text-center text-sm font-extrabold text-jade">📅 A este ritmo llegas a {settings.goalWeight} kg el {shortDate(eta)}</p>}
      <div className="mt-3 flex gap-2">
        <input inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} className="w-full rounded-2xl border-2 border-line px-4 py-3 text-lg font-black outline-none focus:border-jade" />
        <Button color="green" onClick={save} className="shrink-0">Guardar</Button>
      </div>
      <p className="mt-2 text-xs font-bold text-muted">Pésate los lunes en ayunas, después de ir al baño.</p>
    </Tile>
  )
}

function usePhoto(path) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let live = true
    setUrl(null)
    if (path) photoUrl(path).then((u) => live && setUrl(u)).catch(() => {})
    return () => {
      live = false
    }
  }, [path])
  return url
}

function Thumb({ photo, label, onClick, current }) {
  const url = usePhoto(photo?.path)
  return (
    <motion.button whileTap={{ scale: 0.93 }} onClick={onClick} className="flex flex-col items-center gap-1">
      <div className="relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-2xl border-2 border-b-4" style={{ borderColor: current ? '#FF9F1C' : '#E7E9F0', background: '#F6F7FB' }}>
        {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <span className="text-xl">{current ? '📸' : '·'}</span>}
      </div>
      <span className={`text-[11px] font-black ${current ? 'text-fire' : 'text-muted'}`}>{label}</span>
    </motion.button>
  )
}

function CompareSlider({ a, b }) {
  const ua = usePhoto(a?.path)
  const ub = usePhoto(b?.path)
  const [pos, setPos] = useState(50)
  const ref = useRef(null)
  const move = (e) => {
    const r = ref.current.getBoundingClientRect()
    setPos(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)))
  }
  return (
    <div ref={ref} className="relative aspect-[3/4] w-full touch-none overflow-hidden rounded-3xl bg-paper" onPointerMove={(e) => e.buttons && move(e)} onPointerDown={move}>
      {ub && <img src={ub} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      {ua && <img src={ua} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />}
      <div className="absolute inset-y-0 w-1 bg-white shadow" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white font-black shadow-lg">⇆</div>
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-black text-white">Antes · {a && MONTHS[Number(a.month.slice(5)) - 1]}</span>
      <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-black text-white">Ahora · {b && MONTHS[Number(b.month.slice(5)) - 1]}</span>
    </div>
  )
}

function ViewPhoto({ photo, onDelete, onReplace }) {
  const url = usePhoto(photo.path)
  return (
    <div className="pb-3">
      <div className="aspect-[3/4] w-full overflow-hidden rounded-3xl bg-paper">{url && <img src={url} alt="" className="h-full w-full object-cover" />}</div>
      <p className="mt-2 text-center text-sm font-bold text-muted">Tomada el {shortDate(photo.date)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button color="orange" onClick={onReplace}><Camera size={16} /> Repetir</Button>
        <Button variant="ghost" onClick={onDelete}><Trash2 size={16} /> Borrar</Button>
      </div>
    </div>
  )
}

function PhotosCard() {
  const { settings, updateSettings, userId, today } = useStore()
  const toast = useToast()
  const [view, setView] = useState(null)
  const [compare, setCompare] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  const target = useRef(null)
  const year = Number((settings.challengeStart || today).slice(0, 4))
  const curMonth = today.slice(0, 7)
  const byMonth = Object.fromEntries(settings.photos.map((p) => [p.month, p]))
  const sorted = [...settings.photos].sort((a, b) => a.month.localeCompare(b.month))

  const pick = (month) => {
    target.current = month
    input.current?.click()
  }
  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const month = target.current
      const id = `${month}-${Date.now().toString(36)}`
      const path = await savePhoto(userId, id, file)
      const old = byMonth[month]
      updateSettings((s) => {
        s.photos = [...s.photos.filter((p) => p.month !== month), { id, month, date: today, path }]
      })
      if (old) deletePhoto(old.path).catch(() => {})
      celebrate()
      toast('Foto guardada en privado', '📸')
    } catch (err) {
      toast(`No se pudo guardar: ${err.message}`, '⚠️')
    } finally {
      setBusy(false)
    }
  }
  const remove = (p) => {
    updateSettings((s) => {
      s.photos = s.photos.filter((x) => x.id !== p.id)
    })
    setView(null)
    deletePhoto(p.path).catch(() => {})
  }
  return (
    <Tile>
      <div className="mb-3 flex items-center gap-2">
        <span className="text-2xl">📸</span>
        <div className="flex-1">
          <h3 className="font-black">Tu físico mes a mes</h3>
          <p className="text-xs font-bold text-muted">Privadas: solo tú las ves</p>
        </div>
        {sorted.length >= 2 && <Button small color="blue" onClick={() => setCompare(true)}>Comparar</Button>}
      </div>
      <div className="grid grid-cols-6 gap-2">
        {MONTHS.map((l, i) => {
          const month = `${year}-${pad(i + 1)}`
          const photo = byMonth[month]
          const future = month > curMonth
          return <Thumb key={month} photo={photo} label={l} current={month === curMonth && !photo} onClick={() => (photo ? setView(photo) : future ? toast('Ese mes aún no llega', '⏳') : pick(month))} />
        })}
      </div>
      {busy && <p className="mt-2 text-center text-sm font-bold text-muted">Subiendo foto…</p>}
      <Button color="orange" className="mt-3 w-full" onClick={() => pick(curMonth)}>
        <Camera size={18} /> {byMonth[curMonth] ? 'Repetir foto de este mes' : 'Tomar foto de este mes'}
      </Button>
      <p className="mt-2 text-xs font-bold text-muted">Tip: misma luz, mismo lugar y misma pose cada mes.</p>
      <input ref={input} type="file" accept="image/*" capture="user" className="hidden" onChange={onFile} />
      <Sheet open={!!view} onClose={() => setView(null)} title={view ? `Foto de ${MONTHS[Number(view.month.slice(5)) - 1]}` : ''}>
        {view && <ViewPhoto photo={view} onDelete={() => remove(view)} onReplace={() => { setView(null); pick(view.month) }} />}
      </Sheet>
      <Sheet open={compare} onClose={() => setCompare(false)} title="Antes y ahora">
        {compare && sorted.length >= 2 && <CompareSlider a={sorted[0]} b={sorted[sorted.length - 1]} />}
        <p className="my-3 text-center text-sm font-bold text-muted">Desliza para comparar tu primera foto con la más reciente</p>
      </Sheet>
    </Tile>
  )
}

function SleepChart() {
  const { days, today } = useStore()
  const list = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((k) => ({ k, h: sleepHours(days[k]?.sleep) }))
  const logged = list.filter((x) => x.h)
  const avg = logged.length ? logged.reduce((a, x) => a + x.h, 0) / logged.length : 0
  return (
    <Tile>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-black">🌙 Sueño (7 días)</h3>
        {avg > 0 && <span className="rounded-full bg-[#EEEBFF] px-2.5 py-1 text-xs font-black text-[#7C6CF2]">promedio {avg.toFixed(1)} h</span>}
      </div>
      <div className="relative flex h-28 items-end gap-2">
        <div className="absolute inset-x-0 border-t-2 border-dashed border-[#7C6CF2]/40" style={{ bottom: '70%' }} />
        {list.map((x, i) => (
          <div key={x.k} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <motion.div initial={{ height: 0 }} animate={{ height: `${x.h ? Math.min(100, (x.h / 10) * 100) : 4}%` }} transition={{ delay: i * 0.05 }} className="w-full rounded-lg" style={{ background: !x.h ? '#F0F1F6' : x.h >= 7 ? '#7C6CF2' : '#FFB3B3' }} />
            <span className="text-[10px] font-black text-muted">{['D', 'L', 'M', 'M', 'J', 'V', 'S'][fromKey(x.k).getDay()]}</span>
          </div>
        ))}
      </div>
    </Tile>
  )
}

export default function Progress() {
  const { stats, settings } = useStore()
  const [week, setWeek] = useState(null)
  const t = stats.totals
  const unlocked = stats.achievements.filter((a) => a.unlocked).length
  const p = stats.streaks.perfect
  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-bold text-muted">Cada día cuenta</p>
        <h1 className="text-2xl font-black">Progreso</h1>
      </header>
      <LevelCard />
      <CoachCard />
      <Tile className="flex items-center gap-3" style={{ background: 'linear-gradient(135deg,#E3F5FF,#fff)' }}>
        <span className="text-4xl">🧊</span>
        <div className="flex-1">
          <p className="font-black">Protectores de racha: {p.shields}/2</p>
          <p className="text-sm font-bold text-muted">{p.shields < 2 ? `Ganas uno cada 7 días perfectos seguidos (te faltan ${p.toNext})` : 'Tienes el máximo: si fallas un día, tu racha se salva sola'}</p>
        </div>
      </Tile>
      <div className="grid grid-cols-2 gap-3">
        {STREAKS.map((s, i) => (
          <motion.div key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="tile p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-2xl">{s.emoji}</span>
              <span className="text-[11px] font-black text-muted">récord {stats.streaks[s.id].best}</span>
            </div>
            <p className="mt-1 text-3xl font-black" style={{ color: s.color }}><AnimatedNumber value={stats.streaks[s.id].cur} /></p>
            <p className="text-xs font-extrabold text-muted">racha {s.label}</p>
          </motion.div>
        ))}
      </div>
      <WeeksChart onOpen={setWeek} />
      <Calendar />
      <WeightCard />
      <SavingsCard />
      <PhotosCard />
      <SleepChart />
      <Tile>
        <h3 className="mb-3 font-black">Acumulado del reto</h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['🧠', (t.aiMin / 60).toFixed(1), 'h de IA'],
            ['🇺🇸', (t.enMin / 60).toFixed(1), 'h de inglés'],
            ['💧', (t.waterMl / 1000).toFixed(0), 'litros de agua'],
            ['🍗', (t.proteinG / 1000).toFixed(1), 'kg de proteína'],
            ['🥋', t.sessions, 'entrenos'],
            ['🛡️', t.cleanDays, 'días limpios'],
            ['🇰🇷', t.lessons, 'lecciones de coreano'],
            ['🔁', t.poomsae, 'poomsae practicados'],
            ['📖', settings.bible?.pos || 0, 'capítulos de la Biblia'],
            ['🤝', t.deeds, 'buenas acciones'],
            ['⛪', t.churchDays, 'domingos en la iglesia'],
            ['🍽️', t.meals, 'comidas registradas'],
            ['🔤', t.puzzles, 'sopas de letras'],
          ].map(([e, v, l]) => (
            <div key={l} className="rounded-2xl bg-paper p-3">
              <p className="text-xl font-black">{e} {v}</p>
              <p className="text-xs font-bold text-muted">{l}</p>
            </div>
          ))}
        </div>
      </Tile>
      <Tile>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-black">Logros</h3>
          <span className="text-sm font-black text-muted">{unlocked}/{stats.achievements.length}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {stats.achievements.map((a) => (
            <motion.button key={a.id} whileTap={{ scale: 0.95 }} onClick={() => haptic()} className="rounded-2xl border-2 border-b-4 p-2.5 text-center" style={{ borderColor: a.unlocked ? '#FFD66B' : '#EEF0F5', background: a.unlocked ? '#FFF8E1' : '#F8F9FC', filter: a.unlocked ? 'none' : 'grayscale(1)', opacity: a.unlocked ? 1 : 0.55 }}>
              <p className="text-3xl">{a.icon}</p>
              <p className="mt-1 text-[11px] leading-tight font-black">{a.name}</p>
              <p className="mt-0.5 text-[10px] leading-tight font-bold text-muted">{a.desc}</p>
            </motion.button>
          ))}
        </div>
      </Tile>
      <WeeklySummary open={!!week} monday={week} onClose={() => setWeek(null)} />
    </div>
  )
}
