import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X, Volume2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { CARDS } from '../data/korean'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'
import { speak } from '../components/sheets'
import { Bar, Button, celebrate, haptic } from '../components/ui'

const shuffle = (a) => {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[x[i], x[j]] = [x[j], x[i]]
  }
  return x
}

function makeQuestions(deck, learn, n = 10) {
  const pool = deck ? CARDS.filter((c) => c.deck === deck) : CARDS
  // primero las menos dominadas
  const sorted = shuffle(pool).sort((a, b) => (learn[a.id] || 0) - (learn[b.id] || 0))
  const picked = sorted.slice(0, Math.min(n, pool.length))
  return picked.map((card, i) => {
    const toKo = i % 2 === 1
    const same = CARDS.filter((c) => c.deck === card.deck && c.id !== card.id)
    const others = shuffle(same.length >= 3 ? same : CARDS.filter((c) => c.id !== card.id)).slice(0, 3)
    const options = shuffle([card, ...others])
    return { card, toKo, options }
  })
}

export default function Lesson({ deck, onClose }) {
  const { settings, updateSettings, updateDay, today } = useStore()
  const { belt, items } = useMascot()
  const qs = useMemo(() => makeQuestions(deck, settings.learn), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [pick, setPick] = useState(null)
  const [results, setResults] = useState([])
  const finished = i >= qs.length
  const q = qs[i]

  const answer = (opt) => {
    if (pick) return
    const ok = opt.id === q.card.id
    setPick(opt)
    play(ok ? 'check' : 'wrong')
    haptic(ok ? 15 : 50)
    if (!q.toKo) speak(q.card.ko, 'ko-KR')
    setResults((r) => [...r, { id: q.card.id, ok }])
  }
  const next = () => {
    setPick(null)
    if (i + 1 >= qs.length) {
      const correct = [...results].filter((r) => r.ok).length
      updateSettings((s) => {
        const learn = { ...s.learn }
        results.forEach((r) => {
          learn[r.id] = Math.max(0, Math.min(5, (learn[r.id] || 0) + (r.ok ? 1 : -1)))
        })
        s.learn = learn
      })
      updateDay(today, (d) => {
        d.lessons = (d.lessons || 0) + 1
      })
      if (correct >= qs.length * 0.7) celebrate('big')
      else play('level')
    }
    setI((x) => x + 1)
  }

  const correct = results.filter((r) => r.ok).length
  const ok = pick && pick.id === q?.card.id

  return (
    <motion.div className="fixed inset-0 z-[60] flex flex-col bg-white" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
      <div className="pt-safe flex items-center gap-3 px-4 pb-3">
        <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-paper">
          <X size={20} strokeWidth={3} />
        </button>
        <Bar value={i / qs.length} color="#3FC46A" className="h-4 flex-1" />
      </div>

      {finished ? (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <Tiger mood={correct >= qs.length * 0.7 ? 'celebrate' : 'happy'} size={170} belt={belt} items={items} />
          <h2 className="mt-2 text-3xl font-black">{correct >= qs.length * 0.7 ? '¡Excelente!' : '¡Buen intento!'}</h2>
          <p className="font-bold text-muted">{correct} de {qs.length} correctas</p>
          <div className="my-5 flex gap-3">
            <span className="rounded-2xl bg-[#FFF6DD] px-4 py-2 font-black text-[#C98500]">+15 XP</span>
            <span className="rounded-2xl bg-[#FFF6DD] px-4 py-2 font-black text-[#C98500]">+5 🪙</span>
          </div>
          <Button color="green" className="w-full" onClick={onClose}>Continuar</Button>
        </motion.div>
      ) : (
        <>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="flex-1 overflow-y-auto px-5">
              <p className="text-xl font-black">{q.toKo ? '¿Cómo se dice en coreano?' : '¿Qué significa?'}</p>
              <div className="my-4 flex items-center gap-3">
                <Tiger mood="happy" size={88} belt={belt} items={items} />
                <div className="relative flex-1 rounded-3xl border-2 border-line px-4 py-3">
                  {q.toKo ? (
                    <p className="text-2xl font-black">{q.card.es}</p>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="text-3xl font-black">{q.card.ko}</p>
                        <p className="text-lg font-extrabold text-chung">{q.card.r}</p>
                      </div>
                      <button onClick={() => speak(q.card.ko, 'ko-KR')} className="ml-auto grid size-10 place-items-center rounded-full bg-chung text-white">
                        <Volume2 size={20} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid gap-2.5">
                {q.options.map((o) => {
                  const isPick = pick?.id === o.id
                  const isRight = pick && o.id === q.card.id
                  return (
                    <motion.button
                      key={o.id}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => answer(o)}
                      className="rounded-2xl border-2 border-b-4 px-4 py-3.5 text-left text-lg font-extrabold"
                      style={{
                        background: isRight ? '#E6F8EC' : isPick ? '#FFE8E8' : '#fff',
                        borderColor: isRight ? '#3FC46A' : isPick ? '#FF4D4F' : '#E7E9F0',
                      }}
                    >
                      {q.toKo ? (
                        <span>
                          {o.r} <span className="text-base font-bold text-muted">{o.ko}</span>
                        </span>
                      ) : (
                        o.es
                      )}
                    </motion.button>
                  )
                })}
              </div>
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>
            {pick && (
              <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} className="pb-safe px-5 pt-4" style={{ background: ok ? '#D7FFB8' : '#FFDFE0' }}>
                <p className="text-xl font-black" style={{ color: ok ? '#2E9E53' : '#D93A3C' }}>{ok ? '¡Correcto! 🎉' : 'Respuesta correcta:'}</p>
                {!ok && <p className="font-extrabold" style={{ color: '#D93A3C' }}>{q.toKo ? `${q.card.r} (${q.card.ko})` : q.card.es}</p>}
                <Button color={ok ? 'green' : 'red'} className="mt-3 mb-2 w-full" onClick={next}>Continuar</Button>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.div>
  )
}
