// Lo que como: registro con calorías y proteína. La IA (Kihap) analiza una foto o un texto.
import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, PenLine, Plus, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { foodList, kcalOf, proteinOf, settingsFor } from '@shared/rules.js'
import { addDays } from '@shared/dates.js'
import { callAi, imageToBase64 } from '../lib/ai'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { Bar, Button, Check, Chip, ProgressRing, Sheet, celebrate, haptic, useToast } from './ui'
import { MiniBtn, TrackTile } from './trackers'

const COLOR = '#FF7A45'

/** Alimentos frecuentes (porción típica): calorías y gramos de proteína. */
export const FOOD_PRESETS = [
  { id: 'huevo', e: '🥚', n: 'Huevo', kcal: 72, p: 6 },
  { id: 'pollo', e: '🍗', n: 'Pollo 100 g', kcal: 165, p: 31 },
  { id: 'carne', e: '🥩', n: 'Carne magra 100 g', kcal: 200, p: 26 },
  { id: 'atun', e: '🐟', n: 'Atún (lata)', kcal: 120, p: 25 },
  { id: 'batido', e: '🥤', n: 'Batido (scoop)', kcal: 120, p: 24 },
  { id: 'arepa', e: '🫓', n: 'Arepa', kcal: 180, p: 4 },
  { id: 'arroz', e: '🍚', n: 'Arroz (taza)', kcal: 205, p: 4 },
  { id: 'lentejas', e: '🫘', n: 'Lentejas (taza)', kcal: 230, p: 18 },
  { id: 'banano', e: '🍌', n: 'Banano', kcal: 105, p: 1 },
  { id: 'yogur', e: '🫙', n: 'Yogur griego', kcal: 100, p: 10 },
  { id: 'leche', e: '🥛', n: 'Leche (vaso)', kcal: 120, p: 8 },
  { id: 'queso', e: '🧀', n: 'Queso (tajada)', kcal: 80, p: 6 },
  { id: 'avena', e: '🥣', n: 'Avena (½ taza)', kcal: 150, p: 5 },
  { id: 'pan', e: '🍞', n: 'Pan (tajada)', kcal: 80, p: 3 },
  { id: 'papa', e: '🥔', n: 'Papa mediana', kcal: 130, p: 3 },
  { id: 'fruta', e: '🍎', n: 'Fruta (porción)', kcal: 80, p: 1 },
  { id: 'aguacate', e: '🥑', n: 'Aguacate (½)', kcal: 120, p: 2 },
  { id: 'cafe', e: '☕', n: 'Café con leche', kcal: 70, p: 3 },
]

export const MEALS = [
  { id: 'des', label: 'Desayuno', e: '🌅' },
  { id: 'alm', label: 'Almuerzo', e: '☀️' },
  { id: 'snk', label: 'Snack', e: '🍎' },
  { id: 'cen', label: 'Cena', e: '🌙' },
]
const mealNow = () => {
  const d = new Date()
  const h = d.getHours() + d.getMinutes() / 60
  return h < 10.5 ? 'des' : h < 15 ? 'alm' : h < 18.5 ? 'snk' : 'cen'
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const hhmm = () => new Date().toTimeString().slice(0, 5)
const fmt = (n) => Math.round(n || 0).toLocaleString('es-CO')

/** Agrega comidas al día con sus avisos (proteína cumplida, te pasaste, calorías libres). */
function useAddFood(dateKey) {
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  return (entries, src) => {
    const day = days[dateKey] || {}
    const s = settingsFor(day, settings)
    const kc = kcalOf(day)
    const prot = proteinOf(day)
    const addK = entries.reduce((a, e) => a + (e.kcal || 0), 0)
    const addP = entries.reduce((a, e) => a + (e.p || 0), 0)
    updateDay(dateKey, (d) => {
      d.food = [...foodList(d), ...entries.map((e) => ({ ...e, id: uid(), src, t: hhmm() }))]
    })
    if (prot < s.proteinGoal && prot + addP >= s.proteinGoal) {
      play('coin')
      celebrate()
      toast('¡Proteína cumplida! +10 XP', '🍗')
    } else if (kc <= s.kcalGoal && kc + addK > s.kcalGoal) {
      play('wrong')
      haptic(40)
      toast(`Te pasaste ${fmt(kc + addK - s.kcalGoal)} kcal del máximo`, '⚠️')
    } else {
      play('coin')
      toast(`+${fmt(addK)} kcal · te quedan ${fmt(Math.max(0, s.kcalGoal - kc - addK))}`, '🍽️')
    }
  }
}

export function FoodTile({ dateKey }) {
  const { days, settings } = useStore()
  const [open, setOpen] = useState(false)
  const day = days[dateKey] || {}
  const s = settingsFor(day, settings)
  const kc = kcalOf(day)
  const prot = proteinOf(day)
  const over = kc > s.kcalGoal
  const done = prot >= s.proteinGoal && day.foodOk === true && foodList(day).length > 0 && !over
  return (
    <>
      <TrackTile
        emoji="🍽️"
        color={COLOR}
        title="Comida"
        value={`${fmt(kc)} / ${fmt(s.kcalGoal)}`}
        sub={`kcal · 🍗 ${prot}/${s.proteinGoal} g`}
        progress={kc / s.kcalGoal}
        over={over}
        done={done}
        onOpen={() => setOpen(true)}
        action={<MiniBtn color={COLOR} onClick={() => setOpen(true)}>+</MiniBtn>}
      />
      <FoodSheet open={open} onClose={() => setOpen(false)} dateKey={dateKey} />
    </>
  )
}

export function FoodSheet({ open, onClose, dateKey }) {
  const { days, settings, updateDay } = useStore()
  const toast = useToast()
  const addFood = useAddFood(dateKey)
  const [mode, setMode] = useState(null) // 'foto' | 'texto' | 'manual'
  const [more, setMore] = useState(false)
  const day = days[dateKey] || {}
  const s = settingsFor(day, settings)
  const list = foodList(day)
  const kc = kcalOf(day)
  const prot = proteinOf(day)
  const over = kc > s.kcalGoal
  const carbs = list.reduce((a, f) => a + (f.c || 0), 0)
  const fat = list.reduce((a, f) => a + (f.f || 0), 0)

  // Lo que más comes (últimos 30 días) para agregarlo con un toque
  const recent = useMemo(() => {
    const seen = new Map()
    for (let i = 0; i < 30; i++) {
      for (const f of foodList(days[addDays(dateKey, -i)])) {
        const k = String(f.n || '').trim().toLowerCase()
        if (!k) continue
        const cur = seen.get(k)
        seen.set(k, { f: cur?.f || f, count: (cur?.count || 0) + 1 })
      }
    }
    return [...seen.values()].sort((a, b) => b.count - a.count).slice(0, 8).map((x) => x.f)
  }, [days, dateKey])

  const remove = (id) => updateDay(dateKey, (d) => { d.food = foodList(d).filter((f) => f.id !== id) })
  const clearLegacy = () => updateDay(dateKey, (d) => { d.protein = 0; d.proteinLog = [] })
  const toggleOk = () => {
    if (!list.length && !day.foodOk) return toast('Primero registra lo que comiste', '🍽️')
    const next = !day.foodOk
    updateDay(dateKey, (d) => { d.foodOk = next })
    if (!next) return
    if (over) {
      play('wrong')
      toast(`Te pasaste ${fmt(kc - s.kcalGoal)} kcal: hoy no cuenta. Mañana vuelves a la línea 💪`, '⚠️')
    } else {
      play('check')
      celebrate()
      toast('¡Comida dentro de tu meta! +10 XP', '🍽️')
    }
  }
  const quick = (f) => addFood([{ n: f.n, kcal: f.kcal, p: f.p || 0, c: f.c, f: f.f, m: mealNow() }], 'rapido')
  const presets = more ? FOOD_PRESETS : FOOD_PRESETS.slice(0, 9)

  return (
    <Sheet open={open} onClose={() => { setMode(null); onClose() }} title="🍽️ Lo que comí">
      <div className="mb-4 flex items-center gap-4">
        <ProgressRing value={kc / s.kcalGoal} size={104} stroke={12} color={over ? '#FF4D4F' : COLOR} color2={over ? '#FF4D4F' : '#FFC93C'}>
          <div className="text-center">
            <p className="text-2xl leading-none font-black">{fmt(kc)}</p>
            <p className="text-[11px] font-bold text-muted">de {fmt(s.kcalGoal)} kcal</p>
          </div>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <p className={`text-lg leading-tight font-black ${over ? 'text-hong' : ''}`}>
            {over ? `Te pasaste ${fmt(kc - s.kcalGoal)} kcal` : `Te quedan ${fmt(s.kcalGoal - kc)} kcal`}
          </p>
          <p className="mt-1 text-xs font-extrabold text-muted">🍗 Proteína {prot} / {s.proteinGoal} g</p>
          <Bar value={prot / s.proteinGoal} color="#FF9F1C" className="mt-1 h-2.5" />
          {(carbs > 0 || fat > 0) && <p className="mt-1 text-[11px] font-bold text-muted">Carbohidratos {fmt(carbs)} g · Grasa {fmt(fat)} g</p>}
        </div>
      </div>

      {/* Agregar con IA */}
      <AnimatePresence mode="wait">
        {mode === 'foto' || mode === 'texto' ? (
          <AiFood key={mode} mode={mode} dateKey={dateKey} onDone={() => setMode(null)} />
        ) : mode === 'manual' ? (
          <ManualFood key="manual" dateKey={dateKey} onDone={() => setMode(null)} />
        ) : (
          <motion.div key="btns" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-2 gap-2">
            <Button color="orange" onClick={() => setMode('foto')}><Camera size={18} /> Foto</Button>
            <Button color="purple" onClick={() => setMode('texto')}><PenLine size={18} /> Escribir</Button>
            <p className="col-span-2 -mt-0.5 text-center text-[11px] font-bold text-muted">Kihap calcula calorías y proteína con IA</p>
          </motion.div>
        )}
      </AnimatePresence>

      {recent.length > 0 && (
        <>
          <p className="mt-4 mb-1.5 text-[12px] font-black tracking-wider text-muted uppercase">🔁 Lo de siempre</p>
          <div className="flex flex-wrap gap-1.5">
            {recent.map((f, i) => (
              <Chip key={i} color={COLOR} onClick={() => quick(f)}>
                {f.n} · {fmt(f.kcal)}
              </Chip>
            ))}
          </div>
        </>
      )}

      <p className="mt-4 mb-1.5 text-[12px] font-black tracking-wider text-muted uppercase">⚡ Rápido</p>
      <div className="grid grid-cols-3 gap-2">
        {presets.map((f) => (
          <motion.button key={f.id} whileTap={{ scale: 0.9 }} onClick={() => quick(f)} className="tile flex flex-col items-center px-1 py-2">
            <span className="text-3xl">{f.e}</span>
            <span className="mt-0.5 text-[11px] leading-tight font-extrabold">{f.n}</span>
            <span className="text-[11px] font-black" style={{ color: COLOR }}>{f.kcal} kcal · {f.p} g</span>
          </motion.button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="ghost" small onClick={() => setMore(!more)}>{more ? 'Ver menos' : 'Más alimentos'}</Button>
        <Button variant="ghost" small onClick={() => setMode('manual')}><Plus size={14} /> A mano</Button>
      </div>

      <Diary list={list} legacy={day.protein || 0} onRemove={remove} onClearLegacy={clearLegacy} />

      <button onClick={() => { haptic(); toggleOk() }} className="tile mt-4 mb-3 flex w-full items-center gap-3 p-3 text-left">
        <Check done={day.foodOk === true} color={over ? '#FF4D4F' : COLOR} />
        <div className="flex-1">
          <p className="font-black">Registré todo lo que comí</p>
          <p className="text-xs font-bold text-muted">
            {day.foodOk ? (over ? `Te pasaste ${fmt(kc - s.kcalGoal)} kcal: hoy no cuenta` : '✓ Dentro de tu meta') : `Cuenta para tu racha si no pasas de ${fmt(s.kcalGoal)} kcal`}
          </p>
        </div>
      </button>
      <p className="mb-4 text-center text-[11px] font-bold text-muted">Cambia tu máximo en Perfil → Metas diarias (tiene calculadora).</p>
    </Sheet>
  )
}

function Diary({ list, legacy, onRemove, onClearLegacy }) {
  if (!list.length && !legacy) return <p className="mt-4 text-center text-sm font-bold text-muted">Aún no registras comidas hoy.</p>
  return (
    <div className="mt-4 space-y-3">
      {MEALS.map((m) => {
        const items = list.filter((f) => (f.m || 'snk') === m.id)
        if (!items.length) return null
        const total = items.reduce((a, f) => a + (f.kcal || 0), 0)
        return (
          <div key={m.id}>
            <p className="mb-1 flex justify-between text-[12px] font-black tracking-wider text-muted uppercase">
              <span>{m.e} {m.label}</span>
              <span>{fmt(total)} kcal</span>
            </p>
            <div className="space-y-1">
              {items.map((f) => (
                <motion.div key={f.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 rounded-2xl bg-paper px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{f.n}{f.por ? <span className="font-bold text-muted"> · {f.por}</span> : null}</p>
                    <p className="text-[11px] font-bold text-muted">{f.src === 'foto' ? '📸 ' : f.src === 'texto' ? '✍️ ' : ''}{f.t || ''} · P {Math.round(f.p || 0)} g{f.c != null ? ` · C ${Math.round(f.c)} g` : ''}{f.f != null ? ` · G ${Math.round(f.f)} g` : ''}</p>
                  </div>
                  <span className="shrink-0 text-sm font-black">{fmt(f.kcal)}</span>
                  <button onClick={() => { haptic(); onRemove(f.id) }} className="grid size-7 shrink-0 place-items-center rounded-full text-muted" aria-label="Quitar">
                    <X size={15} strokeWidth={3} />
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        )
      })}
      {legacy > 0 && (
        <div className="flex items-center gap-2 rounded-2xl bg-paper px-3 py-2">
          <p className="flex-1 text-sm font-extrabold">🍗 Proteína rápida <span className="font-bold text-muted">· sin calorías</span></p>
          <span className="text-sm font-black">{legacy} g</span>
          <button onClick={() => { haptic(); onClearLegacy() }} className="grid size-7 place-items-center rounded-full text-muted" aria-label="Quitar">
            <X size={15} strokeWidth={3} />
          </button>
        </div>
      )}
    </div>
  )
}

const MULTS = [
  { id: 0.5, label: '½' },
  { id: 1, label: '×1' },
  { id: 1.5, label: '×1½' },
  { id: 2, label: '×2' },
]

/** Foto o texto → Kihap estima cada alimento; eliges qué sumar. */
function AiFood({ mode, dateKey, onDone }) {
  const { belt, items: gear } = useMascot()
  const addFood = useAddFood(dateKey)
  const input = useRef(null)
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(null)

  const analyze = async (payload) => {
    setErr(null)
    setRes(null)
    setBusy(true)
    try {
      const data = await callAi('food', payload)
      setRes(data)
      play('check')
    } catch (e) {
      setErr(e.message)
      play('wrong')
    } finally {
      setBusy(false)
    }
  }
  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const b64 = await imageToBase64(file)
      setPreview(`data:image/jpeg;base64,${b64}`)
      analyze({ image: b64, note: note.trim() })
    } catch {
      setErr('No pude leer la foto. Intenta con otra.')
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-3xl border-2 border-dashed border-[#FFC7A8] bg-[#FFF6F0] p-3">
      {!busy && !res && mode === 'foto' && (
        <>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota opcional (ej.: media porción de arroz)" className="mb-2 w-full rounded-2xl border-2 border-line bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-fire" />
          <Button color="orange" className="w-full" onClick={() => { haptic(); input.current?.click() }}>
            <Camera size={18} /> Tomar o elegir foto
          </Button>
        </>
      )}
      {!busy && !res && mode === 'texto' && (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={600}
            placeholder="¿Qué comiste? Ej.: 2 arepas con queso, 2 huevos pericos y un café con leche"
            className="w-full resize-none rounded-2xl border-2 border-line bg-white px-3 py-2.5 text-sm font-bold outline-none focus:border-[#9B6BFF]"
          />
          <Button color="purple" className="mt-2 w-full" disabled={text.trim().length < 3} onClick={() => analyze({ text: text.trim() })}>
            ✨ Calcular con IA
          </Button>
        </>
      )}
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      {busy && (
        <div className="flex items-center gap-3">
          {preview && <img src={preview} alt="" className="size-16 rounded-2xl object-cover" />}
          <Tiger mood="kick" size={60} belt={belt} items={gear} />
          <p className="font-extrabold">Kihap está calculando las calorías…</p>
        </div>
      )}
      {res && (
        <FoodAiResult
          res={res}
          preview={preview}
          onAdd={(entries) => {
            addFood(entries, mode)
            onDone()
          }}
          onDiscard={onDone}
        />
      )}
      {!res && !busy && (
        <button onClick={onDone} className="mt-2 w-full text-center text-xs font-black text-muted uppercase">Cancelar</button>
      )}
      {err && <p className="mt-2 text-sm font-bold text-hong">{err}</p>}
    </motion.div>
  )
}

/** Resultado de la IA: eliges qué alimentos sumar, la porción y la comida del día. */
export function FoodAiResult({ res, preview, onAdd, onDiscard }) {
  const [skip, setSkip] = useState([])
  const [mult, setMult] = useState(1)
  const [meal, setMeal] = useState(mealNow)
  const foods = res?.alimentos || []
  const chosen = foods.filter((_, i) => !skip.includes(i))
  const totK = Math.round(chosen.reduce((a, f) => a + (f.calorias || 0), 0) * mult)
  const totP = Math.round(chosen.reduce((a, f) => a + (f.proteina_g || 0), 0) * mult)
  const label = MULTS.find((x) => x.id === mult)?.label
  const add = () =>
    onAdd(
      chosen.map((f) => ({
        n: f.nombre,
        por: mult === 1 ? f.porcion : `${label} ${f.porcion || ''}`.trim(),
        kcal: Math.round((f.calorias || 0) * mult),
        p: Math.round((f.proteina_g || 0) * mult),
        c: Math.round((f.carbohidratos_g || 0) * mult),
        f: Math.round((f.grasa_g || 0) * mult),
        m: meal,
      })),
    )
  return (
    <div>
      <div className="flex gap-3">
        {preview && <img src={preview} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="text-3xl leading-none font-black" style={{ color: COLOR }}>{fmt(totK)} kcal</p>
          <p className="text-xs font-bold text-muted">🍗 {totP} g de proteína · confianza {res.confianza}</p>
          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-black ${res.limpio ? 'bg-[#E6F8EC] text-jade' : 'bg-[#FFE8E8] text-hong'}`}>{res.limpio ? '✅ Comida limpia' : '⚠️ No tan limpia'}</span>
        </div>
      </div>
      {foods.length > 0 && (
        <div className="mt-2 space-y-1">
          {foods.map((f, i) => {
            const off = skip.includes(i)
            return (
              <button key={i} onClick={() => { haptic(); setSkip(off ? skip.filter((x) => x !== i) : [...skip, i]) }} className={`flex w-full items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 text-left text-sm font-bold ${off ? 'opacity-40' : ''}`}>
                <Check done={!off} color={COLOR} size={20} />
                <span className="min-w-0 flex-1 truncate">{f.nombre} <span className="text-muted">· {f.porcion}</span></span>
                <span className="shrink-0 font-black">{fmt((f.calorias || 0) * mult)}</span>
              </button>
            )
          })}
        </div>
      )}
      <p className="mt-2 text-sm font-bold">💡 {res.consejo}</p>
      {foods.length > 0 && (
        <>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[11px] font-black text-muted uppercase">Porción</span>
            {MULTS.map((m) => (
              <Chip key={m.id} color={COLOR} active={mult === m.id} onClick={() => setMult(m.id)}>{m.label}</Chip>
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {MEALS.map((m) => (
              <Chip key={m.id} color="#9B6BFF" active={meal === m.id} onClick={() => setMeal(m.id)}>{m.e} {m.label}</Chip>
            ))}
          </div>
        </>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button color="orange" small disabled={!chosen.length} onClick={add}>Sumar {fmt(totK)} kcal</Button>
        <Button variant="ghost" small onClick={onDiscard}>Descartar</Button>
      </div>
    </div>
  )
}

/** Sin IA: nombre, calorías y proteína. */
function ManualFood({ dateKey, onDone }) {
  const addFood = useAddFood(dateKey)
  const [n, setN] = useState('')
  const [kcal, setKcal] = useState('')
  const [p, setP] = useState('')
  const [meal, setMeal] = useState(mealNow)
  const k = Number(kcal) || 0
  const field = 'w-full rounded-2xl border-2 border-line bg-white px-3 py-2.5 font-bold outline-none focus:border-fire'
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-3xl bg-paper p-3">
      <input value={n} onChange={(e) => setN(e.target.value)} placeholder="¿Qué comiste?" className={field} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value.replace(/\D/g, ''))} placeholder="Calorías" className={field} />
        <input inputMode="numeric" value={p} onChange={(e) => setP(e.target.value.replace(/\D/g, ''))} placeholder="Proteína (g)" className={field} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {MEALS.map((m) => (
          <Chip key={m.id} color="#9B6BFF" active={meal === m.id} onClick={() => setMeal(m.id)}>{m.e} {m.label}</Chip>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button color="orange" small disabled={!n.trim() || !k} onClick={() => { addFood([{ n: n.trim(), kcal: k, p: Number(p) || 0, m: meal }], 'manual'); onDone() }}>Agregar</Button>
        <Button variant="ghost" small onClick={onDone}>Cancelar</Button>
      </div>
    </motion.div>
  )
}
