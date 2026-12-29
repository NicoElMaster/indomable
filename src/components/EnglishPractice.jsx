import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../lib/store'
import { callAi } from '../lib/ai'
import { play } from '../lib/sound'
import { Button, ProgressRing, celebrate, useToast } from './ui'

/** Corrección de la frase (puntaje, versión corregida, explicación). */
export function EnglishResult({ res, word }) {
  const color = res.puntaje >= 8 ? '#3FC46A' : res.puntaje >= 5 ? '#FF9F1C' : '#FF4D4F'
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 space-y-2">
      <div className="flex items-center gap-3">
        <ProgressRing value={(res.puntaje || 0) / 10} size={56} stroke={6} color={color}>
          <span className="text-lg font-black">{res.puntaje}</span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-xs font-bold text-muted">Tu frase</p>
          <p className="font-bold italic">“{res.sentence}”</p>
        </div>
      </div>
      <div className="rounded-2xl bg-[#E6F8EC] p-2.5">
        <p className="text-xs font-black text-jade uppercase">{res.correcta ? '¡Correcta!' : 'Corregida'}</p>
        <p className="font-extrabold">{res.corregida}</p>
      </div>
      <p className="text-sm font-bold">💡 {res.explicacion}</p>
      <p className="text-sm font-bold text-muted">Más natural: “{res.alternativa}”</p>
      {!res.usa_palabra && <p className="text-xs font-black text-[#C26A00]">Ojo: no usaste bien “{word.w}”.</p>}
    </motion.div>
  )
}

/** Escribe una frase con la palabra del día y Kihap la corrige (IA). */
export default function EnglishPractice({ dateKey, word }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const last = days[dateKey]?.english?.last
  const n = days[dateKey]?.english?.n || 0
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(last || null)
  const [err, setErr] = useState(null)

  const check = async () => {
    if (!text.trim() || busy) return
    setBusy(true)
    setErr(null)
    try {
      const data = await callAi('english', { sentence: text.trim(), word: word.w, meaning: word.es })
      const entry = { sentence: text.trim(), ...data }
      setRes(entry)
      setText('')
      updateDay(dateKey, (d) => {
        d.english = { n: (d.english?.n || 0) + 1, last: entry }
      })
      if (data.puntaje >= 8) celebrate()
      else play('check')
      if (n < 3) toast('Práctica de inglés · +10 XP +3 🪙', '✍️')
    } catch (e) {
      setErr(e.message)
      play('wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-4 rounded-3xl bg-white/80 p-3">
      <p className="mb-2 text-sm font-black">✍️ Escribe una frase en inglés con “{word.w}”</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder={`Ej: I want to ${word.w}…`}
        className="w-full resize-none rounded-2xl border-2 border-line bg-white px-3 py-2 font-semibold outline-none focus:border-rose"
      />
      <Button color="pink" className="mt-2 w-full" disabled={!text.trim() || busy} onClick={check}>
        {busy ? 'Kihap está corrigiendo…' : 'Corregir con Kihap'}
      </Button>
      {err && <p className="mt-2 text-sm font-bold text-hong">{err}</p>}
      <AnimatePresence>
        {res && !busy && <EnglishResult res={res} word={word} />}
      </AnimatePresence>
    </div>
  )
}
