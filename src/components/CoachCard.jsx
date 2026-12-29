import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase, hasCloud } from '../lib/supabase'
import { callAi } from '../lib/ai'
import { shortDate } from '@shared/dates.js'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { Button, celebrate } from './ui'

const AREA = { entreno: '🥋', rodilla: '🦵', comida: '🥗', agua: '💧', sueño: '🌙', estudio: '🧠', redes: '📱', juegos: '🎮', nofap: '🛡️', hábitos: '✨', taekwondo: '🥋', peso: '⚖️' }

/** La nota del coach (título, mensaje, fortalezas, 3 ajustes, foco y alerta). */
export function CoachNoteView({ note }) {
  const { belt, items } = useMascot()
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      <div className="flex items-start gap-2">
        <div className="-mt-1 shrink-0">
          <Tiger mood="fire" size={64} belt={belt} items={items} />
        </div>
        <div>
          <p className="text-xl leading-tight font-black">{note.titulo}</p>
          <p className="mt-1 text-sm font-bold">{note.mensaje}</p>
        </div>
      </div>
      {note.fortalezas?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {note.fortalezas.map((f, i) => (
            <span key={i} className="rounded-full bg-[#E6F8EC] px-2.5 py-1 text-xs font-extrabold text-[#237A41]">✓ {f}</span>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {(note.ajustes || []).slice(0, 3).map((a, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm">
            <span className="text-2xl">{AREA[a.area] || '🎯'}</span>
            <div>
              <p className="leading-tight font-black">{a.accion}</p>
              <p className="text-xs font-bold text-muted">{a.porque}</p>
            </div>
          </motion.div>
        ))}
      </div>
      {note.foco && <p className="rounded-2xl bg-[#FFF6DD] p-3 text-sm font-black text-[#8A5A00]">🎯 Foco: {note.foco}</p>}
      {note.alerta?.trim() && <p className="rounded-2xl bg-[#FFF1F1] p-3 text-sm font-black text-[#B42323]">⚠️ {note.alerta}</p>}
    </motion.div>
  )
}

/** Coach semanal con IA: Kihap analiza tu semana y te da 3 ajustes. */
export default function CoachCard() {
  const { belt, items } = useMascot()
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  useEffect(() => {
    if (!hasCloud) return
    supabase
      .from('ai_notes')
      .select('data, created_at')
      .eq('kind', 'coach')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => data?.data && setNote(data.data))
  }, [])
  const run = async () => {
    setBusy(true)
    setErr(null)
    try {
      const n = await callAi('coach')
      setNote(n)
      celebrate()
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="tile overflow-hidden p-4" style={{ background: 'linear-gradient(150deg,#F1EBFF,#FFFFFF 55%,#E9F6FF)' }}>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-black tracking-wider text-grape uppercase">🧠 Coach Kihap · IA</p>
        {note?.semana && <span className="text-xs font-bold text-muted">semana del {shortDate(note.semana)}</span>}
      </div>
      <AnimatePresence mode="wait">
        {busy ? (
          <motion.div key="busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3 py-2">
            <Tiger mood="kick" size={80} belt={belt} items={items} />
            <p className="font-extrabold">Kihap está revisando tus números de la semana…</p>
          </motion.div>
        ) : note ? (
          <CoachNoteView key="note" note={note} />
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 py-1">
            <Tiger mood="happy" size={64} belt={belt} items={items} />
            <p className="text-sm font-bold text-muted">Cada domingo en la noche analizo tu semana. También puedes pedírmelo cuando quieras.</p>
          </motion.div>
        )}
      </AnimatePresence>
      {err && <p className="mt-2 text-sm font-bold text-hong">{err}</p>}
      {!busy && (
        <Button color="purple" className="mt-3 w-full" onClick={run}>
          {note ? 'Analizar de nuevo' : 'Analizar mi semana'}
        </Button>
      )}
    </section>
  )
}
