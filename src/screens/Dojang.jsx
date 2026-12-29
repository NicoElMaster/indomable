import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Play, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { POOMSAE, KICKS, COMBAT, MASTERY, ytThumb, ytEmbed } from '../data/dojang'
import { CARDS, DECKS } from '../data/korean'
import { beltById, nextBeltOf } from '@shared/belts.js'
import { weightTrend } from '@shared/rules.js'
import { diffDays, longDate, shortDate } from '@shared/dates.js'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import Lesson from './Lesson'
import { CLASS_TAGS, MOODS } from '../components/sheets'
import { Bar, Button, ProgressRing, Segmented, Sheet, Stars, Tile, haptic, useToast } from '../components/ui'

function BeltBar({ b, w = 90 }) {
  return (
    <svg width={w} height={w * 0.36} viewBox="0 0 100 36">
      <rect x="0" y="8" width="100" height="18" rx="5" fill={b.color} />
      {b.stripe && <rect x="0" y="14.5" width="100" height="5" fill={b.stripe} />}
      {b.bars && Array.from({ length: b.bars }).map((_, i) => <rect key={i} x={84 - i * 6} y="9" width="3" height="16" fill="#E0B13A" />)}
      <rect x="0" y="8" width="100" height="18" rx="5" fill="url(#bshade)" />
      <defs>
        <linearGradient id="bshade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" />
          <stop offset="1" stopColor="#000" stopOpacity=".15" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function useReadiness() {
  const { settings } = useStore()
  return useMemo(() => {
    const m = settings.dojang || {}
    const avg = (list) => list.reduce((a, x) => a + (m[x.id] || 0), 0) / (list.length * 3)
    const poomsae = avg(POOMSAE.filter((p) => !p.optional))
    const kicks = avg(KICKS)
    const combat = avg(COMBAT)
    const theory = CARDS.filter((c) => (settings.learn?.[c.id] || 0) >= 3).length / CARDS.length
    return { total: poomsae * 0.5 + kicks * 0.25 + combat * 0.15 + theory * 0.1, poomsae, kicks, combat, theory }
  }, [settings.dojang, settings.learn])
}

function Hero() {
  const { settings, today } = useStore()
  const { items } = useMascot()
  const r = useReadiness()
  const cur = beltById(settings.belt)
  const next = nextBeltOf(settings.belt)
  const left = diffDays(today, settings.examDate)
  return (
    <section className="tile relative overflow-hidden p-4" style={{ background: 'linear-gradient(150deg,#FFE9E9,#FFFFFF 50%,#EDEDF5)' }}>
      <p className="text-xs font-black tracking-[0.2em] text-muted uppercase">Camino al cinturón negro</p>
      <div className="mt-2 flex items-center gap-3">
        <div className="flex flex-1 items-center gap-2">
          <div className="text-center">
            <BeltBar b={cur} w={70} />
            <p className="text-[10px] leading-tight font-black">{cur.name}</p>
          </div>
          <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="text-2xl">➜</motion.span>
          <div className="text-center">
            <BeltBar b={next} w={70} />
            <p className="text-[10px] leading-tight font-black">{next.name}</p>
          </div>
        </div>
        <Tiger mood="kick" size={80} belt={settings.belt} items={items} />
      </div>
      <div className="mt-3 flex items-center gap-4">
        <ProgressRing value={r.total} size={92} stroke={11} color="#FF4D4F" color2="#16161A">
          <div className="text-center">
            <p className="text-2xl leading-none font-black">{Math.round(r.total * 100)}%</p>
            <p className="text-[10px] font-black text-muted">listo</p>
          </div>
        </ProgressRing>
        <div className="flex-1">
          <p className="text-4xl leading-none font-black">{left > 0 ? left : 0}</p>
          <p className="font-extrabold text-muted">{left > 0 ? `días para el examen · ${Math.ceil(left / 7)} semanas` : '¡Es hoy o ya pasó! Actualiza la fecha'}</p>
          <p className="text-xs font-bold text-muted">{longDate(settings.examDate)} (cámbiala en Perfil)</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[
          ['🥋', r.poomsae, 'Poomsae'],
          ['🦶', r.kicks, 'Patadas'],
          ['⚔️', r.combat, 'Combate'],
          ['🇰🇷', r.theory, 'Teoría'],
        ].map(([e, v, l]) => (
          <div key={l}>
            <p className="text-lg">{e}</p>
            <Bar value={v} color="#FF4D4F" className="h-2" />
            <p className="mt-0.5 text-[10px] font-black text-muted">{l}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function VideoSheet({ p, onClose }) {
  const [edu, setEdu] = useState(false)
  return (
    <Sheet open={!!p} onClose={() => { setEdu(false); onClose() }} title={p?.name}>
      {p && (
        <>
          <div className="aspect-video w-full overflow-hidden rounded-3xl bg-black">
            <iframe key={edu ? p.edu : p.yt} src={ytEmbed(edu ? p.edu : p.yt)} title={p.name} className="h-full w-full" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          </div>
          <p className="mt-2 text-sm font-bold text-muted">Video oficial del Kukkiwon · {p.ko} · {p.meaning}</p>
          {p.edu && (
            <Button variant="ghost" className="mt-3 w-full" onClick={() => setEdu(!edu)}>{edu ? 'Ver demostración' : 'Ver explicación paso a paso'}</Button>
          )}
          <div className="h-4" />
        </>
      )}
    </Sheet>
  )
}

function PoomsaeTab() {
  const { settings, updateSettings, days, today, updateDay } = useStore()
  const toast = useToast()
  const [video, setVideo] = useState(null)
  const m = settings.dojang || {}
  const setM = (id, v) =>
    updateSettings((s) => {
      s.dojang = { ...(s.dojang || {}), [id]: v }
    })
  return (
    <div className="space-y-3">
      {POOMSAE.map((p, i) => {
        const reps = days[today]?.poomsae?.[p.id] || 0
        return (
          <Tile key={p.id} className="flex gap-3 p-3" transition={{ delay: i * 0.03 }}>
            <button onClick={() => { haptic(); play('tap'); setVideo(p) }} className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl bg-black">
              <img src={ytThumb(p.yt)} alt="" loading="lazy" className="h-full w-full object-cover opacity-90" />
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid size-9 place-items-center rounded-full bg-white/90 text-hong"><Play size={16} fill="currentColor" /></span>
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <p className="leading-tight font-black">{p.name} {p.optional && <span className="text-[10px] font-black text-muted">(extra)</span>}</p>
              <p className="text-xs font-bold text-muted">{p.ko} · {p.meaning}</p>
              <div className="mt-1 flex items-center justify-between">
                <Stars value={m[p.id] || 0} onChange={(v) => setM(p.id, v)} />
                <button
                  onClick={() => {
                    haptic()
                    play('coin')
                    updateDay(today, (d) => { d.poomsae = { ...(d.poomsae || {}), [p.id]: (d.poomsae?.[p.id] || 0) + 1 } })
                    toast(`${p.name}: práctica ${reps + 1} de hoy`, '🥋')
                  }}
                  className="btn3d rounded-xl bg-[#1FA2FF] px-2.5 py-1 text-xs font-black text-white"
                  style={{ '--shade': '#1482D1' }}
                >
                  +1 {reps ? `(${reps})` : ''}
                </button>
              </div>
              <p className="text-[10px] font-black text-muted uppercase">{MASTERY[m[p.id] || 0]}</p>
            </div>
          </Tile>
        )
      })}
      <VideoSheet p={video} onClose={() => setVideo(null)} />
    </div>
  )
}

function TechTab() {
  const { settings, updateSettings } = useStore()
  const m = settings.dojang || {}
  const setM = (id, v) =>
    updateSettings((s) => {
      s.dojang = { ...(s.dojang || {}), [id]: v }
    })
  return (
    <div className="space-y-3">
      <p className="px-1 text-sm font-bold text-muted">Califícate con estrellas: 1 aprendiendo · 2 lo hago · 3 dominado.</p>
      <div className="grid grid-cols-2 gap-3">
        {KICKS.map((k) => (
          <Tile key={k.id} className="p-3 text-center">
            <p className="text-3xl">{k.emoji}</p>
            <p className="leading-tight font-black">{k.name}</p>
            <p className="text-xs font-bold text-muted">{k.es}</p>
            <div className="mt-1 flex justify-center"><Stars value={m[k.id] || 0} onChange={(v) => setM(k.id, v)} /></div>
          </Tile>
        ))}
      </div>
      <Tile className="p-3">
        <p className="mb-1 px-1 font-black">Combate y pruebas</p>
        {COMBAT.map((c) => (
          <div key={c.id} className="flex items-center gap-3 border-b-2 border-[#F0F1F6] py-2.5 last:border-0">
            <span className="text-2xl">{c.emoji}</span>
            <p className="flex-1 font-extrabold">{c.name}</p>
            <Stars value={m[c.id] || 0} onChange={(v) => setM(c.id, v)} size={18} />
          </div>
        ))}
      </Tile>
    </div>
  )
}

function TheoryTab() {
  const { settings } = useStore()
  const [lesson, setLesson] = useState(undefined)
  const learned = (deck) => {
    const cards = CARDS.filter((c) => !deck || c.deck === deck)
    return cards.filter((c) => (settings.learn?.[c.id] || 0) >= 3).length / cards.length
  }
  return (
    <div className="space-y-3">
      <Button color="green" className="w-full" onClick={() => setLesson(null)}>🇰🇷 Lección rápida (mezcla)</Button>
      <div className="grid grid-cols-2 gap-3">
        {DECKS.map((d) => {
          const v = learned(d.id)
          return (
            <Tile as="button" key={d.id} onClick={() => setLesson(d.id)} className="p-3 text-center">
              <div className="mx-auto w-fit">
                <ProgressRing value={v} size={64} stroke={7} color="#3FC46A">
                  <span className="text-2xl">{d.emoji}</span>
                </ProgressRing>
              </div>
              <p className="mt-1 leading-tight font-black">{d.name}</p>
              <p className="text-xs font-bold text-muted">{Math.round(v * 100)}% dominado</p>
            </Tile>
          )
        })}
      </div>
      <AnimatePresence>{lesson !== undefined && <Lesson deck={lesson} onClose={() => setLesson(undefined)} />}</AnimatePresence>
    </div>
  )
}

function EventsTab() {
  const { settings, updateSettings, stats, today } = useStore()
  const [edit, setEdit] = useState(null)
  const trend = weightTrend(stats.weights)
  const events = [...settings.events].sort((a, b) => a.date.localeCompare(b.date))
  const save = (ev) => {
    updateSettings((s) => {
      const list = s.events.filter((e) => e.id !== ev.id)
      s.events = [...list, ev]
    })
    setEdit(null)
  }
  const remove = (id) => {
    updateSettings((s) => {
      s.events = s.events.filter((e) => e.id !== id)
    })
    setEdit(null)
  }
  const field = 'w-full rounded-2xl border-2 border-line px-4 py-3 font-bold outline-none focus:border-chung'
  return (
    <div className="space-y-3">
      {events.length === 0 && (
        <Tile className="text-center">
          <p className="text-4xl">🏆</p>
          <p className="font-black">Agrega tu próximo torneo</p>
          <p className="text-sm font-bold text-muted">Te muestro la cuenta regresiva y si vas a dar el peso.</p>
        </Tile>
      )}
      {events.map((ev) => {
        const days = diffDays(today, ev.date)
        const wi = ev.weighIn || ev.date
        const daysW = diffDays(today, wi)
        const cur = stats.lastWeight ?? settings.startWeight
        const proj = trend ? +(trend.last + trend.slope * diffDays(trend.lastKey, wi)).toFixed(1) : null
        const need = Math.max(0, cur - ev.category)
        const perWeek = daysW > 0 ? need / (daysW / 7) : need
        const okProj = proj != null && proj <= ev.category
        const status = need === 0 ? ['✅', 'Ya estás en categoría', '#3FC46A'] : perWeek <= 0.8 ? ['🟢', `Baja ${perWeek.toFixed(2)} kg/semana`, '#3FC46A'] : perWeek <= 1.2 ? ['🟠', `Exigente: ${perWeek.toFixed(2)} kg/semana`, '#FF9F1C'] : ['🔴', `Muy rápido: ${perWeek.toFixed(2)} kg/sem. Habla con tu entrenador`, '#FF4D4F']
        return (
          <Tile as="button" key={ev.id} onClick={() => setEdit(ev)} className="w-full">
            <div className="flex items-center gap-3">
              <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#FFF1E0] text-center">
                <div>
                  <p className="text-2xl leading-none font-black text-fire">{Math.max(0, days)}</p>
                  <p className="text-[10px] font-black text-muted">días</p>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-black">{ev.name}</p>
                <p className="text-xs font-bold text-muted">{shortDate(ev.date)} · pesaje {shortDate(wi)} · −{ev.category} kg</p>
                <p className="mt-1 text-sm font-extrabold" style={{ color: status[2] }}>{status[0]} {status[1]}</p>
                {proj != null && <p className="text-xs font-bold text-muted">Con tu ritmo actual llegarías al pesaje en {proj} kg {okProj ? '👍' : ''}</p>}
              </div>
            </div>
          </Tile>
        )
      })}
      <Button color="orange" className="w-full" onClick={() => setEdit({ id: `e${Date.now().toString(36)}`, name: '', date: today, weighIn: today, category: settings.goalWeight, isNew: true })}>
        <Plus size={18} /> Agregar torneo
      </Button>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.isNew ? '🏆 Nuevo torneo' : '🏆 Torneo'}>
        {edit && (
          <div className="space-y-3 pb-3">
            <input className={field} placeholder="Nombre (ej. Departamental)" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-black text-muted">Competencia<input type="date" className={`${field} mt-1`} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></label>
              <label className="text-xs font-black text-muted">Pesaje<input type="date" className={`${field} mt-1`} value={edit.weighIn} onChange={(e) => setEdit({ ...edit, weighIn: e.target.value })} /></label>
            </div>
            <label className="text-xs font-black text-muted">Categoría (kg)<input type="number" inputMode="decimal" className={`${field} mt-1`} value={edit.category} onChange={(e) => setEdit({ ...edit, category: Number(e.target.value) })} /></label>
            <Button color="orange" className="w-full" disabled={!edit.name.trim() || !edit.date} onClick={() => { const { isNew, ...ev } = edit; save(ev) }}>Guardar</Button>
            {!edit.isNew && <Button variant="ghost" className="w-full" onClick={() => remove(edit.id)}><Trash2 size={16} /> Eliminar</Button>}
          </div>
        )}
      </Sheet>
    </div>
  )
}

function DiaryTab() {
  const { days } = useStore()
  const logs = Object.keys(days)
    .sort()
    .reverse()
    .flatMap((k) => Object.entries(days[k]?.tkdLog || {}).map(([s, l]) => ({ k, s, ...l })))
    .slice(0, 30)
  const count = {}
  logs.forEach((l) => l.tags?.forEach((t) => (count[t] = (count[t] || 0) + 1)))
  return (
    <div className="space-y-3">
      {logs.length === 0 ? (
        <Tile className="text-center">
          <p className="text-4xl">📓</p>
          <p className="font-black">Aún no hay clases anotadas</p>
          <p className="text-sm font-bold text-muted">Desde el 12 de enero, toca ☀️ o 🌙 en Hoy al terminar cada clase.</p>
        </Tile>
      ) : (
        <>
          <Tile className="p-3">
            <p className="mb-2 px-1 font-black">Lo que más has trabajado</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {CLASS_TAGS.map((t) => (
                <div key={t.id} className="rounded-2xl bg-paper p-2">
                  <p className="text-xl">{t.emoji}</p>
                  <p className="text-lg font-black">{count[t.id] || 0}</p>
                  <p className="text-[10px] font-black text-muted">{t.label}</p>
                </div>
              ))}
            </div>
          </Tile>
          {logs.map((l, i) => (
            <Tile key={i} className="flex items-center gap-3 p-3">
              <span className="text-3xl">{MOODS[l.mood ?? 2]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-black">{shortDate(l.k)} · {l.s === 'am' ? '☀️ Mañana' : '🌙 Tarde'}</p>
                <p className="text-lg">{(l.tags || []).map((t) => CLASS_TAGS.find((x) => x.id === t)?.emoji).join(' ')}</p>
                {l.note && <p className="truncate text-sm font-bold text-muted">{l.note}</p>}
              </div>
            </Tile>
          ))}
        </>
      )}
    </div>
  )
}

const TABS = [
  { id: 'poomsae', label: '🥋 Poomsae' },
  { id: 'tech', label: '🦶 Técnica' },
  { id: 'theory', label: '🇰🇷 Teoría' },
  { id: 'events', label: '🏆 Torneos' },
  { id: 'diary', label: '📓 Diario' },
]

export default function Dojang() {
  const [tab, setTab] = useState('poomsae')
  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-bold text-muted">Tu camino en el taekwondo</p>
        <h1 className="text-2xl font-black">Dojang</h1>
      </header>
      <Hero />
      <Segmented options={TABS} value={tab} onChange={setTab} />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {tab === 'poomsae' && <PoomsaeTab />}
          {tab === 'tech' && <TechTab />}
          {tab === 'theory' && <TheoryTab />}
          {tab === 'events' && <EventsTab />}
          {tab === 'diary' && <DiaryTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
