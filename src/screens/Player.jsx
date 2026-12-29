import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X, Pause, Play, SkipForward } from 'lucide-react'
import { useStore } from '../lib/store'
import { getWorkout } from '@shared/plan.js'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import ExerciseImage from '../components/ExerciseImage'
import { Bar, Button, ProgressRing, Stepper, celebrate, haptic, useToast } from '../components/ui'

const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.round(s)) % 60).padStart(2, '0')}`

function buildSteps(plan) {
  const steps = []
  plan.blocks.forEach((b) => {
    const items = b.items.filter((x) => !x.session && !x.label)
    if (!items.length) return
    if (b.circuit) {
      for (let r = 1; r <= b.circuit; r++) {
        items.forEach((x, ii) => {
          const last = ii === items.length - 1
          steps.push({ item: x, block: b.name, set: r, sets: b.circuit, circuit: true, rest: last ? (r < b.circuit ? b.rest || 60 : 0) : 15 })
        })
      }
    } else {
      items.forEach((x) => {
        const sets = x.mins || x.intervals ? 1 : x.sets || 1
        for (let s = 1; s <= sets; s++) steps.push({ item: x, block: b.name, set: s, sets, rest: s < sets ? x.rest || 0 : Math.min(x.rest || 0, 45) })
      })
    }
  })
  return steps
}

// Cuenta regresiva que pita en 3-2-1 y al final (dispara onEnd una sola vez).
function useCountdown(seconds, running, onEnd, resetKey) {
  const [left, setLeft] = useState(seconds)
  const endRef = useRef(onEnd)
  const fired = useRef(false)
  endRef.current = onEnd
  useEffect(() => {
    setLeft(seconds)
    fired.current = false
  }, [seconds, resetKey])
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => clearInterval(id)
  }, [running, resetKey])
  useEffect(() => {
    if (!running) return
    if (left <= 3 && left > 0) play('tick')
    if (left === 0 && !fired.current) {
      fired.current = true
      play('timer')
      haptic([200, 100, 200])
      endRef.current?.()
    }
  }, [left, running])
  return [left, setLeft]
}

function RestScreen({ seconds, next, onDone }) {
  const { belt, items } = useMascot()
  const [total, setTotal] = useState(seconds)
  const [left, setLeft] = useCountdown(seconds, true, onDone)
  return (
    <motion.div key="rest" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-black tracking-[0.2em] text-chung uppercase">Descanso</p>
      <div className="relative my-3">
        <ProgressRing value={left / total} size={220} stroke={16} color="#1FA2FF" color2="#22B8F0">
          <div>
            <p className="tabular text-6xl font-black">{mmss(left)}</p>
          </div>
        </ProgressRing>
        <div className="absolute -right-6 -bottom-4">
          <Tiger mood="drink" size={86} belt={belt} items={items} />
        </div>
      </div>
      <div className="mb-6 flex gap-2">
        <Button variant="ghost" small onClick={() => { setTotal((t) => t + 15); setLeft((l) => l + 15) }}>+15 s</Button>
        <Button color="blue" small onClick={onDone}><SkipForward size={14} /> Saltar</Button>
      </div>
      {next && (
        <div className="tile flex w-full items-center gap-3 p-3 text-left">
          <ExerciseImage info={next.item.info} size={72} />
          <div className="min-w-0">
            <p className="text-xs font-black text-muted uppercase">Siguiente</p>
            <p className="truncate font-black">{next.item.name}</p>
            <p className="text-sm font-bold text-muted">{next.circuit ? `Ronda ${next.set} de ${next.sets}` : `Serie ${next.set} de ${next.sets}`} · {next.item.dose}</p>
          </div>
        </div>
      )}
    </motion.div>
  )
}

function TimedTarget({ seconds, label, color, onEnd, autoStart }) {
  const [running, setRunning] = useState(!!autoStart)
  const [left] = useCountdown(seconds, running, onEnd)
  return (
    <div className="flex flex-col items-center">
      <ProgressRing value={left / seconds} size={170} stroke={14} color={color}>
        <div className="text-center">
          <p className="tabular text-5xl font-black">{mmss(left)}</p>
          <p className="text-xs font-bold text-muted">{label}</p>
        </div>
      </ProgressRing>
      <button onClick={() => { haptic(); play('tap'); setRunning((r) => !r) }} className="mt-3 flex items-center gap-2 rounded-full bg-paper px-4 py-2 font-black">
        {running ? <Pause size={16} /> : <Play size={16} fill="currentColor" />} {running ? 'Pausar' : left < seconds ? 'Seguir' : 'Empezar'}
      </button>
    </div>
  )
}

function IntervalTarget({ cfg, onEnd }) {
  const [round, setRound] = useState(1)
  const [phase, setPhase] = useState('work')
  const [running, setRunning] = useState(false)
  const secs = phase === 'work' ? cfg.work : cfg.rest
  const next = () => {
    if (phase === 'work') setPhase('rest')
    else if (round >= cfg.rounds) onEnd()
    else {
      setRound((r) => r + 1)
      setPhase('work')
    }
  }
  const [left] = useCountdown(secs, running, next, `${phase}-${round}`)
  useEffect(() => {
    if (running) play(phase === 'work' ? 'whoosh' : 'tap')
  }, [phase, round]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-col items-center">
      <motion.p key={phase + round} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="text-3xl font-black" style={{ color: phase === 'work' ? '#FF4D4F' : '#1FA2FF' }}>
        {phase === 'work' ? '¡FUERTE!' : 'Suave'}
      </motion.p>
      <ProgressRing value={left / secs} size={170} stroke={14} color={phase === 'work' ? '#FF4D4F' : '#1FA2FF'}>
        <div className="text-center">
          <p className="tabular text-5xl font-black">{left}</p>
          <p className="text-xs font-bold text-muted">Ronda {round} de {cfg.rounds}</p>
        </div>
      </ProgressRing>
      <button onClick={() => { haptic(); setRunning((r) => !r) }} className="mt-3 flex items-center gap-2 rounded-full bg-paper px-4 py-2 font-black">
        {running ? <Pause size={16} /> : <Play size={16} fill="currentColor" />} {running ? 'Pausar' : 'Empezar'}
      </button>
    </div>
  )
}

export default function Player({ dateKey, onClose }) {
  const { settings, days, updateDay } = useStore()
  const toast = useToast()
  const { belt, items } = useMascot()
  const plan = useMemo(() => getWorkout(dateKey, settings), [dateKey, settings])
  const steps = useMemo(() => (plan ? buildSteps(plan) : []), [plan])
  const w = days[dateKey]?.workout || {}
  const [idx, setIdx] = useState(() => {
    const i = steps.findIndex((s) => (w.sets?.[s.item.id] || 0) < s.set)
    return i < 0 ? 0 : i
  })
  const [phase, setPhase] = useState('work')
  const [weights, setWeights] = useState(() => w.weights || {})
  const startedAt = useRef(Date.now())

  // Último peso usado por ejercicio (días anteriores)
  const last = useMemo(() => {
    const out = {}
    Object.keys(days)
      .filter((k) => k < dateKey)
      .sort()
      .forEach((k) => Object.assign(out, days[k]?.workout?.weights || {}))
    return out
  }, [days, dateKey])

  useEffect(() => {
    let lock
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => lock?.release?.()
  }, [])

  if (!plan || !steps.length) return null
  const step = steps[idx]
  const nextStep = steps[idx + 1]
  const ex = step.item.ex
  const kg = weights[ex] ?? last[ex] ?? 10

  const finishSet = () => {
    play('check')
    haptic(25)
    updateDay(dateKey, (d) => {
      const wk = { ...(d.workout || {}) }
      wk.sets = { ...(wk.sets || {}), [step.item.id]: Math.max(wk.sets?.[step.item.id] || 0, step.set) }
      if (step.item.info?.loaded) wk.weights = { ...(wk.weights || {}), [ex]: kg }
      wk.startedAt ||= new Date().toISOString()
      d.workout = wk
    })
    if (!nextStep) return setPhase('done')
    if (step.rest > 0) setPhase('rest')
    else goNext()
  }
  const goNext = () => {
    setPhase('work')
    setIdx((i) => Math.min(steps.length - 1, i + 1))
  }
  const skip = () => {
    let j = idx + 1
    if (!step.circuit) while (j < steps.length && steps[j].item.id === step.item.id) j++
    if (j >= steps.length) return setPhase('done')
    setPhase('work')
    setIdx(j)
  }
  const complete = () => {
    const mins = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000))
    updateDay(dateKey, (d) => {
      d.workout = { ...(d.workout || {}), done: true, mins }
    })
    celebrate('big')
    toast('¡Sesión completada! +10 XP', '💪')
    onClose()
  }

  const it = step.item
  const color = '#FF4D4F'
  const totalSetsDone = steps.filter((s) => (days[dateKey]?.workout?.sets?.[s.item.id] || 0) >= s.set).length

  return (
    <motion.div className="fixed inset-0 z-[60] flex flex-col bg-white" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
      <div className="pt-safe flex items-center gap-3 px-4 pb-2">
        <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-paper">
          <X size={20} strokeWidth={3} />
        </button>
        <Bar value={(idx + (phase === 'work' ? 0 : 1)) / steps.length} color="#3FC46A" className="h-4 flex-1" />
        <span className="tabular text-sm font-black text-muted">{idx + 1}/{steps.length}</span>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'rest' ? (
          <RestScreen key={`rest-${idx}`} seconds={step.rest} next={nextStep} onDone={goNext} />
        ) : phase === 'done' ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <Tiger mood="celebrate" size={170} belt={belt} items={items} />
            <h2 className="mt-2 text-3xl font-black">¡Entreno terminado!</h2>
            <p className="font-bold text-muted">{plan.title}</p>
            <div className="my-5 grid w-full grid-cols-2 gap-3">
              <div className="tile p-3">
                <p className="text-2xl font-black">{totalSetsDone}</p>
                <p className="text-xs font-bold text-muted">series</p>
              </div>
              <div className="tile p-3">
                <p className="text-2xl font-black">{Math.max(1, Math.round((Date.now() - startedAt.current) / 60000))} min</p>
                <p className="text-xs font-bold text-muted">hoy en la app</p>
              </div>
            </div>
            <Button color="green" className="w-full" onClick={complete}>Marcar sesión completada</Button>
          </motion.div>
        ) : (
          <motion.div key={`w-${idx}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="flex flex-1 flex-col overflow-y-auto px-5">
            <p className="mb-2 text-center text-xs font-black tracking-[0.2em] text-muted uppercase">{step.block}</p>
            <ExerciseImage info={it.info} size="100%" className="h-52 w-full" rounded="rounded-3xl" />
            <h2 className="mt-3 text-center text-2xl leading-tight font-black">{it.name}</h2>
            <p className="text-center text-sm font-bold text-muted">{it.info?.tip}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {it.tempo && <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold">⏱ Tempo {it.tempo}</span>}
              {it.rpe && <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold">💥 Esfuerzo {it.rpe}/10</span>}
              {it.zone && <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold">❤️ Zona {it.zone}</span>}
              {it.note && <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold">{it.note}</span>}
              {it.info?.knee === 'care' && <span className="rounded-full bg-[#FFF1E0] px-2.5 py-1 text-xs font-extrabold text-[#C26A00]">🩹 Si duele &gt; 3/10, cámbialo</span>}
              {it.info?.knee === 'iso' && <span className="rounded-full bg-[#E8F5FF] px-2.5 py-1 text-xs font-extrabold text-chung">🩹 Calma el tendón</span>}
            </div>

            <div className="mt-3 flex justify-center gap-1.5">
              {Array.from({ length: step.sets }).map((_, i) => (
                <span key={i} className="h-2.5 w-7 rounded-full" style={{ background: i < step.set - 1 ? '#3FC46A' : i === step.set - 1 ? color : '#EEF0F5' }} />
              ))}
            </div>
            <p className="mt-1 text-center text-sm font-black text-muted">{step.circuit ? `Ronda ${step.set} de ${step.sets}` : step.sets > 1 ? `Serie ${step.set} de ${step.sets}` : ''}</p>

            <div className="my-4 flex flex-1 flex-col items-center justify-center">
              {it.intervals ? (
                <IntervalTarget cfg={it.intervals} onEnd={finishSet} />
              ) : it.mins ? (
                <TimedTarget key={idx} seconds={it.mins * 60} label={`${it.info?.name}`} color="#FF9F1C" onEnd={finishSet} />
              ) : it.secs ? (
                <TimedTarget key={idx} seconds={it.secs} label="sostén" color={color} onEnd={finishSet} />
              ) : (
                <div className="text-center">
                  <p className="text-7xl leading-none font-black" style={{ color }}>{it.reps ?? it.meters}</p>
                  <p className="font-black text-muted">{it.meters ? 'metros' : 'repeticiones'}</p>
                </div>
              )}
              {it.info?.loaded && (
                <div className="mt-4 flex flex-col items-center">
                  <Stepper value={kg} step={2.5} min={0} max={300} unit="kg" onChange={(v) => setWeights((x) => ({ ...x, [ex]: v }))} />
                  <p className="mt-1 text-xs font-bold text-muted">{last[ex] != null ? `La última vez: ${last[ex]} kg` : 'Elige un peso que te deje 2 repeticiones en reserva'}</p>
                </div>
              )}
            </div>

            <div className="pb-safe sticky bottom-0 bg-white pt-2">
              <Button color="green" className="w-full py-4 text-base" onClick={finishSet}>
                {it.mins || it.intervals ? 'Terminé ✓' : 'Serie hecha ✓'}
              </Button>
              <button onClick={skip} className="w-full py-3 text-center text-sm font-black text-muted">Saltar ejercicio</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
