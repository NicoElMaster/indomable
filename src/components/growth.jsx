// Crecimiento personal: virtud de la semana, devocional, Biblia, buena acción y ahorro.
import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpen, ExternalLink, RefreshCw } from 'lucide-react'
import { useStore } from '../lib/store'
import { virtueOf, GOOD_DEEDS, goodDeedOf } from '@shared/virtues.js'
import { nextChapter, rangeLabel, readLink, TOTAL_CHAPTERS } from '@shared/bible.js'
import { addDays, shortDate } from '@shared/dates.js'
import { devotionalOf } from '../data/devotional'
import { play } from '../lib/sound'
import { Bar, Button, Check, ProgressRing, Sheet, Tile, celebrate, haptic, useToast } from './ui'

export const cop = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0)

// ---------------- Virtud de la semana ----------------
export function VirtueCard({ dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const v = virtueOf(dateKey)
  const done = days[dateKey]?.virtue === true
  const toggle = () => {
    updateDay(dateKey, (d) => {
      d.virtue = !done
    })
    if (!done) {
      celebrate()
      toast(`Reto de ${v.name} cumplido · +10 XP`, v.emoji)
    }
  }
  return (
    <section className="tile overflow-hidden p-4" style={{ background: `linear-gradient(140deg, ${v.color}26, #ffffff 60%)`, borderColor: `${v.color}55` }}>
      <div className="flex items-start gap-3">
        <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 3, repeatDelay: 2 }} className="text-4xl">
          {v.emoji}
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black tracking-wider uppercase" style={{ color: v.color }}>Virtud de la semana</p>
          <p className="text-xl leading-tight font-black">
            {v.name} <span className="text-sm font-extrabold text-muted">· {v.ko}</span>
          </p>
          <p className="text-xs font-bold text-muted">{v.idea}</p>
        </div>
      </div>
      <button onClick={() => { haptic(); toggle() }} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black text-muted uppercase">Reto de hoy · +10 XP</p>
          <p className={`font-extrabold ${done ? 'text-muted line-through' : ''}`}>{v.challenge}</p>
        </div>
        <Check done={done} color={v.color} />
      </button>
    </section>
  )
}

// ---------------- Devocional ----------------
export function DevotionalCard({ dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const dv = devotionalOf(dateKey)
  const done = days[dateKey]?.devo === true
  const read = () => {
    if (done) return
    updateDay(dateKey, (d) => {
      d.devo = true
    })
    play('check')
    toast('Devocional leído · +5 XP', '🙏')
  }
  return (
    <section className="tile overflow-hidden p-4" style={{ background: 'linear-gradient(160deg,#FFF8E7,#FFFFFF 55%,#F3EEFF)', borderColor: '#F3DFA8' }}>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[11px] font-black tracking-wider text-[#B7791F] uppercase">✝️ Devocional del día</p>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-black text-[#B7791F] shadow-sm">{dv.ref}</span>
      </div>
      <p className="text-[17px] leading-snug font-extrabold text-[#5B3A00]">“{dv.t}”</p>
      <p className="mt-2 text-sm font-bold">{dv.r}</p>
      <p className="mt-2 rounded-2xl bg-white/80 p-2.5 text-sm font-extrabold">👉 Aplícalo hoy: {dv.a}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[10px] font-bold text-muted">Reina-Valera 1960</span>
        <Button color={done ? 'green' : 'gold'} small onClick={read}>{done ? '✓ Leído' : '🙏 Amén · leído'}</Button>
      </div>
    </section>
  )
}

// ---------------- Biblia ----------------
function useBible(dateKey) {
  const { settings, days, updateSettings, updateDay } = useStore()
  const pos = settings.bible?.pos || 0
  const goal = settings.bible?.goal || 3
  const today = days[dateKey]?.bible || { n: 0 }
  const add = (k) => {
    const real = k > 0 ? Math.min(k, TOTAL_CHAPTERS - pos) : -Math.min(-k, today.n || 0)
    if (!real) return 0
    updateSettings((s) => {
      s.bible = { ...(s.bible || {}), pos: Math.max(0, (s.bible?.pos || 0) + real) }
    })
    updateDay(dateKey, (d) => {
      const from = d.bible?.from ?? pos
      d.bible = { n: Math.max(0, (d.bible?.n || 0) + real), from }
    })
    return real
  }
  return { pos, goal, today, add }
}

export function BibleCard({ dateKey, onOpen }) {
  const toast = useToast()
  const { pos, goal, today, add } = useBible(dateKey)
  const next = nextChapter(pos)
  const one = (e) => {
    e.stopPropagation()
    haptic()
    const n = (today.n || 0) + add(1)
    if (n === goal) {
      celebrate()
      toast('¡Lectura del día completa! 📖', '✨')
    } else play('check')
  }
  return (
    <motion.div role="button" tabIndex={0} onClick={onOpen} whileTap={{ scale: 0.98 }} className="tile flex cursor-pointer items-center gap-3 p-4" style={{ background: 'linear-gradient(135deg,#FDF3E1,#FFFFFF 60%)', borderColor: '#EAD3A8' }}>
      <ProgressRing value={(today.n || 0) / goal} size={62} stroke={7} color="#B7791F" color2="#F59E0B">
        <BookOpen size={22} color="#B7791F" strokeWidth={2.6} />
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-black tracking-wider text-[#B7791F] uppercase">Biblia · {Math.round((pos / TOTAL_CHAPTERS) * 100)}% leída</p>
        <p className="text-lg leading-tight font-black">{next.done ? '¡Biblia completa! 🎉' : `Sigue: ${next.book.name} ${next.chapter}`}</p>
        <p className="text-xs font-bold text-muted">Hoy {today.n || 0} de {goal} capítulos</p>
      </div>
      {!next.done && (
        <motion.button whileTap={{ scale: 0.85 }} onClick={one} className="btn3d rounded-xl bg-[#B7791F] px-3 py-2 text-sm font-black text-white" style={{ '--shade': '#8A5A12' }}>
          +1
        </motion.button>
      )}
    </motion.div>
  )
}

export function BibleSheet({ open, onClose, dateKey }) {
  const toast = useToast()
  const { pos, goal, today, add } = useBible(dateKey)
  const next = nextChapter(pos)
  const bookDone = next.chapter - 1
  const left = TOTAL_CHAPTERS - pos
  const finish = addDays(dateKey, Math.ceil(left / goal))
  const readToday = today.n ? rangeLabel(today.from ?? pos - today.n, (today.from ?? pos - today.n) + today.n) : ''
  const addN = (k) => {
    haptic()
    const real = add(k)
    if (real > 0 && (today.n || 0) < goal && (today.n || 0) + real >= goal) {
      celebrate()
      toast('¡Lectura del día completa! 📖', '✨')
    } else if (real) play(real > 0 ? 'check' : 'tap')
  }
  return (
    <Sheet open={open} onClose={onClose} title="📖 Biblia">
      <div className="flex items-center gap-4">
        <ProgressRing value={pos / TOTAL_CHAPTERS} size={110} stroke={11} color="#B7791F" color2="#F59E0B">
          <div className="text-center">
            <p className="text-2xl leading-none font-black">{Math.round((pos / TOTAL_CHAPTERS) * 1000) / 10}%</p>
            <p className="text-[10px] font-black text-muted">de la Biblia</p>
          </div>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-xs font-black text-muted uppercase">Siguiente capítulo</p>
          <p className="text-2xl leading-tight font-black">{next.done ? '¡Terminada!' : `${next.book.name} ${next.chapter}`}</p>
          {!next.done && (
            <>
              <Bar value={bookDone / next.book.ch} color="#B7791F" className="mt-1 h-2.5" />
              <p className="mt-0.5 text-xs font-bold text-muted">{next.book.name}: {bookDone}/{next.book.ch} capítulos</p>
            </>
          )}
        </div>
      </div>
      <div className="mt-4 rounded-3xl bg-[#FDF3E1] p-4">
        <div className="flex items-center justify-between">
          <p className="font-black">Hoy: {today.n || 0} de {goal} capítulos</p>
          {readToday && <span className="text-xs font-bold text-muted">{readToday}</span>}
        </div>
        <Bar value={(today.n || 0) / goal} color="#F59E0B" className="mt-2 h-3" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button color="gold" onClick={() => addN(1)} disabled={next.done}>+1</Button>
        <Button color="gold" onClick={() => addN(goal)} disabled={next.done}>+{goal}</Button>
        <Button variant="ghost" onClick={() => addN(-1)} disabled={!today.n}>Deshacer</Button>
      </div>
      {!next.done && (
        <a href={readLink(pos)} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-2xl border-2 border-line py-3 text-sm font-black text-[#8A5A12]">
          <ExternalLink size={16} /> Leer {next.book.name} {next.chapter} en línea (RVR1960)
        </a>
      )}
      <p className="mt-3 mb-3 text-center text-xs font-bold text-muted">
        Te faltan {left} capítulos. A {goal} por día terminas el {shortDate(finish)}{finish.slice(0, 4) !== dateKey.slice(0, 4) ? ` de ${finish.slice(0, 4)}` : ''}. Cambia tu meta o tu punto de partida en Perfil.
      </p>
    </Sheet>
  )
}

// ---------------- Buena acción ----------------
export function GoodDeedSheet({ open, onClose, dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const base = useMemo(() => GOOD_DEEDS.indexOf(goodDeedOf(dateKey)), [dateKey])
  const [i, setI] = useState(0)
  const [note, setNote] = useState('')
  const idea = GOOD_DEEDS[(base + i) % GOOD_DEEDS.length]
  const done = !!days[dateKey]?.habits?.kind
  const save = () => {
    updateDay(dateKey, (d) => {
      d.habits = { ...(d.habits || {}), kind: true }
      d.kindNote = note.trim() || idea
    })
    celebrate()
    toast('Buena acción registrada · +10 XP', '🤝')
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="🤝 Buena acción del día">
      {done ? (
        <div className="rounded-3xl bg-[#FFE4E8] p-4 text-center">
          <p className="text-4xl">💗</p>
          <p className="font-black">¡Hoy ya hiciste tu buena acción!</p>
          <p className="text-sm font-bold text-muted">{days[dateKey]?.kindNote}</p>
          <button className="mt-2 text-xs font-bold text-muted underline" onClick={() => updateDay(dateKey, (d) => { d.habits = { ...(d.habits || {}), kind: false } })}>Deshacer</button>
        </div>
      ) : (
        <>
          <div className="rounded-3xl bg-gradient-to-br from-[#FFE4E8] to-[#FFF5F7] p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-black tracking-wider text-[#E11D48] uppercase">Idea para hoy</p>
              <button onClick={() => { haptic(); play('tap'); setI((x) => x + 1) }} className="flex items-center gap-1 text-xs font-black text-[#E11D48]">
                <RefreshCw size={13} /> Otra
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={idea} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1 text-lg leading-snug font-black">
                {idea}
              </motion.p>
            </AnimatePresence>
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="¿Qué hiciste? (opcional)" className="mt-3 w-full rounded-2xl border-2 border-line px-4 py-3 font-bold outline-none focus:border-[#F43F5E]" />
          <Button color="pink" className="mt-3 mb-3 w-full" onClick={save}>✓ Hice mi buena acción</Button>
        </>
      )}
    </Sheet>
  )
}

// ---------------- Ahorro ----------------
const QUICK = [5000, 10000, 20000, 50000, 100000]

export function SavingsCard() {
  const { stats, settings, days, today } = useStore()
  const [mode, setMode] = useState(null)
  const goal = settings.savings?.goal || 0
  const saved = stats.totals.saved
  const month = today.slice(0, 7)
  const monthSaved = Object.keys(days)
    .filter((k) => k.startsWith(month))
    .reduce((a, k) => a + (days[k].money || []).filter((m) => m.t === 'save' || m.keep).reduce((x, m) => x + (m.amt || 0), 0), 0)
  const recent = Object.keys(days)
    .sort()
    .reverse()
    .flatMap((k) => (days[k].money || []).map((m) => ({ ...m, k })))
    .slice(0, 4)
  return (
    <Tile style={{ background: 'linear-gradient(140deg,#E7F8EE,#FFFFFF 60%)' }}>
      <div className="flex items-center gap-3">
        <span className="text-4xl">🐷</span>
        <div className="flex-1">
          <p className="text-[11px] font-black tracking-wider text-jade uppercase">Ahorro</p>
          <p className="text-2xl leading-tight font-black">{cop(saved)}</p>
          <p className="text-xs font-bold text-muted">de {cop(goal)} · este mes {cop(monthSaved)}</p>
        </div>
      </div>
      <Bar value={goal ? saved / goal : 0} color="#3FC46A" className="mt-3 h-4" />
      <p className="mt-1 text-xs font-bold text-muted">🛑 Gastos evitados en total: {cop(stats.totals.avoided)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button color="green" small onClick={() => setMode('save')}>💰 Ahorré</Button>
        <Button color="orange" small onClick={() => setMode('avoid')}>🛑 Evité un gasto</Button>
      </div>
      {recent.length > 0 && (
        <div className="mt-3 space-y-1">
          {recent.map((m, i) => (
            <p key={i} className="flex justify-between text-sm font-bold">
              <span className="truncate">{m.t === 'save' ? '💰 Ahorro' : `🛑 ${m.what || 'Gasto evitado'}`} <span className="text-muted">· {shortDate(m.k)}</span></span>
              <span className={m.t === 'save' || m.keep ? 'text-jade' : 'text-muted'}>{cop(m.amt)}</span>
            </p>
          ))}
        </div>
      )}
      <SavingsSheet mode={mode} onClose={() => setMode(null)} />
    </Tile>
  )
}

function SavingsSheet({ mode, onClose }) {
  const { today, updateDay } = useStore()
  const toast = useToast()
  const [amt, setAmt] = useState('')
  const [what, setWhat] = useState('')
  const [keep, setKeep] = useState(true)
  const value = Number(String(amt).replace(/\D/g, '')) || 0
  const save = () => {
    if (!value) return
    updateDay(today, (d) => {
      d.money = [...(d.money || []), mode === 'save' ? { t: 'save', amt: value } : { t: 'avoid', amt: value, what: what.trim(), keep }]
    })
    celebrate()
    toast(mode === 'save' ? `¡${cop(value)} al ahorro!` : `¡Evitaste gastar ${cop(value)}!`, mode === 'save' ? '💰' : '🛑')
    setAmt('')
    setWhat('')
    onClose()
  }
  return (
    <Sheet open={!!mode} onClose={onClose} title={mode === 'save' ? '💰 Agregar al ahorro' : '🛑 Evité un gasto'}>
      <input inputMode="numeric" value={value ? value.toLocaleString('es-CO') : ''} onChange={(e) => setAmt(e.target.value)} placeholder="$ 0" className="w-full rounded-2xl border-2 border-line px-4 py-4 text-center text-3xl font-black outline-none focus:border-jade" />
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {QUICK.map((q) => (
          <button key={q} onClick={() => { haptic(); setAmt(String(q)) }} className="rounded-full bg-paper px-3 py-1.5 text-sm font-black">
            {cop(q)}
          </button>
        ))}
      </div>
      {mode === 'avoid' && (
        <>
          <input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="¿Qué no compraste? (ej. comida chatarra)" className="mt-3 w-full rounded-2xl border-2 border-line px-4 py-3 font-bold outline-none focus:border-fire" />
          <button onClick={() => setKeep(!keep)} className="mt-3 flex w-full items-center gap-3 text-left font-extrabold">
            <Check done={keep} color="#3FC46A" size={26} /> Lo guardé en mi ahorro
          </button>
        </>
      )}
      <Button color={mode === 'save' ? 'green' : 'orange'} className="mt-4 mb-3 w-full" disabled={!value} onClick={save}>Guardar</Button>
    </Sheet>
  )
}
