import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Quote, RefreshCw } from 'lucide-react'
import { useStore } from '../lib/store'
import { dayItems } from '@shared/rules.js'
import { addDays, diffDays, longDate, shortDate } from '@shared/dates.js'
import { quoteOfDay, randomQuote } from '@shared/quotes.js'
import { AnimatedNumber, ProgressRing, haptic } from '../components/ui'
import Flame from '../components/Flame'
import { HabitsCard, NoFapCard, SocialCard, StudyCard, WaterCard, WorkoutCard } from '../components/cards'
import { JournalSheet, PerfectDay, SosSheet } from '../components/sheets'

const ANCHOR = { water: 'water', studyAi: 'study', studyEn: 'study', workout: 'workout', nofap: 'nofap', social: 'social' }
const scrollTo = (id) => document.getElementById(ANCHOR[id] || (id.startsWith('h:') ? 'habits' : id))?.scrollIntoView({ behavior: 'smooth', block: 'center' })

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function BeltChip() {
  const { stats } = useStore()
  const b = stats.belt
  return (
    <div className="glass flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5">
      <span className="relative h-4 w-7 overflow-hidden rounded-[5px]" style={{ background: b.color }}>
        {b.stripe && <span className="absolute inset-y-0 right-1 w-1" style={{ background: b.stripe }} />}
      </span>
      <span className="text-xs font-bold">
        <AnimatedNumber value={stats.xp} /> XP
      </span>
    </div>
  )
}

export default function Today({ onOpenPlan }) {
  const { settings, days, today, stats, updateDay } = useStore()
  const [viewKey, setViewKey] = useState(today)
  const [sos, setSos] = useState(false)
  const [journal, setJournal] = useState(false)
  const [perfect, setPerfect] = useState(false)
  const [quote, setQuote] = useState(null)
  useEffect(() => setViewKey(today), [today])

  const isToday = viewKey === today
  const day = days[viewKey] || {}
  const items = dayItems(day, settings, viewKey)
  const done = items.filter((i) => i.done).length
  const score = done / items.length
  const pending = items.filter((i) => !i.done)

  useEffect(() => {
    if (isToday && score === 1 && !day._celebrated) {
      setPerfect(true)
      updateDay(today, (d) => {
        d._celebrated = true
      })
    }
  }, [score, isToday, day._celebrated, today, updateDay])

  const started = today >= settings.challengeStart
  const challengeLabel = started
    ? `Día ${diffDays(settings.challengeStart, today) + 1} de 365`
    : `Faltan ${diffDays(today, settings.challengeStart)} días para el reto`
  const q = quote || quoteOfDay(viewKey)
  const dateLabel = isToday ? 'Hoy' : viewKey === addDays(today, -1) ? 'Ayer' : shortDate(viewKey)
  const streak = stats.streaks.perfect

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <header className="flex items-start justify-between">
        <div>
          <p className="text-sm text-white/50">{longDate(today)}</p>
          <h1 className="text-2xl font-extrabold">
            {greeting()}
            {settings.name ? `, ${settings.name}` : ''}
          </h1>
        </div>
        <BeltChip />
      </header>

      {/* Racha */}
      <motion.section
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-[28px] border border-white/8 bg-gradient-to-br from-[#3a0d16] via-ink-900 to-[#0d1a3a] p-5"
      >
        <div className="pointer-events-none absolute -top-20 -left-16 size-56 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <ProgressRing value={score} size={118} stroke={9}>
            <Flame size={64} lit={streak.cur > 0 || score > 0} level={0.5 + score / 2} />
          </ProgressRing>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.2em] text-orange-200/70 uppercase">Racha indomable</p>
            <p className="text-5xl leading-none font-extrabold">
              <AnimatedNumber value={streak.cur} />
              <span className="ml-1 text-lg font-bold text-white/60">{streak.cur === 1 ? 'día' : 'días'}</span>
            </p>
            <p className="mt-1.5 text-sm text-white/65">{challengeLabel}</p>
            <p className="text-xs text-white/45">
              Hoy {Math.round(score * 100)}% · Récord {streak.best}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Frase */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          haptic()
          setQuote(randomQuote())
        }}
        className="glass relative w-full rounded-3xl p-4 text-left"
      >
        <Quote size={18} className="mb-1 text-orange-300/70" />
        <AnimatePresence mode="wait">
          <motion.div key={q.t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
            <p className="text-[15px] leading-relaxed font-medium">{q.t}</p>
            <p className="mt-1.5 text-xs text-white/45">— {q.a}</p>
          </motion.div>
        </AnimatePresence>
        <RefreshCw size={13} className="absolute top-4 right-4 text-white/25" />
      </motion.button>

      {/* Selector de día */}
      <div className="flex items-center justify-between">
        <button onClick={() => setViewKey(addDays(viewKey, -1))} className="grid size-9 place-items-center rounded-full bg-white/6">
          <ChevronLeft size={18} />
        </button>
        <div className="text-center">
          <p className="font-bold">{dateLabel}</p>
          {!isToday && (
            <button className="text-xs text-orange-300" onClick={() => setViewKey(today)}>
              Volver a hoy
            </button>
          )}
        </div>
        <button disabled={isToday} onClick={() => setViewKey(addDays(viewKey, 1))} className="grid size-9 place-items-center rounded-full bg-white/6 disabled:opacity-20">
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Lo que falta */}
      <section className="glass rounded-3xl p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[15px] font-bold">{isToday ? 'Te falta hoy' : 'Quedó pendiente'}</h3>
          <span className="tabular text-sm text-white/50">
            {done}/{items.length}
          </span>
        </div>
        {pending.length ? (
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {pending.map((p) => (
                <motion.button
                  key={p.id}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  onClick={() => scrollTo(p.id)}
                  className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${p.checkin ? 'bg-violet-500/15 text-violet-200' : 'bg-white/8 text-white/85'}`}
                >
                  {p.short}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <p className="text-sm font-semibold text-emerald-300">Todo cumplido. Día perfecto 🔥</p>
        )}
      </section>

      <WorkoutCard dateKey={viewKey} onOpenPlan={onOpenPlan} />
      <WaterCard dateKey={viewKey} />
      <StudyCard dateKey={viewKey} />
      <NoFapCard dateKey={viewKey} onSos={() => setSos(true)} />
      <HabitsCard dateKey={viewKey} onJournal={() => setJournal(true)} />
      <SocialCard dateKey={viewKey} />

      <SosSheet open={sos} onClose={() => setSos(false)} />
      <JournalSheet open={journal} onClose={() => setJournal(false)} dateKey={viewKey} />
      <PerfectDay open={perfect} onClose={() => setPerfect(false)} />
    </div>
  )
}
