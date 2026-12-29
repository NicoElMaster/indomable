import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../lib/store'
import { randomQuote } from '@shared/quotes.js'
import { Button, Check, Sheet, celebrate, haptic, useToast } from './ui'
import Flame from './Flame'

// ---------------- SOS NoFap ----------------
const PHASES = [
  { label: 'Inhala', scale: 1 },
  { label: 'Sostén', scale: 1 },
  { label: 'Exhala', scale: 0.55 },
  { label: 'Sostén', scale: 0.55 },
]
const ACTIONS = [
  '20 flexiones ahora mismo',
  'Ducha fría de 2 minutos',
  'Sal a caminar 10 min sin el celular',
  'Deja el celular en otra habitación',
  'Ora o medita 5 minutos',
  'Escríbele a alguien o llama a un amigo',
]

function Breathing() {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const phase = Math.floor(t / 4) % 4
  const sec = 4 - (t % 4)
  const cycles = Math.floor(t / 16)
  useEffect(() => haptic(8), [phase])
  return (
    <div className="flex flex-col items-center py-4">
      <div className="relative grid size-52 place-items-center">
        <motion.div
          className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-500/50 to-sky-400/40 blur-xl"
          animate={{ scale: PHASES[phase].scale }}
          transition={{ duration: 4, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute inset-4 rounded-full border border-white/20 bg-gradient-to-br from-violet-500/70 to-sky-500/60"
          animate={{ scale: PHASES[phase].scale }}
          transition={{ duration: 4, ease: 'easeInOut' }}
        />
        <div className="relative text-center">
          <AnimatePresence mode="wait">
            <motion.p key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="text-xl font-extrabold">
              {PHASES[phase].label}
            </motion.p>
          </AnimatePresence>
          <p className="tabular text-4xl font-extrabold">{sec}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-white/50">Respiración cuadrada 4-4-4-4 · ciclos: {cycles}</p>
    </div>
  )
}

export function SosSheet({ open, onClose }) {
  const { stats, settings } = useStore()
  const [done, setDone] = useState({})
  const [quote, setQuote] = useState(() => randomQuote('nofap'))
  useEffect(() => {
    if (open) {
      setDone({})
      setQuote(randomQuote('nofap'))
    }
  }, [open])
  const streak = stats.streaks.nofap.cur
  return (
    <Sheet open={open} onClose={onClose} title="Respira. Esto pasa." tone="sos">
      <p className="text-sm leading-relaxed text-white/70">
        Las ganas son una ola: suben, llegan al pico y bajan en 10–15 minutos. No tienes que pelear con ella, solo no actuar mientras pasa.
      </p>
      {open && <Breathing />}
      <div className="rounded-2xl bg-white/6 p-4 text-center">
        <p className="text-sm text-white/60">Tu racha actual</p>
        <p className="text-4xl font-extrabold">{streak} días</p>
        <p className="mt-1 text-sm text-white/60">¿Vas a cambiar {streak > 0 ? 'todo esto' : 'tu primer día'} por 5 minutos?</p>
      </div>
      {settings.why && (
        <div className="mt-3 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4">
          <p className="mb-1 text-xs font-bold tracking-wider text-amber-200/80 uppercase">Tu porqué</p>
          <p className="text-sm leading-relaxed">{settings.why}</p>
        </div>
      )}
      <p className="mt-5 mb-2 text-sm font-bold">Haz una de estas ya:</p>
      <div className="space-y-1">
        {ACTIONS.map((a, i) => (
          <button
            key={a}
            onClick={() => {
              haptic()
              setDone((d) => ({ ...d, [i]: !d[i] }))
            }}
            className="flex w-full items-center gap-3 rounded-xl px-1 py-2 text-left text-sm active:bg-white/5"
          >
            <Check done={!!done[i]} color="#a78bfa" size={24} />
            {a}
          </button>
        ))}
      </div>
      <blockquote className="mt-4 rounded-2xl bg-white/5 p-4 text-sm italic leading-relaxed text-white/80">
        “{quote.t}”<span className="mt-1 block text-xs not-italic text-white/45">— {quote.a}</span>
      </blockquote>
      <Button variant="blue" className="mt-4 mb-2 w-full" onClick={onClose}>
        Ya pasó. Sigo firme 🛡️
      </Button>
    </Sheet>
  )
}

// ---------------- Diario de gratitud ----------------
export function JournalSheet({ open, onClose, dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const saved = days[dateKey]?.journal || { g: ['', '', ''], note: '' }
  const [g, setG] = useState(saved.g)
  const [note, setNote] = useState(saved.note)
  useEffect(() => {
    if (open) {
      setG(saved.g)
      setNote(saved.note)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dateKey])
  const save = () => {
    const filled = g.some((x) => x.trim())
    updateDay(dateKey, (d) => {
      d.journal = { g, note }
      d.habits = { ...(d.habits || {}), gratitude: filled }
    })
    if (filled) {
      celebrate()
      toast('Diario guardado. +10 XP', '📓')
    }
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="Diario de gratitud">
      <p className="mb-3 text-sm text-white/60">Hoy estoy agradecido por…</p>
      <div className="space-y-2">
        {g.map((v, i) => (
          <input
            key={i}
            value={v}
            onChange={(e) => setG((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
            placeholder={['Algo pequeño de hoy', 'Una persona', 'Algo de ti mismo'][i]}
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-orange-400/60"
          />
        ))}
      </div>
      <p className="mt-4 mb-2 text-sm text-white/60">Reflexión del día (opcional)</p>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={4}
        placeholder="¿Qué aprendiste hoy? ¿Qué harás mejor mañana?"
        className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-orange-400/60"
      />
      <Button className="mt-4 mb-2 w-full" onClick={save}>
        Guardar
      </Button>
    </Sheet>
  )
}

// ---------------- Día perfecto ----------------
export function PerfectDay({ open, onClose }) {
  const { stats } = useStore()
  const [quote] = useState(() => randomQuote('tkd'))
  useEffect(() => {
    if (open) celebrate('big')
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-6 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.7, y: 40 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
            className="glass w-full max-w-sm rounded-[32px] bg-ink-900/90 p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <Flame size={120} />
            </div>
            <p className="mt-2 text-xs font-bold tracking-[0.25em] text-orange-300 uppercase">Día perfecto</p>
            <h2 className="mt-1 text-3xl font-extrabold">¡Indomable!</h2>
            <p className="mt-2 text-white/65">
              Racha: <b className="text-white">{stats.streaks.perfect.cur} días</b> · +50 XP de bonus
            </p>
            <blockquote className="mt-4 text-sm italic leading-relaxed text-white/75">
              “{quote.t}”<span className="mt-1 block text-xs not-italic text-white/45">— {quote.a}</span>
            </blockquote>
            <Button className="mt-5 w-full" onClick={onClose}>
              Seguir así 🔥
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
