import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Play, CirclePlay } from 'lucide-react'
import { useStore } from '../lib/store'
import { getWorkout, isWorkoutDone, KIND_LABEL, FOCUS, PRESEASON_KEYS } from '@shared/plan.js'
import { addDays, fromKey, longDate } from '@shared/dates.js'
import { ytSearch } from '../data/dojang'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import ExerciseImage from '../components/ExerciseImage'
import { Button, Sheet, Stepper, Tile, celebrate, haptic, useToast } from '../components/ui'
import { ClassDiarySheet } from '../components/sheets'

const KIND_COLOR = { home: '#FF9F1C', gym: '#FF4D4F', rest: '#7C6CF2', light: '#3FC46A', tkd: '#1FA2FF' }

function Collapsible({ title, emoji, children }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="tile overflow-hidden">
      <button onClick={() => { haptic(); play('tap'); setOpen(!open) }} className="flex w-full items-center gap-3 p-4 text-left">
        <span className="text-2xl">{emoji}</span>
        <span className="flex-1 font-black">{title}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown size={20} className="text-muted" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="grid gap-2 px-4 pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

const Rule = ({ e, t, d }) => (
  <div className="flex gap-3 rounded-2xl bg-paper p-3">
    <span className="text-2xl">{e}</span>
    <div>
      <p className="font-black">{t}</p>
      <p className="text-sm font-semibold text-muted">{d}</p>
    </div>
  </div>
)

export function KneeSlider({ dateKey }) {
  const { days, updateDay } = useStore()
  const knee = days[dateKey]?.workout?.knee
  const color = knee == null ? '#8A8FA3' : knee <= 3 ? '#3FC46A' : knee <= 5 ? '#FF9F1C' : '#FF4D4F'
  const face = knee == null ? '🦵' : knee <= 3 ? '😀' : knee <= 5 ? '😬' : '🤕'
  return (
    <Tile>
      <div className="mb-1 flex items-center gap-3">
        <span className="text-3xl">{face}</span>
        <div className="flex-1">
          <p className="font-black">Dolor de rodilla hoy</p>
          <p className="text-xs font-bold" style={{ color }}>
            {knee == null ? 'Desliza para registrar' : knee <= 3 ? 'Bien: sigue el plan' : knee <= 5 ? 'Baja carga y saltos' : 'Para y consulta a un fisio'}
          </p>
        </div>
        <span className="text-2xl font-black" style={{ color }}>{knee ?? '–'}</span>
      </div>
      <input
        type="range"
        min="0"
        max="10"
        value={knee ?? 0}
        onChange={(e) => updateDay(dateKey, (d) => { d.workout = { ...(d.workout || {}), knee: Number(e.target.value) } })}
        className="w-full"
      />
    </Tile>
  )
}

function ExerciseSheet({ item, dateKey, onClose }) {
  const { days, updateDay } = useStore()
  const w = days[dateKey]?.workout || {}
  const done = w.sets?.[item?.id] || 0
  const last = useMemo(() => {
    if (!item) return null
    let v = null
    Object.keys(days).filter((k) => k < dateKey).sort().forEach((k) => {
      const x = days[k]?.workout?.weights?.[item.ex]
      if (x != null) v = x
    })
    return v
  }, [days, dateKey, item])
  if (!item) return <Sheet open={false} onClose={onClose} />
  const kg = w.weights?.[item.ex] ?? last ?? 10
  const setSets = (n) => {
    play(n > done ? 'check' : 'tap')
    updateDay(dateKey, (d) => {
      d.workout = { ...(d.workout || {}), sets: { ...(d.workout?.sets || {}), [item.id]: n } }
    })
  }
  return (
    <Sheet open={!!item} onClose={onClose} title={item.name}>
      <ExerciseImage info={item.info} size="100%" className="h-56 w-full" rounded="rounded-3xl" />
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-[#FFE8E8] px-3 py-1 text-sm font-black text-hong">{item.dose}</span>
        {item.rest > 0 && <span className="rounded-full bg-paper px-3 py-1 text-sm font-extrabold">⏱ {item.rest} s descanso</span>}
        {item.tempo && <span className="rounded-full bg-paper px-3 py-1 text-sm font-extrabold">Tempo {item.tempo}</span>}
        {item.rpe && <span className="rounded-full bg-paper px-3 py-1 text-sm font-extrabold">Esfuerzo {item.rpe}/10</span>}
        {item.zone && <span className="rounded-full bg-paper px-3 py-1 text-sm font-extrabold">Zona {item.zone}</span>}
        {item.note && <span className="rounded-full bg-paper px-3 py-1 text-sm font-extrabold">{item.note}</span>}
      </div>
      <p className="mt-3 text-lg font-extrabold">💡 {item.info?.tip}</p>
      {item.sets > 1 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-black text-muted uppercase">Series hechas</p>
          <div className="flex gap-2">
            {Array.from({ length: item.sets }).map((_, i) => (
              <motion.button key={i} whileTap={{ scale: 0.85 }} onClick={() => setSets(done === i + 1 ? i : i + 1)} className="grid size-12 place-items-center rounded-2xl border-2 border-b-4 text-lg font-black" style={{ background: i < done ? '#3FC46A' : '#fff', color: i < done ? '#fff' : '#8A8FA3', borderColor: i < done ? '#2E9E53' : '#E7E9F0' }}>
                {i < done ? '✓' : i + 1}
              </motion.button>
            ))}
          </div>
        </div>
      )}
      {item.info?.loaded && (
        <div className="mt-4 flex items-center justify-between rounded-3xl bg-paper p-3">
          <div>
            <p className="font-black">Peso</p>
            <p className="text-xs font-bold text-muted">{last != null ? `Última vez: ${last} kg` : 'Deja 2 reps en reserva'}</p>
          </div>
          <Stepper value={kg} step={2.5} min={0} max={300} unit="kg" onChange={(v) => updateDay(dateKey, (d) => { d.workout = { ...(d.workout || {}), weights: { ...(d.workout?.weights || {}), [item.ex]: v } } })} />
        </div>
      )}
      <a href={ytSearch(`${item.info?.name} técnica correcta`)} target="_blank" rel="noreferrer" className="btn3d mt-4 mb-3 flex items-center justify-center gap-2 rounded-2xl bg-[#FF0033] py-3.5 text-sm font-black text-white uppercase" style={{ '--shade': '#C40027' }}>
        <CirclePlay size={18} /> Ver cómo se hace
      </a>
    </Sheet>
  )
}

export default function Training({ focusKey, onStart }) {
  const { settings, days, today, updateDay } = useStore()
  const toast = useToast()
  const { belt, items: gear } = useMascot()
  const [sheet, setSheet] = useState(null)
  const [diary, setDiary] = useState(null)

  const strip = useMemo(() => {
    if (today < settings.tkdStart) return [...PRESEASON_KEYS, settings.tkdStart]
    const out = []
    for (let k = addDays(today, -6); k <= addDays(today, 3); k = addDays(k, 1)) out.push(k)
    return out
  }, [today, settings.tkdStart])
  const [sel, setSel] = useState(() => focusKey || (strip.includes(today) ? today : strip[0]))
  useEffect(() => {
    if (focusKey) setSel(focusKey)
  }, [focusKey])
  const stripRef = useRef(null)
  useEffect(() => {
    stripRef.current?.querySelector(`[data-key="${sel}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [sel])

  const plan = getWorkout(sel, settings)
  const w = days[sel]?.workout || {}
  const done = plan ? isWorkoutDone(w, plan) : false
  const color = plan ? KIND_COLOR[plan.kind] : '#8A8FA3'
  const setsDone = Object.values(w.sets || {}).reduce((a, b) => a + b, 0)

  const markDone = () => {
    updateDay(sel, (d) => {
      d.workout = { ...(d.workout || {}), done: !done }
    })
    if (!done) {
      celebrate('big')
      toast('¡Sesión completada! +10 XP', '💪')
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-bold text-muted">{today < settings.tkdStart ? 'Pre-temporada · 1 al 11 de enero' : 'Temporada de taekwondo'}</p>
        <h1 className="text-2xl font-black">Entreno</h1>
      </header>

      <div ref={stripRef} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {strip.map((k) => {
          const p = getWorkout(k, settings)
          const ok = p?.required && isWorkoutDone(days[k]?.workout, p)
          const missed = p?.required && !ok && k < today
          const active = k === sel
          return (
            <motion.button
              key={k}
              data-key={k}
              whileTap={{ scale: 0.9 }}
              onClick={() => { haptic(); play('tap'); setSel(k) }}
              className="flex w-14 shrink-0 flex-col items-center rounded-2xl border-2 border-b-4 py-2"
              style={{ background: active ? color : '#fff', borderColor: active ? color : '#E7E9F0', color: active ? '#fff' : '#2B2D42' }}
            >
              <span className="text-[10px] font-black uppercase opacity-70">{fromKey(k).toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '')}</span>
              <span className="text-lg font-black">{fromKey(k).getDate()}</span>
              <span className="h-4 text-xs leading-4">{ok ? '✅' : p?.kind === 'rest' ? '😴' : missed ? '❌' : p?.kind === 'tkd' ? '🥋' : k === today ? '📍' : ''}</span>
            </motion.button>
          )
        })}
      </div>

      {!plan ? (
        <Tile className="text-center">
          <p className="font-bold text-muted">No hay entreno programado para este día.</p>
        </Tile>
      ) : (
        <>
          <motion.section key={sel} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="tile relative overflow-hidden p-4" style={{ background: `linear-gradient(135deg, ${color}22, #fff 65%)` }}>
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <span className="rounded-full px-2.5 py-1 text-[11px] font-black text-white uppercase" style={{ background: color }}>{KIND_LABEL[plan.kind]}</span>
                <h2 className="mt-2 text-2xl leading-tight font-black">{plan.title}</h2>
                <p className="text-sm font-bold text-muted">{longDate(sel)}</p>
              </div>
              <Tiger mood={plan.kind === 'rest' ? 'sleep' : done ? 'celebrate' : 'kick'} size={78} belt={belt} items={gear} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {plan.mins > 0 && <span className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold">⏱ {plan.mins} min</span>}
              {plan.level > 0 && <span className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold">{'🔥'.repeat(plan.level)}</span>}
              {plan.focus.map((f) => <span key={f} className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold">{FOCUS[f]}</span>)}
            </div>
            {plan.required && plan.kind !== 'tkd' && (
              <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                <Button color={done ? 'green' : 'red'} onClick={() => onStart(sel)}>
                  <Play size={16} fill="currentColor" /> {done ? 'Repetir guiado' : setsDone ? 'Continuar guiado' : 'Empezar guiado'}
                </Button>
                <Button variant="ghost" onClick={markDone}>{done ? '✓ Hecho' : 'Marcar'}</Button>
              </div>
            )}
          </motion.section>

          {plan.blocks.map((bl, bi) => (
            <Tile key={`${sel}-${bi}`} className="p-3">
              <div className="mb-1 flex items-center justify-between px-1">
                <h3 className="font-black">{bl.name}</h3>
                {bl.circuit && <span className="rounded-full bg-[#FFF1E0] px-2.5 py-0.5 text-xs font-black text-fire">🔁 {bl.circuit} rondas · {bl.rest}s entre rondas</span>}
              </div>
              <div className="divide-y-2 divide-[#F0F1F6]">
                {bl.items.map((it) => {
                  if (it.session) {
                    const ok = !!w.checks?.[it.session]
                    const log = days[sel]?.tkdLog?.[it.session]
                    return (
                      <button key={it.id} onClick={() => setDiary(it.session)} className="flex w-full items-center gap-3 py-2.5 text-left">
                        <span className="grid size-16 place-items-center rounded-2xl text-3xl" style={{ background: ok ? '#E6F8EC' : '#E8F5FF' }}>{it.session === 'am' ? '☀️' : '🌙'}</span>
                        <div className="flex-1">
                          <p className="font-black">{it.name}</p>
                          <p className="text-xs font-bold text-muted">{log ? `📓 ${log.tags?.length || 0} temas · ${['😫', '😕', '😐', '🙂', '🔥'][log.mood ?? 2]}` : ok ? 'Hecho' : 'Toca al terminar y anota qué trabajaste'}</p>
                        </div>
                        <span className="text-xl">{ok ? '✅' : '⬜'}</span>
                      </button>
                    )
                  }
                  const n = w.sets?.[it.id] || 0
                  return (
                    <button key={it.id} onClick={() => { haptic(); play('tap'); setSheet(it) }} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <ExerciseImage info={it.info} size={76} />
                      <div className="min-w-0 flex-1">
                        <p className={`leading-tight font-black ${n >= it.sets ? 'text-muted line-through' : ''}`}>{it.name}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className="rounded-lg bg-[#FFE8E8] px-2 py-0.5 text-xs font-black text-hong">{it.dose}</span>
                          {it.rest > 0 && !bl.circuit && <span className="rounded-lg bg-paper px-2 py-0.5 text-xs font-extrabold">⏱ {it.rest}s</span>}
                          {it.info?.knee === 'iso' && <span className="rounded-lg bg-[#E8F5FF] px-2 py-0.5 text-xs font-extrabold text-chung">🩹</span>}
                          {it.info?.knee === 'care' && <span className="rounded-lg bg-[#FFF1E0] px-2 py-0.5 text-xs font-extrabold text-[#C26A00]">⚠️</span>}
                        </div>
                        {it.sets > 1 && (
                          <div className="mt-1.5 flex gap-1">
                            {Array.from({ length: it.sets }).map((_, i) => <span key={i} className="h-1.5 w-5 rounded-full" style={{ background: i < n ? '#3FC46A' : '#E7E9F0' }} />)}
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </Tile>
          ))}
          {plan.required && <KneeSlider dateKey={sel} />}
        </>
      )}

      <Collapsible title="Protocolo rodilla" emoji="🦵">
        <Rule e="🧱" t="Isométricos antes de entrenar" d="5 × 30–45 s en pared o máquina. Bajan el dolor por horas." />
        <Rule e="🚦" t="Regla del dolor" d="Hasta 3/10 sigue. Más de 3, o peor al día siguiente: baja la carga." />
        <Rule e="🐢" t="Fuerza lenta" d="3 s bajando y 3 s subiendo en prensa y sentadilla." />
        <Rule e="🚲" t="Cardio sin impacto" d="Bici, elíptica o caminadora inclinada. Nada de correr en pavimento por ahora." />
        <Rule e="🩺" t="Señal de alarma" d="Dolor punzante o hinchazón: para y ve a un fisioterapeuta." />
      </Collapsible>

      <Collapsible title={`Comida para llegar a −${settings.goalWeight} kg`} emoji="🥗">
        <Rule e="📉" t="0,5–0,7 kg por semana" d={`De ${settings.startWeight} a ${settings.goalWeight} kg: unas 10–14 semanas, sin perder fuerza.`} />
        <Rule e="🍗" t={`${settings.proteinGoal} g de proteína al día`} d="Huevo, pollo, atún, carne magra, yogur griego, lentejas." />
        <Rule e="🍽️" t="Plato ideal" d="½ verduras · ¼ proteína · ¼ carbohidrato (arroz, papa, avena, arepa)." />
        <Rule e="🚫" t="Fuera" d="Azúcar añadida, gaseosas, jugos de caja, fritos, panadería, alcohol." />
        <Rule e="💧" t="Nunca te deshidrates para dar el peso" d="El agua es parte del plan, también el día del pesaje." />
      </Collapsible>

      <ExerciseSheet item={sheet} dateKey={sel} onClose={() => setSheet(null)} />
      <ClassDiarySheet open={!!diary} session={diary} dateKey={sel} onClose={() => setDiary(null)} />
    </div>
  )
}
