import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, Trash2, X } from 'lucide-react'
import { callAi } from '../lib/ai'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { haptic } from '../components/ui'

const KEY = 'indomable:chat'
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
  } catch {
    return []
  }
}
const SUGGESTIONS = ['¿Cómo voy hoy?', '¿Qué como antes de entrenar?', 'Explícame el Taegeuk 4', 'Me duele un poco la rodilla', '¿Cómo llego a −63 kg?', 'Motívame en una frase']

/** Texto con **negritas** y viñetas simples. */
export function Rich({ text }) {
  return text.split('\n').map((ln, i) => {
    if (!ln.trim()) return <div key={i} className="h-1.5" />
    const bullet = /^\s*([-•*]|\d+\.)\s+/.test(ln)
    const content = ln.replace(/^\s*([-•*]|\d+\.)\s+/, '')
    const parts = content.split(/(\*\*[^*]+\*\*)/g).map((p, j) => (p.startsWith('**') && p.endsWith('**') ? <b key={j}>{p.slice(2, -2)}</b> : p))
    return bullet ? (
      <p key={i} className="flex gap-1.5">
        <span className="text-fire">•</span>
        <span>{parts}</span>
      </p>
    ) : (
      <p key={i}>{parts}</p>
    )
  })
}

export default function Chat({ onClose }) {
  const { belt, items } = useMascot()
  const [msgs, setMsgs] = useState(load)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(msgs.slice(-40)))
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, busy])

  const send = async (t = text) => {
    const q = t.trim()
    if (!q || busy) return
    haptic()
    play('whoosh')
    const history = msgs.filter((m) => m.role !== 'error').map(({ role, content }) => ({ role, content }))
    setMsgs((m) => [...m, { role: 'user', content: q }])
    setText('')
    setBusy(true)
    try {
      const { reply } = await callAi('chat', { text: q, history })
      setMsgs((m) => [...m, { role: 'assistant', content: reply }])
      play('check')
    } catch (e) {
      setMsgs((m) => [...m, { role: 'error', content: e.message, code: e.code }])
      play('wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.div className="fixed inset-0 z-[60] flex flex-col bg-paper" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
      <div className="pt-safe flex items-center gap-3 border-b-2 border-line bg-white px-4 pb-3">
        <div className="-my-2">
          <Tiger mood={busy ? 'kick' : 'happy'} size={48} belt={belt} items={items} />
        </div>
        <div className="flex-1">
          <p className="text-lg leading-tight font-black">Kihap</p>
          <p className="text-xs font-bold text-muted">{busy ? 'Escribiendo…' : 'Tu coach de taekwondo · IA'}</p>
        </div>
        {msgs.length > 0 && (
          <button onClick={() => setMsgs([])} className="grid size-10 place-items-center rounded-full bg-paper text-muted" aria-label="Borrar chat">
            <Trash2 size={18} />
          </button>
        )}
        <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-paper" aria-label="Cerrar">
          <X size={20} strokeWidth={3} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {msgs.length === 0 && (
          <div className="flex flex-col items-center pt-6 text-center">
            <Tiger mood="happy" size={130} belt={belt} items={items} />
            <p className="mt-2 text-xl font-black">¡Pregúntame lo que quieras!</p>
            <p className="font-bold text-muted">Conozco tu día, tus rachas, tu peso y tu plan.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <motion.button key={s} whileTap={{ scale: 0.92 }} onClick={() => send(s)} className="rounded-full border-2 border-b-4 border-line bg-white px-3 py-2 text-sm font-extrabold">
                  {s}
                </motion.button>
              ))}
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {msgs.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] space-y-1 rounded-3xl px-4 py-3 text-[15px] leading-snug font-semibold ${
                  m.role === 'user' ? 'rounded-br-md bg-chung text-white' : m.role === 'error' ? 'rounded-bl-md border-2 border-[#FFD0D0] bg-[#FFF1F1] text-[#B42323]' : 'rounded-bl-md border-2 border-line bg-white'
                }`}
              >
                {m.role === 'user' ? m.content : <Rich text={m.content} />}
                {m.code === 'no_key' && <p className="text-xs font-bold">Mira la guía, parte E: “Conectar la IA”.</p>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {busy && (
          <div className="flex items-end gap-2">
            <div className="flex gap-1 rounded-3xl rounded-bl-md border-2 border-line bg-white px-4 py-4">
              {[0, 1, 2].map((d) => (
                <motion.span key={d} className="size-2 rounded-full bg-muted" animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.15 }} />
              ))}
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="pb-safe border-t-2 border-line bg-white px-3 pt-2">
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            rows={1}
            placeholder="Escríbele a Kihap…"
            className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border-2 border-line bg-paper px-4 py-3 font-semibold outline-none focus:border-chung"
          />
          <motion.button
            whileTap={{ scale: 0.88 }}
            disabled={!text.trim() || busy}
            onClick={() => send()}
            className="btn3d grid size-12 shrink-0 place-items-center rounded-2xl bg-chung text-white disabled:opacity-40"
            style={{ '--shade': '#1482D1' }}
            aria-label="Enviar"
          >
            <ArrowUp size={22} strokeWidth={3} />
          </motion.button>
        </div>
        <p className="py-1 text-center text-[10px] font-bold text-muted">Kihap usa IA y puede equivocarse. No reemplaza a tu médico ni a tu entrenador.</p>
      </div>
    </motion.div>
  )
}
