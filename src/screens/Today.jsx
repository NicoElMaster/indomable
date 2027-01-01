import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { useStore } from '../lib/store'
import { dayItems, habitsFor, settingsFor } from '@shared/rules.js'
import { addDays, diffDays, longDate, shortDate } from '@shared/dates.js'
import { getWorkout, FOCUS } from '@shared/plan.js'
import { mascotState, brokeYesterday } from '@shared/snapshot.js'
import { randomQuote } from '@shared/quotes.js'
import { dailyCard } from '../data/daily'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import ExerciseImage from '../components/ExerciseImage'
import { Bar, Button, Check, HABIT_COLORS, HABIT_ICONS, ProgressRing, Tile, celebrate, haptic, useToast } from '../components/ui'
import { LimitTile, NoFapTile, SleepTile, StudyTile, WaterTile } from '../components/trackers'
import { FoodTile } from '../components/food'
import { BudgetTile } from '../components/budget'
import { WordSearchSheet, WordSearchTile } from '../components/WordSearch'
import { ClassDiarySheet, DailyCardSheet, JournalSheet, PerfectDay, SosSheet } from '../components/sheets'
import Chat from './Chat'
import { BibleCard, BibleSheet, DevotionalCard, GoodDeedSheet, VirtueCard } from '../components/growth'

const ANCHOR = { water: 'water', protein: 'food', kcal: 'food', studyAi: 'study', studyEn: 'study', workout: 'workout', nofap: 'nofap', social: 'limits', games: 'limits' }
const scrollTo = (id) => document.getElementById(ANCHOR[id] || (id.startsWith('h:') ? 'habits' : id))?.scrollIntoView({ behavior: 'smooth', block: 'center' })

function MascotHero({ dateKey, items, plan, onChat }) {
  const { settings, today, stats, days } = useStore()
  const { belt, items: gear } = useMascot()
  const [cheer, setCheer] = useState(null)
  const done = items.filter((i) => i.done).length
  const hour = new Date().getHours()
  const state = useMemo(
    () => mascotState({ items, hour: dateKey === today ? hour : 23, plan, brokeYesterday: dateKey === today && brokeYesterday(stats, days, settings, today) }),
    [items, hour, plan, dateKey, today, stats, days, settings],
  )
  const started = today >= settings.challengeStart
  const dayLabel = started ? `Día ${diffDays(settings.challengeStart, today) + 1} de 365` : (diffDays(today, settings.challengeStart) === 1 ? '¡Mañana empieza el reto!' : `Faltan ${diffDays(today, settings.challengeStart)} días para el reto`)
  const tap = () => {
    haptic(20)
    play('whoosh')
    const q = randomQuote()
    setCheer(q)
    setTimeout(() => setCheer(null), 4500)
  }
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="tile relative overflow-hidden p-4" style={{ background: 'linear-gradient(160deg,#FFF3E2 0%,#FFFFFF 45%,#E9F6FF 100%)' }}>
      <div className="flex items-end gap-2">
        <motion.button whileTap={{ scale: 0.92 }} onClick={tap} className="-mb-1 shrink-0">
          <Tiger mood={cheer ? 'celebrate' : state.mood} size={112} belt={belt} items={gear} />
        </motion.button>
        <div className="relative mb-6 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={cheer?.t || state.msg}
              initial={{ opacity: 0, scale: 0.85, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative rounded-3xl border-2 border-line bg-white px-4 py-3 text-[15px] leading-snug font-extrabold shadow-sm"
            >
              {cheer ? `“${cheer.t}”` : state.msg}
              <span className="absolute top-1/2 -left-[9px] size-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-line bg-white" />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-sm font-extrabold">
        <span className="text-muted">{dayLabel}</span>
        <span>
          {done}/{items.length} hoy
        </span>
      </div>
      <Bar value={done / items.length} color="#3FC46A" className="mt-1.5 h-4" />
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={() => {
          haptic()
          play('tap')
          onChat()
        }}
        className="btn3d mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-line bg-white py-2.5 text-sm font-black text-chung"
        style={{ '--shade': '#E7E9F0' }}
      >
        💬 Pregúntale a Kihap
      </motion.button>
    </motion.section>
  )
}

function WorkoutHero({ dateKey, plan, onOpenPlan, onStart }) {
  const { days } = useStore()
  const { belt, items } = useMascot()
  const [diary, setDiary] = useState(null)
  const w = days[dateKey]?.workout || {}
  if (!plan) {
    return (
      <Tile id="workout" className="flex items-center gap-3">
        <Tiger mood="kick" size={74} belt={belt} items={items} />
        <div className="flex-1">
          <p className="text-xs font-black tracking-wider text-muted uppercase">Entreno</p>
          <p className="text-lg leading-tight font-black">Pre-temporada desde el 1 de enero</p>
          <button onClick={() => onOpenPlan('2027-01-01')} className="mt-1 text-sm font-black text-chung">Ver el plan →</button>
        </div>
      </Tile>
    )
  }
  if (plan.kind === 'rest') {
    return (
      <Tile id="workout" className="flex items-center gap-3">
        <Tiger mood="sleep" size={74} belt={belt} items={items} />
        <div>
          <p className="text-xs font-black tracking-wider text-muted uppercase">Hoy</p>
          <p className="text-lg font-black">Descanso 😴</p>
          <p className="text-sm font-bold text-muted">Recupera, estira y duerme bien</p>
        </div>
      </Tile>
    )
  }
  if (plan.kind === 'tkd') {
    return (
      <Tile id="workout">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-2xl">🥋</span>
          <p className="flex-1 text-lg font-black">Taekwondo · doble sesión</p>
          {w.checks?.am && w.checks?.pm && <span className="rounded-full bg-[#E6F8EC] px-2.5 py-1 text-xs font-black text-jade">✓ Listo</span>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['am', '☀️', 'Mañana'],
            ['pm', '🌙', 'Tarde'],
          ].map(([s, e, l]) => {
            const ok = !!w.checks?.[s]
            return (
              <motion.button
                key={s}
                whileTap={{ scale: 0.95 }}
                onClick={() => setDiary(s)}
                className="flex flex-col items-center rounded-3xl border-2 border-b-4 py-3"
                style={{ borderColor: ok ? '#3FC46A' : '#E7E9F0', background: ok ? '#EFFBF2' : '#fff' }}
              >
                <span className="text-3xl">{e}</span>
                <span className="font-black">{l}</span>
                <span className="text-xs font-bold text-muted">{ok ? `${days[dateKey]?.tkdLog?.[s] ? '📓 ' : ''}Hecho ✓` : 'Toca al terminar'}</span>
              </motion.button>
            )
          })}
        </div>
        <button onClick={() => onOpenPlan(dateKey)} className="mt-3 w-full text-center text-sm font-black text-chung">Rodilla y estiramientos →</button>
        <ClassDiarySheet open={!!diary} session={diary} dateKey={dateKey} onClose={() => setDiary(null)} />
      </Tile>
    )
  }
  const first = plan.blocks.flatMap((b) => b.items).find((x) => x.info?.img && x.info?.kind !== 'cardio') || plan.blocks[0].items[0]
  const setsDone = Object.values(w.sets || {}).reduce((a, b) => a + b, 0)
  const done = !!w.done
  return (
    <Tile id="workout" className="overflow-hidden p-0">
      <div className="relative">
        <ExerciseImage info={first.info} size="100%" rounded="rounded-none" className="h-36 w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute right-4 bottom-3 left-4 text-white">
          <p className="text-xs font-black tracking-wider uppercase opacity-80">Entreno de hoy · {plan.mins} min</p>
          <p className="text-2xl leading-tight font-black">{plan.title}</p>
        </div>
        {done && <span className="absolute top-3 right-3 rounded-full bg-jade px-3 py-1 text-xs font-black text-white">✓ Completado</span>}
      </div>
      <div className="p-4">
        <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
          {plan.focus.map((f) => (
            <span key={f} className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold">{FOCUS[f]}</span>
          ))}
        </div>
        <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-muted">
          <Bar value={setsDone / plan.totalSets} color="#FF4D4F" className="h-2.5 flex-1" />
          {setsDone}/{plan.totalSets} series
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Button color={done ? 'green' : 'red'} onClick={() => onStart(dateKey)}>
            <Play size={16} fill="currentColor" /> {done ? 'Repetir' : setsDone ? 'Continuar' : 'Empezar'}
          </Button>
          <Button variant="ghost" onClick={() => onOpenPlan(dateKey)}>Ver</Button>
        </div>
      </div>
    </Tile>
  )
}

function HabitsGrid({ dateKey, onJournal, onBible, onDeed, onWord }) {
  const { days, settings: current, updateDay } = useStore()
  const toast = useToast()
  const day = days[dateKey] || {}
  const settings = settingsFor(day, current)
  const habits = habitsFor(day, current, dateKey)
  const items = dayItems(day, settings, dateKey)
  const isDone = (h) => items.find((i) => i.id === `h:${h.id}`)?.done
  const n = habits.filter(isDone).length
  const toggle = (h) => {
    if (h.id === 'sleep' && day.sleep) return toast('Se marca con tu registro de sueño', '🌙')
    if (h.id === 'early' && day.sleep?.wake) return toast(`Se marca con tu hora de levantarte (meta ${settings.wakeGoal})`, '🌅')
    if (h.id === 'gratitude') return onJournal()
    if (h.id === 'read' && (day.bible?.n || !isDone(h))) return onBible()
    if (h.id === 'kind') return onDeed()
    if (h.id === 'wordsearch' && !day.habits?.wordsearch) return onWord()
    const next = !day.habits?.[h.id]
    updateDay(dateKey, (d) => {
      d.habits = { ...(d.habits || {}), [h.id]: next }
    })
    if (next) {
      play('check')
      if (n + 1 === habits.length) celebrate()
      else if (h.id === 'church') {
        celebrate()
        toast('¡Bendecido domingo! ⛪ +10 XP', '🙏')
      } else toast(`${h.short || h.name} ✓ +10 XP`, '✨')
    }
  }
  return (
    <Tile id="habits">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-black">Hábitos</h3>
        <ProgressRing value={n / habits.length} size={40} stroke={5} color="#3FC46A">
          <span className="text-[11px] font-black">{n}/{habits.length}</span>
        </ProgressRing>
      </div>
      <div className="grid grid-cols-4 gap-x-2 gap-y-3">
        {habits.map((h) => {
          const Icon = HABIT_ICONS[h.icon] || HABIT_ICONS.custom
          const color = HABIT_COLORS[h.icon] || HABIT_COLORS.custom
          const ok = isDone(h)
          return (
            <motion.button key={h.id} whileTap={{ scale: 0.88 }} onClick={() => { haptic(); toggle(h) }} className="flex flex-col items-center gap-1">
              <motion.div
                animate={{ backgroundColor: ok ? color : '#F0F1F6', scale: ok ? [1, 1.15, 1] : 1 }}
                transition={{ duration: 0.35 }}
                className="relative grid size-14 place-items-center rounded-full"
                style={{ boxShadow: ok ? `0 4px 0 ${color}99` : '0 4px 0 #DADDE6' }}
              >
                <Icon size={24} strokeWidth={2.6} color={ok ? '#fff' : color} />
                {ok && <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-white bg-jade text-[10px] font-black text-white">✓</span>}
              </motion.div>
              <span className="text-center text-[11px] leading-tight font-extrabold">{h.short || h.name}</span>
            </motion.button>
          )
        })}
      </div>
    </Tile>
  )
}

function DailyCardTile({ dateKey, onOpen }) {
  const { days } = useStore()
  const card = useMemo(() => dailyCard(dateKey), [dateKey])
  const q = days[dateKey]?.quiz || {}
  const n = (q.en != null) + (q.ai != null)
  return (
    <Tile as="button" onClick={onOpen} className="w-full" style={{ background: 'linear-gradient(135deg,#FFF0F6,#F1ECFF)' }}>
      <div className="flex items-center gap-3">
        <span className="text-4xl">✨</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black tracking-wider text-grape uppercase">Tarjeta del día · bonus</p>
          <p className="truncate text-lg font-black">🇺🇸 {card.word.w} · 🧠 {card.concept.t}</p>
          <p className="text-xs font-bold text-muted">{n === 2 ? '¡Completada!' : `Mini-quiz · ${n}/2 · +20 XP`}</p>
        </div>
        <Check done={n === 2} color="#9B6BFF" />
      </div>
    </Tile>
  )
}

export default function Today({ onOpenPlan, onStart, goTo }) {
  const { settings, days, today, updateDay } = useStore()
  const [viewKey, setViewKey] = useState(today)
  const [sos, setSos] = useState(false)
  const [journal, setJournal] = useState(false)
  const [card, setCard] = useState(false)
  const [perfect, setPerfect] = useState(false)
  const [chat, setChat] = useState(false)
  const [bible, setBible] = useState(false)
  const [deed, setDeed] = useState(false)
  const [word, setWord] = useState(false)
  useEffect(() => setViewKey(today), [today])

  const isToday = viewKey === today
  const day = days[viewKey] || {}
  const items = dayItems(day, settings, viewKey)
  const pending = items.filter((i) => !i.done)
  const plan = getWorkout(viewKey, settings)

  useEffect(() => {
    if (isToday && !pending.length && !day._celebrated) {
      setPerfect(true)
      updateDay(today, (d) => {
        d._celebrated = true
      })
    }
  }, [pending.length, isToday, day._celebrated, today, updateDay])

  const month = today.slice(0, 7)
  const needPhoto = today >= settings.challengeStart && Number(today.slice(8)) <= 5 && !settings.photos.some((p) => p.month === month)
  const dateLabel = isToday ? 'Hoy' : viewKey === addDays(today, -1) ? 'Ayer' : shortDate(viewKey)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-muted">{longDate(today)}</p>
          <h1 className="text-2xl font-black">{settings.name ? `¡Hola, ${settings.name}!` : '¡Hola, campeón!'}</h1>
        </div>
      </div>

      <MascotHero dateKey={viewKey} items={items} plan={plan} onChat={() => setChat(true)} />

      {needPhoto && (
        <Tile as="button" onClick={() => goTo('progress')} className="flex w-full items-center gap-3" style={{ background: '#FFF7E6', borderColor: '#FFE2A8' }}>
          <span className="text-3xl">📸</span>
          <div className="flex-1">
            <p className="font-black">Foto del mes</p>
            <p className="text-sm font-bold text-muted">Tómala hoy para ver tu cambio físico</p>
          </div>
          <ChevronRight className="text-muted" />
        </Tile>
      )}

      <div className="flex items-center justify-between px-1">
        <button onClick={() => setViewKey(addDays(viewKey, -1))} className="grid size-9 place-items-center rounded-full border-2 border-line bg-white">
          <ChevronLeft size={18} strokeWidth={3} />
        </button>
        <div className="text-center">
          <p className="font-black">{dateLabel}</p>
          {!isToday && (
            <button className="text-xs font-black text-chung" onClick={() => setViewKey(today)}>Volver a hoy</button>
          )}
        </div>
        <button disabled={isToday} onClick={() => setViewKey(addDays(viewKey, 1))} className="grid size-9 place-items-center rounded-full border-2 border-line bg-white disabled:opacity-30">
          <ChevronRight size={18} strokeWidth={3} />
        </button>
      </div>

      {pending.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <span className="shrink-0 self-center text-xs font-black text-muted uppercase">Falta:</span>
          <AnimatePresence>
            {pending.map((p) => (
              <motion.button
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                onClick={() => scrollTo(p.id)}
                className="shrink-0 rounded-full border-2 border-line bg-white px-3 py-1.5 text-[13px] font-extrabold"
              >
                {p.emoji} {p.short}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      )}

      <WorkoutHero dateKey={viewKey} plan={plan} onOpenPlan={onOpenPlan} onStart={onStart} />

      <div className="grid grid-cols-2 gap-3">
        <div id="water"><WaterTile dateKey={viewKey} /></div>
        <div id="food"><FoodTile dateKey={viewKey} /></div>
        <div id="study"><StudyTile dateKey={viewKey} subject="studyAi" /></div>
        <StudyTile dateKey={viewKey} subject="studyEn" />
        <SleepTile dateKey={viewKey} />
        <div id="nofap"><NoFapTile dateKey={viewKey} onSos={() => setSos(true)} /></div>
        <div id="limits"><LimitTile dateKey={viewKey} kind="social" /></div>
        <LimitTile dateKey={viewKey} kind="games" />
        <BudgetTile dateKey={viewKey} />
        <WordSearchTile dateKey={viewKey} />
      </div>

      <HabitsGrid dateKey={viewKey} onJournal={() => setJournal(true)} onBible={() => setBible(true)} onDeed={() => setDeed(true)} onWord={() => setWord(true)} />

      <h2 className="px-1 pt-2 text-lg font-black">🌱 Crecer como persona</h2>
      <VirtueCard dateKey={viewKey} />
      <BibleCard dateKey={viewKey} onOpen={() => setBible(true)} />
      <DevotionalCard dateKey={viewKey} />
      <Tile as="button" onClick={() => setJournal(true)} className="flex w-full items-center gap-3" style={{ background: 'linear-gradient(135deg,#F6EEFF,#FFFFFF 60%)' }}>
        <span className="text-4xl">📓</span>
        <div className="flex-1">
          <p className="text-[11px] font-black tracking-wider text-[#C158DC] uppercase">Cierre del día</p>
          <p className="text-lg leading-tight font-black">Gratitud y reflexión</p>
          <p className="text-xs font-bold text-muted">{day.journal?.r ? 'Hecho ✓ · toca para ver' : '3 gracias, qué hice bien, qué mejoro y a quién ayudé'}</p>
        </div>
        <Check done={!!day.journal?.r || !!day.habits?.gratitude} color="#C158DC" />
      </Tile>
      <DailyCardTile dateKey={viewKey} onOpen={() => setCard(true)} />

      <SosSheet open={sos} onClose={() => setSos(false)} />
      <JournalSheet open={journal} onClose={() => setJournal(false)} dateKey={viewKey} />
      <BibleSheet open={bible} onClose={() => setBible(false)} dateKey={viewKey} />
      <GoodDeedSheet open={deed} onClose={() => setDeed(false)} dateKey={viewKey} />
      <WordSearchSheet open={word} onClose={() => setWord(false)} dateKey={viewKey} />
      <DailyCardSheet open={card} onClose={() => setCard(false)} dateKey={viewKey} />
      <PerfectDay open={perfect} onClose={() => setPerfect(false)} />
      <AnimatePresence>{chat && <Chat onClose={() => setChat(false)} />}</AnimatePresence>
    </div>
  )
}
