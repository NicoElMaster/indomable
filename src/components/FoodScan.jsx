import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera } from 'lucide-react'
import { callAi, imageToBase64 } from '../lib/ai'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { Button, haptic } from './ui'

/** Resultado del análisis del plato. */
export function FoodResult({ res, preview, onAdd, onDiscard }) {
  const g = Math.round(res.proteina_g || 0)
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex gap-3">
        {preview && <img src={preview} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="text-3xl leading-none font-black text-[#FF7A45]">~{g} g</p>
          <p className="text-xs font-bold text-muted">proteína · {Math.round(res.calorias || 0)} kcal · confianza {res.confianza}</p>
          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-black ${res.limpio ? 'bg-[#E6F8EC] text-jade' : 'bg-[#FFE8E8] text-hong'}`}>{res.limpio ? '✅ Comida limpia' : '⚠️ No tan limpia'}</span>
        </div>
      </div>
      {res.alimentos?.length > 0 && (
        <div className="mt-2 space-y-0.5 text-sm font-bold">
          {res.alimentos.map((a, i) => (
            <p key={i} className="flex justify-between gap-2">
              <span className="truncate">{a.nombre} <span className="text-muted">· {a.porcion}</span></span>
              <span className="shrink-0">{Math.round(a.proteina_g || 0)} g</span>
            </p>
          ))}
        </div>
      )}
      <p className="mt-2 text-sm font-bold">💡 {res.consejo}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button color="orange" small disabled={!g} onClick={() => onAdd(g)}>Sumar {g} g</Button>
        <Button variant="ghost" small onClick={onDiscard}>Descartar</Button>
      </div>
    </motion.div>
  )
}

/** Foto del plato → Kihap estima la proteína con IA. */
export default function FoodScan({ onAdd }) {
  const { belt, items } = useMascot()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(null)

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setErr(null)
    setRes(null)
    setBusy(true)
    try {
      const b64 = await imageToBase64(file)
      setPreview(`data:image/jpeg;base64,${b64}`)
      const data = await callAi('food', { image: b64 })
      setRes(data)
      play('check')
    } catch (er) {
      setErr(er.message)
      play('wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-4 rounded-3xl border-2 border-dashed border-[#FFC7A8] bg-[#FFF6F0] p-3">
      {!busy && !res && (
        <Button color="orange" className="w-full" onClick={() => { haptic(); input.current?.click() }}>
          <Camera size={18} /> Foto del plato · IA
        </Button>
      )}
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      <AnimatePresence mode="wait">
        {busy && (
          <motion.div key="busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3">
            {preview && <img src={preview} alt="" className="size-16 rounded-2xl object-cover" />}
            <Tiger mood="kick" size={60} belt={belt} items={items} />
            <p className="font-extrabold">Kihap está mirando tu plato…</p>
          </motion.div>
        )}
        {res && <FoodResult key="res" res={res} preview={preview} onAdd={(g) => { onAdd(g); setRes(null); setPreview(null) }} onDiscard={() => { setRes(null); setPreview(null) }} />}
      </AnimatePresence>
      {err && <p className="mt-2 text-sm font-bold text-hong">{err}</p>}
    </div>
  )
}
