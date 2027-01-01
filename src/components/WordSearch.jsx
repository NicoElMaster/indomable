// Sopa de letras del día: la misma durante todo el día (se genera con la fecha como semilla).
import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useStore } from '../lib/store'
import { play } from '../lib/sound'
import { Button, Check, Sheet, celebrate, haptic, useToast } from './ui'
import { MiniBtn, TrackTile } from './trackers'

const COLOR = '#6366F1'
const SIZE = 10
const COUNT = 8

export const WS_THEMES = [
  { id: 'tkd', e: '🥋', n: 'Taekwondo', words: ['PATADA', 'DOJANG', 'POOMSAE', 'KIHAP', 'DOBOK', 'SABUM', 'TAEGEUK', 'KYORUGI', 'CINTURON', 'DOLLYO', 'APCHAGI', 'MAKKI', 'JIRUGI', 'KUKKIWON', 'CHARYOT', 'JUNBI', 'SIJAK', 'GUMAN', 'KYUNGRYE', 'DOJO'] },
  { id: 'en', e: '🇺🇸', n: 'Inglés', words: ['ACHIEVE', 'FOCUS', 'HABIT', 'GROWTH', 'COURAGE', 'STRENGTH', 'DISCIPLINE', 'PATIENCE', 'LEARN', 'TRAIN', 'DREAM', 'WISDOM', 'HONEST', 'BRAVE', 'STEADY', 'GRATEFUL', 'HUMBLE', 'KINDNESS'] },
  { id: 'biblia', e: '📖', n: 'Biblia', words: ['GENESIS', 'EXODO', 'MOISES', 'ABRAHAM', 'DAVID', 'SALOMON', 'JESUS', 'PEDRO', 'PABLO', 'SALMOS', 'PROVERBIOS', 'GRACIA', 'AMOR', 'ESPERANZA', 'NOE', 'JOSE', 'RUT', 'ESTER', 'DANIEL', 'JUAN'] },
  { id: 'ia', e: '🧠', n: 'Inteligencia artificial', words: ['MODELO', 'DATOS', 'PROMPT', 'TOKEN', 'AGENTE', 'NEURONA', 'TENSOR', 'CONTEXTO', 'ENTRENAR', 'PYTHON', 'CLAUDE', 'VECTOR', 'ALGORITMO', 'CODIGO', 'API', 'CHAT', 'RED', 'PESOS'] },
  { id: 'virtudes', e: '🐯', n: 'Virtudes', words: ['CORTESIA', 'INTEGRIDAD', 'RESPETO', 'HONOR', 'DISCIPLINA', 'HUMILDAD', 'VALOR', 'LEALTAD', 'BONDAD', 'PACIENCIA', 'CONSTANCIA', 'GRATITUD', 'ENFOQUE', 'FUERZA', 'FE', 'PAZ'] },
  { id: 'comida', e: '🥗', n: 'Comida sana', words: ['POLLO', 'HUEVO', 'AVENA', 'LENTEJAS', 'BANANO', 'ATUN', 'BROCOLI', 'ESPINACA', 'AGUACATE', 'YOGUR', 'FRIJOL', 'ARROZ', 'PAPAYA', 'MANGO', 'AGUA', 'QUINUA', 'PESCADO'] },
]

// Direcciones: → ↓ ↘ ↗ (más probables) y sus inversas
const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]
const HUES = ['#6366F1', '#F59E0B', '#10B981', '#EF4444', '#0EA5E9', '#EC4899', '#8B5CF6', '#14B8A6']

function seeded(str) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Sopa del día: tema, cuadrícula y palabras escondidas (con su posición). */
export function puzzleOf(key) {
  const r = seeded(`sopa:${key}`)
  const int = (n) => Math.floor(r() * n)
  const [y, m, d] = key.split('-').map(Number)
  const theme = WS_THEMES[Math.floor(Date.UTC(y, m - 1, d) / 864e5) % WS_THEMES.length]
  const pool = theme.words.filter((w) => w.length <= SIZE)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = int(i + 1)
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''))
  const words = []
  for (const w of pool) {
    if (words.length >= COUNT) break
    for (let t = 0; t < 250; t++) {
      const [dr, dc] = DIRS[int(DIRS.length)]
      const r0 = int(SIZE)
      const c0 = int(SIZE)
      const r1 = r0 + dr * (w.length - 1)
      const c1 = c0 + dc * (w.length - 1)
      if (r1 < 0 || r1 >= SIZE || c1 < 0 || c1 >= SIZE) continue
      let ok = true
      for (let i = 0; i < w.length; i++) {
        const ch = grid[r0 + dr * i][c0 + dc * i]
        if (ch && ch !== w[i]) {
          ok = false
          break
        }
      }
      if (!ok) continue
      for (let i = 0; i < w.length; i++) grid[r0 + dr * i][c0 + dc * i] = w[i]
      words.push({ w, r0, c0, r1, c1 })
      break
    }
  }
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (let i = 0; i < SIZE; i++) for (let j = 0; j < SIZE; j++) if (!grid[i][j]) grid[i][j] = ABC[int(26)]
  words.sort((a, b) => a.w.localeCompare(b.w))
  return { theme, grid, words }
}

const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1]
/** Celdas en línea recta entre a y b (o null si no es recta). */
function lineCells(a, b) {
  if (!a || !b) return []
  const dr = b[0] - a[0]
  const dc = b[1] - a[1]
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null
  const n = Math.max(Math.abs(dr), Math.abs(dc))
  const sr = Math.sign(dr)
  const sc = Math.sign(dc)
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + sr * i, a[1] + sc * i])
}
const cellsOf = (w) => lineCells([w.r0, w.c0], [w.r1, w.c1])
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function WordSearchTile({ dateKey }) {
  const { days } = useStore()
  const [open, setOpen] = useState(false)
  const pz = useMemo(() => puzzleOf(dateKey), [dateKey])
  const day = days[dateKey] || {}
  const found = day.ws?.found || []
  const done = !!day.ws?.done || !!day.habits?.wordsearch
  return (
    <>
      <TrackTile
        emoji="🔤"
        color={COLOR}
        title="Sopa de letras"
        value={done ? '¡Resuelta!' : `${found.length} / ${pz.words.length}`}
        sub={`${pz.theme.e} ${pz.theme.n}`}
        progress={done ? 1 : found.length / pz.words.length}
        done={done}
        onOpen={() => setOpen(true)}
        action={<MiniBtn color={COLOR} onClick={() => setOpen(true)}>Jugar</MiniBtn>}
      />
      <WordSearchSheet open={open} onClose={() => setOpen(false)} dateKey={dateKey} />
    </>
  )
}

export function WordSearchSheet({ open, onClose, dateKey }) {
  const { days, updateDay } = useStore()
  const toast = useToast()
  const pz = useMemo(() => puzzleOf(dateKey), [dateKey])
  const day = days[dateKey] || {}
  const ws = day.ws || {}
  const found = ws.found || []
  const solved = !!ws.done
  const [anchor, setAnchor] = useState(null)
  const [hover, setHover] = useState(null)
  const [tapStart, setTapStart] = useState(null)
  const [shake, setShake] = useState(0)
  const [now, setNow] = useState(Date.now())
  const gridRef = useRef(null)

  useEffect(() => {
    if (!open || solved || !ws.start) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [open, solved, ws.start])

  // Color de cada celda según la palabra encontrada
  const paint = useMemo(() => {
    const m = {}
    pz.words.forEach((w, i) => {
      if (found.includes(w.w)) for (const [r, c] of cellsOf(w)) m[`${r}-${c}`] = HUES[i % HUES.length]
    })
    return m
  }, [pz, found])
  const selCells = useMemo(() => {
    const cells = anchor ? lineCells(anchor, hover || anchor) : tapStart ? [tapStart] : []
    return new Set((cells || []).map(([r, c]) => `${r}-${c}`))
  }, [anchor, hover, tapStart])

  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('[data-cell]')
    if (!el || !gridRef.current?.contains(el)) return null
    const [r, c] = el.dataset.cell.split('-').map(Number)
    return [r, c]
  }

  const check = (a, b) => {
    const cells = lineCells(a, b)
    if (!cells || cells.length < 2) return
    const hit = pz.words.find((w) => !found.includes(w.w) && ((same([w.r0, w.c0], a) && same([w.r1, w.c1], b)) || (same([w.r0, w.c0], b) && same([w.r1, w.c1], a))))
    if (!hit) {
      play('wrong')
      haptic(30)
      setShake((n) => n + 1)
      return
    }
    const next = [...found, hit.w]
    const all = next.length === pz.words.length
    updateDay(dateKey, (d) => {
      const cur = d.ws || {}
      const start = cur.start || Date.now()
      d.ws = { ...cur, start, found: next, ...(all ? { done: true, secs: Math.round((Date.now() - start) / 1000) } : {}) }
    })
    haptic(20)
    if (all) {
      celebrate('big')
      toast('¡Sopa de letras resuelta! +10 XP', '🔤')
    } else {
      play('check')
    }
  }

  const onDown = (e) => {
    const cell = cellAt(e.clientX, e.clientY)
    if (!cell || solved) return
    e.preventDefault()
    gridRef.current?.setPointerCapture?.(e.pointerId)
    if (!ws.start) updateDay(dateKey, (d) => { d.ws = { ...(d.ws || {}), start: Date.now(), found: d.ws?.found || [] } })
    setAnchor(cell)
    setHover(cell)
  }
  const onMove = (e) => {
    if (!anchor) return
    const cell = cellAt(e.clientX, e.clientY)
    if (cell && !same(cell, hover) && lineCells(anchor, cell)) setHover(cell)
  }
  const onUp = () => {
    if (!anchor) return
    if (same(anchor, hover)) {
      // Toque: primero marca el inicio, el segundo toque marca el final
      if (tapStart && !same(tapStart, anchor)) {
        check(tapStart, anchor)
        setTapStart(null)
      } else setTapStart(same(tapStart, anchor) ? null : anchor)
    } else {
      check(anchor, hover)
      setTapStart(null)
    }
    setAnchor(null)
    setHover(null)
  }

  const secs = solved ? ws.secs || 0 : ws.start ? Math.round((now - ws.start) / 1000) : 0
  const manual = !!day.habits?.wordsearch

  return (
    <Sheet open={open} onClose={onClose} title="🔤 Sopa de letras">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="rounded-full px-3 py-1 text-sm font-black" style={{ background: `${COLOR}1c`, color: COLOR }}>
          {pz.theme.e} {pz.theme.n}
        </p>
        <p className="text-sm font-black text-muted">
          {solved ? `✅ Resuelta en ${mmss(secs)}` : `⏱ ${mmss(secs)} · ${found.length}/${pz.words.length}`}
        </p>
      </div>

      <motion.div
        key={shake}
        animate={shake ? { x: [0, -6, 6, -4, 4, 0] } : {}}
        transition={{ duration: 0.3 }}
        ref={gridRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => { setAnchor(null); setHover(null) }}
        className="grid touch-none select-none gap-[3px] rounded-3xl bg-[#EEF0FA] p-2"
        style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
      >
        {pz.grid.map((row, r) =>
          row.map((ch, c) => {
            const k = `${r}-${c}`
            const sel = selCells.has(k)
            const col = paint[k]
            return (
              <div
                key={k}
                data-cell={k}
                className="grid aspect-square place-items-center rounded-lg text-[17px] font-black transition-colors"
                style={sel ? { background: COLOR, color: '#fff' } : col ? { background: `${col}33`, color: col } : { background: '#fff', color: '#2B2D42' }}
              >
                {ch}
              </div>
            )
          }),
        )}
      </motion.div>
      <p className="mt-2 text-center text-[11px] font-bold text-muted">Desliza sobre la palabra, o toca la primera y la última letra.</p>

      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {pz.words.map((w, i) => {
          const ok = found.includes(w.w)
          return (
            <span
              key={w.w}
              className={`rounded-full px-2.5 py-1 text-[13px] font-black ${ok ? 'line-through' : ''}`}
              style={ok ? { background: `${HUES[i % HUES.length]}22`, color: HUES[i % HUES.length] } : { background: '#F0F1F6', color: '#4B4F63' }}
            >
              {w.w}
            </span>
          )
        })}
      </div>

      {solved ? (
        <Button color="purple" className="mt-4 mb-3 w-full" onClick={onClose}>¡Listo! Mañana hay otra</Button>
      ) : (
        <button
          onClick={() => {
            haptic()
            updateDay(dateKey, (d) => { d.habits = { ...(d.habits || {}), wordsearch: !manual } })
            if (!manual) {
              play('check')
              toast('Sopa de letras ✓ +10 XP', '🔤')
            }
          }}
          className="tile mt-4 mb-3 flex w-full items-center gap-3 p-3 text-left"
        >
          <Check done={manual} color={COLOR} />
          <div>
            <p className="font-black">Hice una en papel u otra app</p>
            <p className="text-xs font-bold text-muted">También cuenta para el hábito de hoy</p>
          </div>
        </button>
      )}
    </Sheet>
  )
}
