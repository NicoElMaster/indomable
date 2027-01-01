import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Volume2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { randomQuote } from '@shared/quotes.js'
import { weekStats, mondayOf } from '@shared/rules.js'
import { addDays } from '@shared/dates.js'
import { dailyCard } from '../data/daily'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { AnimatedNumber, Bar, Button, Check, Modal, Sheet, celebrate, haptic, useToast } from './ui'
import EnglishPractice from './EnglishPractice'

const speak = (text, lang) => {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = 0.9
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch {
    /* sin voz */
  }
}
export { speak }

// ---------------- SOS NoFap ----------------
const PHASES = [
  { label: 'Inhala', scale: 1 },
  { label: 'Sostén', scale: 1 },
  { label: 'Exhala', scale: 0.55 },
  { label: 'Sostén', scale: 0.55 },
]
const ACTIONS = ['20 flexiones ahora mismo', 'Ducha fría de 2 minutos', 'Sal a caminar 10 min sin el celular', 'Deja el celular en otra habitación', 'Ora o medita 5 minutos', 'Escríbele o llama a un amigo']

function Breathing() {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const phase = Math.floor(t / 4) % 4
  useEffect(() => haptic(8), [phase])
  return (
    <div className="flex flex-col items-center py-3">
      <div className="relative grid size-48 place-items-center">
        <motion.div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#C9B6FF] to-[#9ADFFF]" animate={{ scale: PHASES[phase].scale }} transition={{ duration: 4, ease: 'easeInOut' }} />
        <motion.div className="absolute inset-5 rounded-full bg-gradient-to-br from-[#9B6BFF] to-[#1FA2FF]" animate={{ scale: PHASES[phase].scale }} transition={{ duration: 4, ease: 'easeInOut' }} />
        <div className="relative text-center text-white">
          <AnimatePresence mode="wait">
            <motion.p key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xl font-black">
              {PHASES[phase].label}
            </motion.p>
          </AnimatePresence>
          <p className="tabular text-4xl font-black">{4 - (t % 4)}</p>
        </div>
      </div>
      <p className="mt-2 text-xs font-bold text-muted">Respiración cuadrada · ciclos: {Math.floor(t / 16)}</p>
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
      <p className="font-semibold text-muted">Las ganas son una ola: suben y bajan en 10–15 minutos. Solo no actúes mientras pasa.</p>
      {open && <Breathing />}
      <div className="flex items-center gap-3 rounded-3xl bg-white p-3 shadow-sm">
        <Tiger mood="fire" size={70} />
        <div>
          <p className="text-3xl font-black">{streak} días</p>
          <p className="text-sm font-bold text-muted">¿Los vas a cambiar por 5 minutos?</p>
        </div>
      </div>
      {settings.why && (
        <div className="mt-3 rounded-3xl border-2 border-[#FFE2A8] bg-[#FFF7E6] p-4">
          <p className="mb-1 text-xs font-black tracking-wider text-[#C98500] uppercase">Tu porqué</p>
          <p className="font-bold">{settings.why}</p>
        </div>
      )}
      <p className="mt-4 mb-1 font-black">Haz una de estas ya:</p>
      {ACTIONS.map((a, i) => (
        <button key={a} onClick={() => { haptic(); play(done[i] ? 'tap' : 'check'); setDone((d) => ({ ...d, [i]: !d[i] })) }} className="flex w-full items-center gap-3 py-2 text-left font-bold">
          <Check done={!!done[i]} color="#9B6BFF" size={26} />
          {a}
        </button>
      ))}
      <blockquote className="mt-3 rounded-3xl bg-paper p-4 font-bold italic">
        “{quote.t}”<span className="mt-1 block text-xs not-italic text-muted">— {quote.a}</span>
      </blockquote>
      <Button color="purple" className="mt-4 mb-3 w-full" onClick={onClose}>Ya pasó. Sigo firme 🛡️</Button>
    </Sheet>
  )
}

// ---------------- Cierre del día: gratitud + reflexión ----------------
const REFLECT = [
  ['bien', '💪', '¿Qué hice bien hoy?'],
  ['mejorar', '🎯', '¿Qué mejoro mañana?'],
  ['ayude', '🤝', '¿A quién ayudé hoy?'],
]
const MOOD_FACES = ['😫', '😕', '😐', '🙂', '🔥']

export function JournalSheet({ open, onClose, dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const saved = days[dateKey]?.journal || {}
  const [g, setG] = useState(saved.g || ['', '', ''])
  const [r, setR] = useState(saved.r || {})
  const [mood, setMood] = useState(saved.mood ?? null)
  useEffect(() => {
    if (open) {
      setG(saved.g || ['', '', ''])
      setR(saved.r || {})
      setMood(saved.mood ?? null)
    }
  }, [open, dateKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    const filled = g.some((x) => x.trim())
    const reflected = Object.values(r).some((x) => String(x || '').trim())
    const first = !saved.r && reflected
    updateDay(dateKey, (d) => {
      d.journal = { g, r: reflected ? r : undefined, mood }
      d.habits = { ...(d.habits || {}), gratitude: filled }
    })
    if (filled || reflected) {
      celebrate()
      toast(first ? 'Día cerrado con reflexión · +20 XP' : 'Cierre del día guardado', '📓')
    }
    onClose()
  }
  const field = 'w-full rounded-2xl border-2 border-line bg-white px-4 py-3 font-bold outline-none focus:border-[#C158DC]'
  return (
    <Sheet open={open} onClose={onClose} title="📓 Cierre del día">
      <p className="mb-2 font-black">¿Cómo te sentiste hoy?</p>
      <div className="mb-4 flex justify-between">
        {MOOD_FACES.map((m, i) => (
          <motion.button key={m} whileTap={{ scale: 0.85 }} animate={{ scale: mood === i ? 1.25 : 1, opacity: mood == null || mood === i ? 1 : 0.4 }} onClick={() => { haptic(); setMood(i) }} className="text-4xl">
            {m}
          </motion.button>
        ))}
      </div>
      <p className="mb-2 font-black">🙏 Hoy agradezco…</p>
      <div className="space-y-2">
        {g.map((v, i) => (
          <input key={i} value={v} onChange={(e) => setG((x) => x.map((y, j) => (j === i ? e.target.value : y)))} placeholder={['Algo bueno de hoy', 'Una persona', 'Algo de ti'][i]} className={field} />
        ))}
      </div>
      <p className="mt-4 mb-2 font-black">🪞 Reflexión</p>
      <div className="space-y-2">
        {REFLECT.map(([k, e, q]) => (
          <div key={k}>
            <p className="mb-1 text-sm font-extrabold text-muted">{e} {q}</p>
            <input value={r[k] || ''} onChange={(ev) => setR((x) => ({ ...x, [k]: ev.target.value }))} className={field} />
          </div>
        ))}
      </div>
      <Button color="purple" className="mt-4 mb-3 w-full" onClick={save}>Guardar y cerrar el día</Button>
    </Sheet>
  )
}

// ---------------- Día perfecto ----------------
export function PerfectDay({ open, onClose }) {
  const { stats, settings } = useStore()
  const { belt, items } = useMascot()
  const [quote] = useState(() => randomQuote('tkd'))
  useEffect(() => {
    if (open) celebrate('big')
  }, [open])
  return (
    <Modal open={open} onClose={onClose}>
      <div className="flex justify-center">
        <Tiger mood="celebrate" size={150} belt={belt} items={items} />
      </div>
      <p className="mt-1 text-xs font-black tracking-[0.25em] text-fire uppercase">Día perfecto</p>
      <h2 className="text-3xl font-black">¡Indomable!</h2>
      <p className="mt-1 font-bold text-muted">
        Racha de <b className="text-ink">{stats.streaks.perfect.cur} días</b> · +50 XP · +10 🪙
      </p>
      <blockquote className="mt-3 text-sm font-bold italic text-muted">“{quote.t}” — {quote.a}</blockquote>
      <Button color="orange" className="mt-5 w-full" onClick={onClose}>Seguir así{settings.name ? `, ${settings.name}` : ''}</Button>
    </Modal>
  )
}

// ---------------- Subiste de nivel ----------------
export function LevelUp({ open, level, onClose }) {
  const { belt, items } = useMascot()
  useEffect(() => {
    if (open) {
      play('level')
      celebrate('big')
    }
  }, [open])
  return (
    <Modal open={open} onClose={onClose}>
      <div className="relative mx-auto grid size-32 place-items-center">
        <motion.div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#FFC93C] to-[#FF9F1C]" animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} style={{ clipPath: 'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)' }} />
        <span className="relative text-4xl font-black text-white drop-shadow">{level?.level}</span>
      </div>
      <p className="mt-2 text-xs font-black tracking-[0.25em] text-fire uppercase">¡Subiste de nivel!</p>
      <h2 className="text-3xl font-black">Nivel {level?.level}</h2>
      <p className="font-extrabold text-muted">{level?.title}</p>
      <div className="mt-2 flex justify-center">
        <Tiger mood="fire" size={110} belt={belt} items={items} />
      </div>
      <Button color="gold" className="mt-3 w-full" onClick={onClose}>¡Vamos!</Button>
    </Modal>
  )
}

// ---------------- Resumen semanal ----------------
export function WeeklySummary({ open, onClose, monday }) {
  const { days, settings, today } = useStore()
  const { belt, items } = useMascot()
  const w = useMemo(() => (monday ? weekStats(days, settings, monday, today) : null), [days, settings, monday, today])
  const prev = useMemo(() => (monday ? weekStats(days, settings, addDays(monday, -7), today) : null), [days, settings, monday, today])
  useEffect(() => {
    if (open) play('level')
  }, [open])
  if (!w) return null
  const pct = Math.round(w.avg * 100)
  const diff = prev?.days ? Math.round((w.avg - prev.avg) * 100) : null
  const mood = pct >= 85 ? 'celebrate' : pct >= 60 ? 'fire' : pct >= 35 ? 'happy' : 'sad'
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
  return (
    <Modal open={open} onClose={onClose}>
      <p className="text-xs font-black tracking-[0.25em] text-chung uppercase">Tu semana</p>
      <div className="flex items-center justify-center gap-2">
        <Tiger mood={mood} size={90} belt={belt} items={items} />
        <div className="text-left">
          <p className="text-5xl font-black">
            <AnimatedNumber value={pct} />%
          </p>
          {diff != null && <p className={`font-black ${diff >= 0 ? 'text-jade' : 'text-hong'}`}>{diff >= 0 ? `▲ ${diff}%` : `▼ ${-diff}%`} vs la anterior</p>}
        </div>
      </div>
      <div className="mt-3 flex h-24 items-end justify-between gap-1.5 px-2">
        {labels.map((l, i) => {
          const v = w.scores[i]
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(6, (v ?? 0) * 72)}px` }} transition={{ delay: i * 0.06, type: 'spring' }} className="w-full rounded-lg" style={{ background: v === 1 ? 'linear-gradient(#FFC93C,#FF9F1C)' : v ? '#BFE6FF' : '#EEF0F5' }} />
              <span className="text-[11px] font-black text-muted">{l}</span>
            </div>
          )
        })}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ['🔥', w.perfect, 'perfectos'],
          ['🥋', w.sessions, 'entrenos'],
          ['🧠', `${(w.study / 60).toFixed(1)} h`, 'estudio'],
        ].map(([e, v, l]) => (
          <div key={l} className="rounded-2xl bg-paper p-2">
            <p className="text-lg font-black">{e} {v}</p>
            <p className="text-[11px] font-bold text-muted">{l}</p>
          </div>
        ))}
      </div>
      <Button color="blue" className="mt-4 w-full" onClick={onClose}>A por la siguiente</Button>
    </Modal>
  )
}

// ---------------- Tarjeta del día ----------------
export function DailyCardSheet({ open, onClose, dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const card = useMemo(() => dailyCard(dateKey), [dateKey])
  const quiz = days[dateKey]?.quiz || {}
  const [pick, setPick] = useState({})
  useEffect(() => {
    if (open) setPick({})
  }, [open])
  const answer = (kind, opt, correct) => {
    if (quiz[kind] != null) return
    const ok = opt === correct
    setPick((p) => ({ ...p, [kind]: opt }))
    play(ok ? 'check' : 'wrong')
    haptic(ok ? 15 : 40)
    updateDay(dateKey, (d) => {
      d.quiz = { ...(d.quiz || {}), [kind]: ok }
    })
    if (ok) toast('¡Correcto! +10 XP +3 🪙', '✨')
  }
  const Quiz = ({ kind, q }) => (
    <div className="mt-3 grid gap-2">
      {q.options.map((o) => {
        const chosen = pick[kind] === o
        const answered = quiz[kind] != null
        const correct = o === q.answer
        const bg = answered && correct ? '#E6F8EC' : chosen && !correct ? '#FFE8E8' : '#fff'
        const bd = answered && correct ? '#3FC46A' : chosen && !correct ? '#FF4D4F' : '#E7E9F0'
        return (
          <motion.button key={o} whileTap={{ scale: 0.97 }} onClick={() => answer(kind, o, q.answer)} className="rounded-2xl border-2 border-b-4 px-4 py-3 text-left font-extrabold" style={{ background: bg, borderColor: bd }}>
            {o}
          </motion.button>
        )
      })}
    </div>
  )
  return (
    <Sheet open={open} onClose={onClose} title="✨ Tarjeta del día">
      <div className="rounded-3xl bg-gradient-to-br from-[#FFE9F2] to-[#FFF4E8] p-4">
        <p className="text-xs font-black tracking-wider text-rose uppercase">Inglés 🇺🇸</p>
        <div className="flex items-center gap-2">
          <p className="text-3xl font-black">{card.word.w}</p>
          <button onClick={() => speak(card.word.w, 'en-US')} className="grid size-9 place-items-center rounded-full bg-white text-rose shadow-sm">
            <Volume2 size={18} />
          </button>
        </div>
        <p className="mt-1 font-bold">“{card.word.ex}”</p>
        <p className="text-sm font-semibold text-muted">{quiz.en != null ? card.word.exEs : '¿Qué significa? Responde para ver la traducción'}</p>
        <Quiz kind="en" q={card.word.quiz} />
        <EnglishPractice dateKey={dateKey} word={card.word} />
      </div>
      <div className="mt-3 rounded-3xl bg-gradient-to-br from-[#EEE8FF] to-[#E8F6FF] p-4">
        <p className="text-xs font-black tracking-wider text-grape uppercase">Concepto de IA 🧠</p>
        <p className="text-2xl font-black">{card.concept.t}</p>
        {quiz.ai != null ? (
          <>
            <p className="mt-1 font-bold">{card.concept.es}</p>
            <p className="text-sm font-semibold text-muted">Ej.: {card.concept.ex}</p>
          </>
        ) : (
          <p className="text-sm font-semibold text-muted">¿Qué es? Elige la definición correcta</p>
        )}
        <Quiz kind="ai" q={card.concept.quiz} />
      </div>
      <div className="h-4" />
    </Sheet>
  )
}

// ---------------- Diario de clase ----------------
export const CLASS_TAGS = [
  { id: 'tecnica', emoji: '🦶', label: 'Técnica' },
  { id: 'combate', emoji: '🥊', label: 'Combate' },
  { id: 'poomsae', emoji: '🥋', label: 'Poomsae' },
  { id: 'fisico', emoji: '💪', label: 'Físico' },
  { id: 'flex', emoji: '🧘', label: 'Flexibilidad' },
  { id: 'rompimiento', emoji: '🪵', label: 'Rompimiento' },
]
export const MOODS = ['😫', '😕', '😐', '🙂', '🔥']

export function ClassDiarySheet({ open, onClose, dateKey, session }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const saved = days[dateKey]?.tkdLog?.[session]
  const [tags, setTags] = useState(saved?.tags || [])
  const [mood, setMood] = useState(saved?.mood ?? 3)
  const [note, setNote] = useState(saved?.note || '')
  useEffect(() => {
    if (open) {
      setTags(saved?.tags || [])
      setMood(saved?.mood ?? 3)
      setNote(saved?.note || '')
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    const first = !saved
    updateDay(dateKey, (d) => {
      d.tkdLog = { ...(d.tkdLog || {}), [session]: { tags, mood, note } }
      d.workout = { ...(d.workout || {}), checks: { ...(d.workout?.checks || {}), [session]: true } }
    })
    if (first) {
      celebrate()
      toast('Clase registrada. +10 XP +3 🪙', '🥋')
    }
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={session === 'am' ? '☀️ Clase de la mañana' : '🌙 Clase de la tarde'}>
      <p className="mb-2 font-black">¿Qué trabajaste?</p>
      <div className="grid grid-cols-3 gap-2">
        {CLASS_TAGS.map((t) => {
          const on = tags.includes(t.id)
          return (
            <motion.button
              key={t.id}
              whileTap={{ scale: 0.92 }}
              onClick={() => { haptic(); play('tap'); setTags((x) => (on ? x.filter((y) => y !== t.id) : [...x, t.id])) }}
              className="rounded-2xl border-2 border-b-4 py-3 text-center"
              style={{ borderColor: on ? '#1FA2FF' : '#E7E9F0', background: on ? '#E8F5FF' : '#fff' }}
            >
              <span className="text-3xl">{t.emoji}</span>
              <p className="text-xs font-extrabold">{t.label}</p>
            </motion.button>
          )
        })}
      </div>
      <p className="mt-4 mb-2 font-black">¿Cómo te sentiste?</p>
      <div className="flex justify-between">
        {MOODS.map((m, i) => (
          <motion.button key={m} whileTap={{ scale: 0.85 }} animate={{ scale: mood === i ? 1.25 : 1, opacity: mood === i ? 1 : 0.45 }} onClick={() => { haptic(); setMood(i) }} className="text-4xl">
            {m}
          </motion.button>
        ))}
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Algo que aprendiste (opcional)" className="mt-4 w-full rounded-2xl border-2 border-line px-4 py-3 font-bold outline-none focus:border-chung" />
      <Button color="blue" className="mt-4 mb-3 w-full" onClick={save}>Guardar clase</Button>
    </Sheet>
  )
}

export function XpBar({ value }) {
  return <Bar value={value} color="#FFC93C" className="h-3" />
}
