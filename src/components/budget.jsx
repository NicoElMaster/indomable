// Gastos del mes con presupuesto. Cada mes tiene su propio presupuesto (se define al empezar el mes).
import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { X } from 'lucide-react'
import { useStore } from '../lib/store'
import { budgetOf, monthSpend, spendList } from '@shared/rules.js'
import { shortDate } from '@shared/dates.js'
import { play } from '../lib/sound'
import { Bar, Button, Sheet, haptic, useToast } from './ui'
import { MiniBtn, TrackTile } from './trackers'
import { cop } from './growth'

const COLOR = '#16A34A'

export const EXPENSE_CATS = [
  { id: 'comida', e: '🍔', n: 'Comida' },
  { id: 'transporte', e: '🚌', n: 'Transporte' },
  { id: 'casa', e: '🏠', n: 'Casa y servicios' },
  { id: 'deporte', e: '🥋', n: 'Deporte' },
  { id: 'salud', e: '💊', n: 'Salud' },
  { id: 'estudio', e: '📚', n: 'Estudio' },
  { id: 'celular', e: '📱', n: 'Celular y apps' },
  { id: 'salidas', e: '🎉', n: 'Salidas' },
  { id: 'ropa', e: '👕', n: 'Ropa' },
  { id: 'iglesia', e: '⛪', n: 'Iglesia' },
  { id: 'otros', e: '📦', n: 'Otros' },
]
const catOf = (id) => EXPENSE_CATS.find((c) => c.id === id) || EXPENSE_CATS[EXPENSE_CATS.length - 1]
const QUICK = [5000, 10000, 20000, 50000, 100000]
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const monthName = (m) => MONTHS[Number(m.slice(5, 7)) - 1]
const prevMonth = (m) => {
  const [y, mo] = m.split('-').map(Number)
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`
}
const daysInMonth = (m) => {
  const [y, mo] = m.split('-').map(Number)
  return new Date(y, mo, 0).getDate()
}
const num = (t) => Number(String(t).replace(/\D/g, '')) || 0
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

export function BudgetTile({ dateKey }) {
  const { days, settings } = useStore()
  const [open, setOpen] = useState(false)
  const month = dateKey.slice(0, 7)
  const budget = budgetOf(settings, month)
  const spent = monthSpend(days, month)
  return (
    <>
      <TrackTile
        emoji="💸"
        color={COLOR}
        title={`Gastos · ${monthName(month)}`}
        value={cop(spent)}
        sub={budget ? `de ${cop(budget)}` : '⚠️ Define tu presupuesto'}
        progress={budget ? spent / budget : 0}
        over={budget ? spent > budget : false}
        onOpen={() => setOpen(true)}
        action={<MiniBtn color={COLOR} onClick={() => setOpen(true)}>+</MiniBtn>}
      />
      <BudgetSheet open={open} onClose={() => setOpen(false)} dateKey={dateKey} />
    </>
  )
}

export function BudgetSheet({ open, onClose, dateKey }) {
  const { days, settings, today, updateDay, updateSettings } = useStore()
  const toast = useToast()
  const month = dateKey.slice(0, 7)
  const budget = budgetOf(settings, month)
  const spent = monthSpend(days, month)
  const [amt, setAmt] = useState('')
  const [cat, setCat] = useState(null)
  const [what, setWhat] = useState('')
  const [editing, setEditing] = useState(false)
  const suggested = budgetOf(settings, prevMonth(month)) || 1000000
  const [newBudget, setNewBudget] = useState('')
  const value = num(amt)

  // Días que quedan del mes (si es el mes en curso)
  const isCurrent = today.slice(0, 7) === month
  const left = budget ? budget - spent : 0
  const daysLeft = isCurrent ? daysInMonth(month) - Number(today.slice(8, 10)) + 1 : 0
  const pct = budget ? spent / budget : 0

  const entries = useMemo(
    () =>
      Object.keys(days)
        .filter((k) => k.startsWith(month))
        .sort()
        .reverse()
        .flatMap((k) => spendList(days[k]).map((e) => ({ ...e, k })).reverse()),
    [days, month],
  )
  const byCat = useMemo(() => {
    const m = {}
    for (const e of entries) m[e.cat || 'otros'] = (m[e.cat || 'otros'] || 0) + (e.amt || 0)
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [entries])
  const history = useMemo(() => {
    const out = []
    let m = prevMonth(month)
    for (let i = 0; i < 3; i++, m = prevMonth(m)) {
      const sp = monthSpend(days, m)
      const b = budgetOf(settings, m)
      if (sp || Object.keys(days).some((k) => k.startsWith(m))) out.push({ m, sp, b })
    }
    return out
  }, [days, settings, month])

  const saveBudget = (v) => {
    if (!v) return
    updateSettings((d) => {
      d.budgets = { ...(d.budgets || {}), [month]: v }
    })
    play('check')
    toast(`Presupuesto de ${monthName(month)}: ${cop(v)}`, '💸')
    setEditing(false)
    setNewBudget('')
  }
  const add = () => {
    if (!value || !cat) return
    const before = spent
    updateDay(dateKey, (d) => {
      d.spend = [...spendList(d), { id: uid(), amt: value, cat, what: what.trim(), t: new Date().toTimeString().slice(0, 5) }]
    })
    const after = before + value
    if (budget && before <= budget && after > budget) {
      play('wrong')
      haptic(40)
      toast(`Te pasaste del presupuesto por ${cop(after - budget)}`, '⚠️')
    } else if (budget && before < budget * 0.8 && after >= budget * 0.8) {
      play('wrong')
      toast(`Ojo: ya vas en el ${Math.round((after / budget) * 100)} % del presupuesto`, '⚠️')
    } else {
      play('coin')
      toast(budget ? `Gasto guardado · te quedan ${cop(budget - after)}` : 'Gasto guardado', catOf(cat).e)
    }
    setAmt('')
    setWhat('')
  }
  const remove = (e) =>
    updateDay(e.k, (d) => {
      d.spend = spendList(d).filter((x) => (x.id ? x.id !== e.id : !(x.amt === e.amt && x.cat === e.cat && x.what === e.what)))
    })

  const field = 'w-full rounded-2xl border-2 border-line px-4 py-3 font-bold outline-none focus:border-jade'
  return (
    <Sheet open={open} onClose={onClose} title={`💸 Gastos de ${monthName(month)}`}>
      {!budget || editing ? (
        <div className="mb-4 rounded-3xl border-2 border-dashed border-[#9ADBB2] bg-[#EFFAF3] p-3">
          <p className="font-black">{budget ? `Cambiar el presupuesto de ${monthName(month)}` : `📅 Nuevo mes: ¿cuánto vas a gastar en ${monthName(month)}?`}</p>
          <input
            inputMode="numeric"
            value={newBudget ? num(newBudget).toLocaleString('es-CO') : ''}
            onChange={(e) => setNewBudget(e.target.value)}
            placeholder={cop(budget || suggested)}
            className={`${field} mt-2 bg-white text-center text-2xl font-black`}
          />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button color="green" small onClick={() => saveBudget(num(newBudget) || budget || suggested)}>Guardar {cop(num(newBudget) || budget || suggested)}</Button>
            {budget ? <Button variant="ghost" small onClick={() => setEditing(false)}>Cancelar</Button> : <p className="self-center text-[11px] font-bold text-muted">Cada mes se define de nuevo.</p>}
          </div>
        </div>
      ) : null}

      <div className="rounded-3xl p-4" style={{ background: 'linear-gradient(140deg,#E7F8EE,#FFFFFF 70%)' }}>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-black tracking-wider text-jade uppercase">Gastado</p>
            <p className={`text-3xl leading-none font-black ${budget && spent > budget ? 'text-hong' : ''}`}>{cop(spent)}</p>
          </div>
          {budget && (
            <button onClick={() => { haptic(); setEditing(true) }} className="text-right text-xs font-black text-muted">
              de {cop(budget)}
              <br />
              <span className="text-jade">✏️ cambiar</span>
            </button>
          )}
        </div>
        {budget ? (
          <>
            <Bar value={pct} color={pct >= 0.8 ? '#FF9F1C' : COLOR} over={spent > budget} className="mt-3 h-4" />
            <p className="mt-2 text-sm font-extrabold">
              {spent > budget
                ? `⚠️ Te pasaste por ${cop(spent - budget)}`
                : isCurrent
                  ? `Te quedan ${cop(left)} · unos ${cop(Math.floor(left / Math.max(1, daysLeft)))} por día (${daysLeft} ${daysLeft === 1 ? 'día' : 'días'})`
                  : `Te sobraron ${cop(left)} 🎉`}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm font-bold text-muted">Define el presupuesto para ver cuánto te queda.</p>
        )}
      </div>

      <p className="mt-4 mb-1.5 text-[12px] font-black tracking-wider text-muted uppercase">➕ Nuevo gasto {dateKey !== today ? `· ${shortDate(dateKey)}` : ''}</p>
      <input inputMode="numeric" value={value ? value.toLocaleString('es-CO') : ''} onChange={(e) => setAmt(e.target.value)} placeholder="$ 0" className={`${field} text-center text-3xl font-black`} />
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {QUICK.map((q) => (
          <button key={q} onClick={() => { haptic(); setAmt(String(q)) }} className="rounded-full bg-paper px-3 py-1.5 text-sm font-black">
            {cop(q)}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {EXPENSE_CATS.map((c) => (
          <motion.button
            key={c.id}
            whileTap={{ scale: 0.9 }}
            onClick={() => { haptic(); play('tap'); setCat(c.id) }}
            className="flex flex-col items-center rounded-2xl border-2 px-1 py-1.5"
            style={cat === c.id ? { borderColor: COLOR, background: '#EFFAF3' } : { borderColor: '#E7E9F0', background: '#fff' }}
          >
            <span className="text-2xl">{c.e}</span>
            <span className="text-[10px] leading-tight font-extrabold">{c.n}</span>
          </motion.button>
        ))}
      </div>
      <input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="¿En qué? (opcional)" className={`${field} mt-2`} />
      <Button color="green" className="mt-3 w-full" disabled={!value || !cat} onClick={add}>
        {!cat && value ? 'Elige una categoría' : 'Guardar gasto'}
      </Button>

      {byCat.length > 0 && (
        <>
          <p className="mt-5 mb-1.5 text-[12px] font-black tracking-wider text-muted uppercase">📊 En qué se va</p>
          <div className="space-y-1.5">
            {byCat.map(([id, total]) => (
              <div key={id}>
                <p className="flex justify-between text-sm font-extrabold">
                  <span>{catOf(id).e} {catOf(id).n}</span>
                  <span>{cop(total)}</span>
                </p>
                <Bar value={spent ? total / spent : 0} color={COLOR} className="mt-0.5 h-2" />
              </div>
            ))}
          </div>
        </>
      )}

      {entries.length > 0 && (
        <>
          <p className="mt-5 mb-1.5 text-[12px] font-black tracking-wider text-muted uppercase">🧾 Este mes</p>
          <div className="space-y-1">
            {entries.slice(0, 40).map((e, i) => (
              <div key={e.id || i} className="flex items-center gap-2 rounded-2xl bg-paper px-3 py-2">
                <span className="text-xl">{catOf(e.cat).e}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{e.what || catOf(e.cat).n}</p>
                  <p className="text-[11px] font-bold text-muted">{shortDate(e.k)}{e.t ? ` · ${e.t}` : ''}</p>
                </div>
                <span className="shrink-0 text-sm font-black">{cop(e.amt)}</span>
                <button onClick={() => { haptic(); remove(e) }} className="grid size-7 shrink-0 place-items-center rounded-full text-muted" aria-label="Quitar">
                  <X size={15} strokeWidth={3} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {history.length > 0 && (
        <>
          <p className="mt-5 mb-1.5 text-[12px] font-black tracking-wider text-muted uppercase">📅 Meses anteriores</p>
          <div className="space-y-1">
            {history.map((h) => (
              <p key={h.m} className="flex justify-between rounded-2xl bg-paper px-3 py-2 text-sm font-extrabold">
                <span className="capitalize">{monthName(h.m)} {h.m.slice(0, 4)}</span>
                <span className={h.b && h.sp > h.b ? 'text-hong' : 'text-jade'}>
                  {cop(h.sp)}{h.b ? ` de ${cop(h.b)} ${h.sp > h.b ? '⚠️' : '✅'}` : ''}
                </span>
              </p>
            ))}
          </div>
        </>
      )}
      <div className="h-6" />
    </Sheet>
  )
}
