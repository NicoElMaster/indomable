import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Moon } from 'lucide-react'
import { useStore } from '../lib/store'
import { getWorkout, isWorkoutDone, KIND_LABEL, PRESEASON_KEYS } from '@shared/plan.js'
import { addDays, fromKey, longDate } from '@shared/dates.js'
import { Button, Card, Check, celebrate, haptic, useToast } from '../components/ui'
import { KneeSlider } from '../components/cards'

const KIND_COLOR = { home: '#f59e0b', gym: '#ef4444', rest: '#818cf8', light: '#34d399', tkd: '#3b82f6' }

function Collapsible({ title, emoji, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="glass overflow-hidden rounded-3xl">
      <button
        onClick={() => {
          haptic()
          setOpen(!open)
        }}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="text-xl">{emoji}</span>
        <span className="flex-1 text-[15px] font-bold">{title}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown size={18} className="text-white/50" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="space-y-2 px-4 pb-4 text-sm leading-relaxed text-white/70">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

const Li = ({ children }) => (
  <p className="flex gap-2">
    <span className="text-orange-300">•</span>
    <span>{children}</span>
  </p>
)

export default function Training({ focusKey }) {
  const { settings, days, today, updateDay } = useStore()
  const toast = useToast()

  const strip = useMemo(() => {
    if (today < settings.tkdStart) return [...PRESEASON_KEYS, settings.tkdStart]
    const out = []
    for (let k = addDays(today, -6); k <= addDays(today, 3); k = addDays(k, 1)) out.push(k)
    return out
  }, [today, settings.tkdStart])

  const pick = () => focusKey || (strip.includes(today) ? today : strip[0])
  const [sel, setSel] = useState(pick)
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

  const toggle = (id) =>
    updateDay(sel, (d) => {
      const checks = { ...(d.workout?.checks || {}) }
      checks[id] = !checks[id]
      d.workout = { ...(d.workout || {}), checks }
    })
  const complete = () => {
    updateDay(sel, (d) => {
      d.workout = { ...(d.workout || {}), done: !done }
    })
    if (!done) {
      celebrate('big')
      toast('¡Sesión completada! +10 XP', '💪')
    }
  }

  const color = plan ? KIND_COLOR[plan.kind] : '#ffffff'
  const allItems = plan ? plan.blocks.flatMap((b) => b.items) : []
  const checked = allItems.filter((i) => w.checks?.[i.id]).length

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm text-white/50">{today < settings.tkdStart ? 'Pre-temporada · 1 al 11 de enero' : 'Temporada de taekwondo'}</p>
        <h1 className="text-2xl font-extrabold">Entreno</h1>
      </header>

      {/* Tira de días */}
      <div ref={stripRef} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {strip.map((k) => {
          const p = getWorkout(k, settings)
          const isDone = p?.required && isWorkoutDone(days[k]?.workout, p)
          const missed = p?.required && !isDone && k < today
          const active = k === sel
          return (
            <motion.button
              key={k}
              data-key={k}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                haptic()
                setSel(k)
              }}
              className={`relative flex w-14 shrink-0 flex-col items-center rounded-2xl py-2.5 ${active ? 'text-ink-950' : 'bg-white/5'}`}
            >
              {active && <motion.span layoutId="day-pill" className="absolute inset-0 rounded-2xl bg-white" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative text-[10px] font-bold uppercase opacity-60">{fromKey(k).toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '')}</span>
              <span className="relative text-lg font-extrabold">{fromKey(k).getDate()}</span>
              <span className="relative mt-0.5 h-3 text-[10px] leading-3">
                {isDone ? '✅' : p?.kind === 'rest' ? <Moon size={11} className="inline" /> : missed ? '🔴' : k === today ? '•' : ''}
              </span>
            </motion.button>
          )
        })}
      </div>

      {!plan ? (
        <Card>
          <p className="text-sm text-white/60">No hay entreno programado para este día.</p>
        </Card>
      ) : (
        <>
          <motion.section
            key={sel}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-[28px] border border-white/8 p-5"
            style={{ background: `linear-gradient(135deg, ${color}33, #0e0e16 60%)` }}
          >
            <span className="rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase" style={{ background: `${color}26`, color }}>
              {KIND_LABEL[plan.kind]}
            </span>
            <h2 className="mt-2 text-2xl leading-tight font-extrabold">{plan.title}</h2>
            <p className="mt-1 text-sm text-white/55">{longDate(sel)}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold whitespace-nowrap">
              <span className="rounded-full bg-white/8 px-2.5 py-1">⏱ {plan.duration}</span>
              {plan.rpe !== '—' && <span className="rounded-full bg-white/8 px-2.5 py-1">💥 Esfuerzo {plan.rpe}</span>}
              {plan.required && plan.kind !== 'tkd' && (
                <span className="rounded-full bg-white/8 px-2.5 py-1">
                  {checked}/{allItems.length} ejercicios
                </span>
              )}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-white/75">{plan.focus}</p>
          </motion.section>

          {plan.blocks.map((b, bi) => (
            <Card key={`${sel}-${bi}`} transition={{ delay: bi * 0.05 }}>
              <h3 className="mb-2 text-xs font-bold tracking-wider text-white/45 uppercase">{b.name}</h3>
              <div className="space-y-1">
                {b.items.map((it) => (
                  <button key={it.id} onClick={() => (haptic(), toggle(it.id))} className="flex w-full items-start gap-3 rounded-xl py-2 text-left active:bg-white/5">
                    <Check done={!!w.checks?.[it.id]} color={color} size={24} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold ${w.checks?.[it.id] ? 'text-white/45 line-through' : ''}`}>{it.name}</p>
                      <p className="text-xs font-semibold" style={{ color }}>
                        {it.dose}
                      </p>
                      {it.note && <p className="mt-0.5 text-xs text-white/45">{it.note}</p>}
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          ))}

          {plan.required && plan.kind !== 'tkd' && (
            <Button variant={done ? 'done' : 'primary'} className="w-full py-4 text-base" onClick={complete}>
              {done ? '✓ Sesión completada' : 'Marcar sesión completada'}
            </Button>
          )}
          {plan.required && (
            <Card>
              <KneeSlider dateKey={sel} />
            </Card>
          )}
        </>
      )}

      <Collapsible title="Protocolo rodilla (tendón rotuliano)" emoji="🦵" defaultOpen>
        <Li>
          <b className="text-white">Isométricos antes de entrenar:</b> 5 series de 30–45 s (sentadilla en pared o extensión de cuádriceps sostenida), 1–2 min de descanso. Suelen bajar el dolor por varias horas.
        </Li>
        <Li>
          <b className="text-white">Regla del dolor:</b> durante el ejercicio hasta 3/10 está bien. Si pasa de 3/10, o al día siguiente amaneces peor, baja peso, series o saltos.
        </Li>
        <Li>
          <b className="text-white">Fuerza lenta:</b> 3 s bajando y 3 s subiendo en prensa y sentadilla. Es lo que más fortalece el tendón.
        </Li>
        <Li>
          <b className="text-white">Cardio:</b> bici, elíptica o caminadora inclinada. Evita correr en pavimento estas dos semanas.
        </Li>
        <Li>
          <b className="text-white">Saltos:</b> solo cuerda suave y si la rodilla está en 2/10 o menos.
        </Li>
        <Li>Si el dolor es punzante, hay hinchazón o empeora varios días seguidos: para y consulta a un fisioterapeuta.</Li>
      </Collapsible>

      <Collapsible title={`Alimentación para llegar a −${settings.goalWeight} kg`} emoji="🥗">
        <Li>
          <b className="text-white">Ritmo sano:</b> 0,5–0,7 kg por semana. De {settings.startWeight} a {settings.goalWeight} kg son unas 10–14 semanas. Si tienes un pesaje de competencia, planéalo con tu entrenador.
        </Li>
        <Li>
          <b className="text-white">Proteína:</b> 1,8–2,2 g por kg al día (unos 130–150 g): huevo, pollo, atún, carne magra, yogur griego, lentejas y fríjoles.
        </Li>
        <Li>
          <b className="text-white">Plato:</b> ½ verduras, ¼ proteína, ¼ carbohidrato (arroz, papa, avena, arepa). Los carbohidratos, cerca de los entrenos.
        </Li>
        <Li>
          <b className="text-white">Fuera:</b> azúcar añadida, gaseosas, jugos de caja, fritos, panadería y alcohol.
        </Li>
        <Li>
          <b className="text-white">Déficit moderado:</b> con doble entreno no pases hambre extrema. Si te sientes sin energía, sube un poco los carbohidratos.
        </Li>
        <Li>Nunca bajes peso deshidratándote: el agua es parte del plan.</Li>
        <Li>Cena 2–3 h antes de dormir y pésate los lunes en ayunas.</Li>
      </Collapsible>

      <Collapsible title="Reglas de la pre-temporada" emoji="📋">
        <Li>Deja 2–3 repeticiones en reserva en cada serie. La meta es llegar fuerte al 12, no lesionado.</Li>
        <Li>Esfuerzo (RPE): 5 = cómodo, 7 = exigente pero controlado, 9 = casi al límite.</Li>
        <Li>Zona 2 = puedes hablar en frases cortas. Es el motor de los rounds.</Li>
        <Li>Duerme 7–8 h. Sin sueño no hay recuperación ni pérdida de grasa.</Li>
        <Li>Domingo de descanso, siempre.</Li>
      </Collapsible>
    </div>
  )
}
