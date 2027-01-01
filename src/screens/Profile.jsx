import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, ChevronDown, Cloud, CloudOff, Download, LogOut, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { supabase, hasCloud } from '../lib/supabase'
import { enablePush, permission, pushSupported, testPush, currentSubscription } from '../lib/push'
import { connectWidget, widgetIntent, WIDGET_APK } from '../lib/widget'
import { callAi } from '../lib/ai'
import { SHOP_ITEMS } from '@shared/shop.js'
import { BELTS, beltById, nextBeltOf } from '@shared/belts.js'
import { BOOKS, nextChapter, posOf } from '@shared/bible.js'
import { play } from '../lib/sound'
import Tiger from '../mascot/Tiger'
import { Button, HABIT_COLORS, HABIT_ICONS, Segmented, Stepper, Switch, Tile, celebrate, haptic, useToast } from '../components/ui'
import { monthName } from '../components/budget'

const field = 'w-full rounded-2xl border-2 border-line bg-white px-4 py-3 font-bold outline-none focus:border-chung'

function Group({ emoji, title, children, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  return (
    <section className="tile overflow-hidden">
      <button onClick={() => { haptic(); play('tap'); setOpen(!open) }} className="flex w-full items-center gap-3 p-4 text-left">
        <span className="text-2xl">{emoji}</span>
        <span className="flex-1 font-black">{title}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={20} className="text-muted" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="space-y-3 px-4 pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-3">
    <p className="font-extrabold">{label}</p>
    {children}
  </div>
)

function Shop() {
  const { settings, updateSettings, stats } = useStore()
  const toast = useToast()
  const [preview, setPreview] = useState(null)
  const owned = settings.shop.owned
  const equipped = settings.shop.equipped
  const shown = preview ? { ...equipped, [preview.slot]: preview.id } : equipped
  const buy = (it) => {
    if (stats.coins < it.price) {
      play('wrong')
      return toast(`Te faltan ${it.price - stats.coins} 🪙`, '🪙')
    }
    updateSettings((s) => {
      s.shop = { owned: [...s.shop.owned, it.id], equipped: { ...s.shop.equipped, [it.slot]: it.id } }
    })
    play('coin')
    celebrate()
    toast(`¡${it.name} desbloqueado!`, it.emoji)
    setPreview(null)
  }
  const toggle = (it) => {
    play('tap')
    updateSettings((s) => {
      const eq = { ...s.shop.equipped }
      if (eq[it.slot] === it.id) delete eq[it.slot]
      else eq[it.slot] = it.id
      s.shop = { ...s.shop, equipped: eq }
    })
  }
  return (
    <>
      <section className="tile relative overflow-hidden p-4" style={{ background: 'linear-gradient(170deg,#E9F6FF,#FFFFFF 60%,#FFF3E2)' }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-black tracking-wider text-muted uppercase">Tu tigre</p>
            <p className="text-3xl font-black">Kihap</p>
            <p className="text-sm font-bold text-muted">{beltById(settings.belt).name}</p>
          </div>
          <div className="rounded-2xl border-2 border-[#FFD66B] bg-[#FFF8E1] px-3 py-2 text-center">
            <p className="text-2xl leading-none font-black text-[#C98500]">{stats.coins}</p>
            <p className="text-[11px] font-black text-[#C98500]">🪙 monedas</p>
          </div>
        </div>
        <div className="flex justify-center">
          <motion.div key={JSON.stringify(shown)} initial={{ scale: 0.9 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
            <Tiger mood={preview ? 'celebrate' : 'happy'} size={190} belt={settings.belt} items={shown} />
          </motion.div>
        </div>
        {preview && <p className="text-center text-sm font-black text-chung">Vista previa: {preview.name}</p>}
      </section>
      <div className="mt-1 mb-1 flex items-center justify-between px-1">
        <h2 className="text-lg font-black">Tienda</h2>
        <p className="text-xs font-bold text-muted">Ganas monedas cumpliendo tareas</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {SHOP_ITEMS.map((it) => {
          const has = owned.includes(it.id)
          const on = equipped[it.slot] === it.id
          return (
            <motion.div key={it.id} whileTap={{ scale: 0.97 }} onClick={() => { haptic(); setPreview(has ? null : preview?.id === it.id ? null : it) }} className="tile flex cursor-pointer flex-col items-center p-3" style={on ? { borderColor: '#3FC46A' } : preview?.id === it.id ? { borderColor: '#1FA2FF' } : undefined}>
              <div className="pointer-events-none -my-1">
                <Tiger mood="happy" size={74} belt={settings.belt} items={{ [it.slot]: it.id }} animated={false} />
              </div>
              <p className="text-center text-sm leading-tight font-black">{it.name}</p>
              <div className="mt-2 w-full">
                {has ? (
                  <button onClick={(e) => { e.stopPropagation(); toggle(it) }} className="btn3d w-full rounded-xl py-2 text-xs font-black uppercase" style={on ? { background: '#3FC46A', color: '#fff', '--shade': '#2E9E53' } : { background: '#fff', border: '2px solid #E7E9F0', '--shade': '#E7E9F0' }}>
                    {on ? '✓ Puesto' : 'Ponerse'}
                  </button>
                ) : (
                  <button onClick={(e) => { e.stopPropagation(); buy(it) }} className="btn3d w-full rounded-xl py-2 text-xs font-black text-white uppercase" style={{ background: stats.coins >= it.price ? '#FFC93C' : '#C9CDD8', '--shade': stats.coins >= it.price ? '#DDA400' : '#A9AEBB' }}>
                    🪙 {it.price}
                  </button>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </>
  )
}

function Reminders() {
  const { settings, updateSettings, userId } = useStore()
  const toast = useToast()
  const [perm, setPerm] = useState(permission())
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    currentSubscription().then((s) => setSubscribed(!!s))
  }, [])
  const r = settings.reminders
  const setR = (patch) => updateSettings((d) => { d.reminders = { ...d.reminders, ...patch } })
  const enable = async () => {
    setBusy(true)
    try {
      const res = await enablePush(userId)
      setPerm(permission())
      setSubscribed(true)
      toast(res.local ? 'Permiso concedido (falta la nube)' : '¡Recordatorios activados!', '🔔')
    } catch (e) {
      setPerm(permission())
      toast(e.message, '⚠️')
    } finally {
      setBusy(false)
    }
  }
  const fmtH = (h) => `${h % 12 || 12}:00 ${h < 12 ? 'a. m.' : 'p. m.'}`
  return (
    <>
      <Row label="Recordatorios activos"><Switch checked={r.enabled} onChange={(v) => setR({ enabled: v })} /></Row>
      {!pushSupported() ? (
        <p className="text-sm font-bold text-muted">Instala la app desde Chrome para recibir notificaciones.</p>
      ) : perm !== 'granted' || !subscribed ? (
        <Button color="orange" className="w-full" onClick={enable} disabled={busy}><Bell size={16} /> {busy ? 'Activando…' : 'Activar en este celular'}</Button>
      ) : (
        <p className="rounded-2xl bg-[#E6F8EC] px-3 py-2 text-sm font-black text-jade">✓ Este celular recibe recordatorios</p>
      )}
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs font-black text-muted">Desde
          <select value={r.start} onChange={(e) => setR({ start: Number(e.target.value) })} className={`${field} mt-1 px-2`}>
            {Array.from({ length: 24 }, (_, h) => h).filter((h) => h < r.end).map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}
          </select>
        </label>
        <label className="text-xs font-black text-muted">Hasta
          <select value={r.end} onChange={(e) => setR({ end: Number(e.target.value) })} className={`${field} mt-1 px-2`}>
            {Array.from({ length: 24 }, (_, h) => h).filter((h) => h > r.start).map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}
          </select>
        </label>
        <label className="text-xs font-black text-muted">Cada
          <select value={r.every} onChange={(e) => setR({ every: Number(e.target.value) })} className={`${field} mt-1 px-2`}>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} h</option>)}
          </select>
        </label>
      </div>
      {perm === 'granted' && (
        <Button variant="ghost" className="w-full" onClick={() => testPush().then(() => toast('Notificación enviada', '🔔')).catch((e) => toast(e.message, '⚠️'))}>Probar notificación</Button>
      )}
    </>
  )
}

const ACTIVITY = [
  { id: 'mod', label: '1 entreno', f: 1.55 },
  { id: 'alta', label: 'Doble sesión', f: 1.725 },
  { id: 'max', label: 'Muy intenso', f: 1.9 },
]
/** Calcula el máximo de calorías para bajar ~0,5 kg por semana. */
function KcalCalculator() {
  const { settings, updateSettings, stats } = useStore()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const b = settings.body || {}
  const setB = (k) => (v) => updateSettings((d) => { d.body = { ...(d.body || {}), [k]: v } })
  const w = stats.lastWeight || settings.startWeight
  const h = Number(b.h) || 0
  const age = Number(b.age) || 0
  const act = ACTIVITY.find((a) => a.id === (b.act || 'alta'))
  const bmr = h && age ? 10 * w + 6.25 * h - 5 * age + (b.sex === 'f' ? -161 : 5) : 0
  const keep = Math.round((bmr * act.f) / 50) * 50
  const cut = Math.max(1500, Math.round((bmr * act.f - 500) / 50) * 50)
  const small = 'w-full rounded-xl border-2 border-line px-3 py-2 text-center font-black'
  if (!open) {
    return (
      <button onClick={() => { haptic(); setOpen(true) }} className="-mt-1 text-left text-sm font-black text-chung">
        🧮 ¿No sabes cuánto? Calcúlalo
      </button>
    )
  }
  return (
    <div className="rounded-2xl bg-paper p-3">
      <p className="mb-2 text-sm font-black">🧮 Calculadora · con tu peso de {w} kg</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-extrabold text-muted">
          Estatura (cm)
          <input inputMode="numeric" value={b.h || ''} onChange={(e) => setB('h')(e.target.value.replace(/\D/g, '').slice(0, 3))} className={small} placeholder="175" />
        </label>
        <label className="text-xs font-extrabold text-muted">
          Edad
          <input inputMode="numeric" value={b.age || ''} onChange={(e) => setB('age')(e.target.value.replace(/\D/g, '').slice(0, 2))} className={small} placeholder="25" />
        </label>
      </div>
      <div className="mt-2">
        <Segmented options={[{ id: 'm', label: 'Hombre' }, { id: 'f', label: 'Mujer' }]} value={b.sex === 'f' ? 'f' : 'm'} onChange={setB('sex')} />
      </div>
      <div className="mt-2">
        <Segmented options={ACTIVITY} value={act.id} onChange={setB('act')} />
      </div>
      {bmr > 0 ? (
        <div className="mt-3 text-sm font-bold">
          <p>Para mantener tu peso: <b>{keep.toLocaleString('es-CO')} kcal</b></p>
          <p>Para bajar ~0,5 kg por semana: <b className="text-fire">{cut.toLocaleString('es-CO')} kcal</b></p>
          <Button
            color="orange"
            small
            className="mt-2 w-full"
            onClick={() => {
              updateSettings((d) => { d.kcalGoal = cut })
              toast(`Tu máximo ahora es ${cut.toLocaleString('es-CO')} kcal`, '🍽️')
              setOpen(false)
            }}
          >
            Usar {cut.toLocaleString('es-CO')} kcal
          </Button>
          <p className="mt-2 text-[11px] text-muted">Es una estimación: ajústala con tu nutricionista o con lo que diga la báscula cada lunes.</p>
        </div>
      ) : (
        <p className="mt-2 text-xs font-bold text-muted">Escribe tu estatura y tu edad.</p>
      )}
    </div>
  )
}

function BiblePosition() {
  const { settings, updateSettings } = useStore()
  const next = nextChapter(settings.bible?.pos || 0)
  const setPos = (bookIndex, chapter) =>
    updateSettings((d) => {
      d.bible = { ...(d.bible || {}), pos: posOf(bookIndex, Math.max(1, Math.min(BOOKS[bookIndex].ch, chapter))) }
    })
  return (
    <div>
      <p className="mb-1 font-extrabold">📍 Voy en (siguiente capítulo)</p>
      <div className="flex gap-2">
        <select value={next.bookIndex} onChange={(e) => setPos(Number(e.target.value), 1)} className="flex-1 rounded-xl border-2 border-line px-3 py-2 font-bold">
          {BOOKS.map((b, i) => <option key={b.name} value={i}>{b.name}</option>)}
        </select>
        <input type="number" min="1" max={next.book.ch} value={next.chapter} onChange={(e) => setPos(next.bookIndex, Number(e.target.value) || 1)} className="w-20 rounded-xl border-2 border-line px-3 py-2 text-center font-black" />
      </div>
    </div>
  )
}

const AI_LABEL = { chat: '💬 Chat', food: '📸 Fotos de comida', english: '✍️ Inglés', coach: '🧠 Coach' }
const MODEL_LABEL = { 'claude-haiku-5-5': 'Haiku 5.5', 'claude-sonnet-5-5': 'Sonnet 5.5', 'claude-opus-5-5': 'Opus 5.5' }

function AiStatus() {
  const [st, setSt] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    callAi('status').then(setSt).catch((e) => setErr(e.message))
  }, [])
  if (err) return <p className="text-sm font-bold text-muted">{err}</p>
  if (!st) return <p className="text-sm font-bold text-muted">Consultando…</p>
  return (
    <>
      <p className={`rounded-2xl px-3 py-2 text-sm font-black ${st.key ? 'bg-[#E6F8EC] text-jade' : 'bg-[#FFF1D6] text-[#B07400]'}`}>
        {st.key ? '✓ IA conectada' : '⚠️ Falta tu llave de Anthropic (ver la guía, parte E)'}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {Object.keys(AI_LABEL).map((k) => (
          <div key={k} className="rounded-2xl bg-paper p-2.5">
            <p className="text-xs font-black text-muted">{AI_LABEL[k]}</p>
            <p className="font-black">{st.used?.[k] || 0}/{st.limits?.[k]} hoy</p>
            <p className="text-[11px] font-bold text-muted">{MODEL_LABEL[st.models?.[k] || st.model] || st.models?.[k] || st.model}</p>
          </div>
        ))}
      </div>
      <p className="text-xs font-bold text-muted">Chat, fotos e inglés usan Haiku (fracciones de centavo por uso). El coach semanal usa Opus. Los límites diarios evitan sorpresas.</p>
    </>
  )
}

function WidgetSetup() {
  const { userId } = useStore()
  const toast = useToast()
  const [token, setToken] = useState(null)
  const [busy, setBusy] = useState(false)
  const connect = async () => {
    if (!hasCloud) return toast('Necesitas la nube configurada', '☁️')
    setBusy(true)
    try {
      const t = await connectWidget(userId)
      setToken(t)
      window.location.href = widgetIntent(t)
    } catch (e) {
      toast(e.message, '⚠️')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="flex items-center gap-3 rounded-3xl bg-paper p-3">
        <Tiger mood="happy" size={58} animated={false} />
        <p className="text-sm font-bold text-muted">Kihap en tu pantalla de inicio: racha, lo que falta y su cara según tu día.</p>
      </div>
      <a href={WIDGET_APK} className="btn3d flex items-center justify-center gap-2 rounded-2xl bg-[#3FC46A] py-3.5 text-sm font-black text-white uppercase" style={{ '--shade': '#2E9E53' }}>
        <Download size={16} /> 1. Descargar la app del widget
      </a>
      <p className="text-xs font-bold text-muted">Android te pedirá permitir la instalación desde Chrome. Es tu propia app, compilada desde tu repositorio de GitHub.</p>
      <Button color="blue" className="w-full" onClick={connect} disabled={busy}>2. Conectar el widget</Button>
      {token && (
        <div className="rounded-2xl border-2 border-dashed border-line p-3">
          <p className="text-xs font-black text-muted uppercase">Si no se abrió sola, pega este código en la app del widget:</p>
          <p className="mt-1 font-mono text-xs break-all select-all">{token}</p>
          <button onClick={() => navigator.clipboard?.writeText(token).then(() => toast('Código copiado', '📋'))} className="mt-2 text-sm font-black text-chung">Copiar código</button>
        </div>
      )}
      <p className="text-xs font-bold text-muted">3. Mantén presionada la pantalla de inicio → Widgets → Indomable.</p>
    </>
  )
}

export default function Profile() {
  const { settings, updateSettings, session, sync, days, flush, today } = useStore()
  const toast = useToast()
  const [newHabit, setNewHabit] = useState('')
  const set = (k) => (v) => updateSettings((d) => { d[k] = v })
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ settings, days }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `indomable-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  const promote = () => {
    const next = nextBeltOf(settings.belt)
    updateSettings((s) => { s.belt = next.id })
    celebrate('big')
    toast(`¡Felicitaciones! Ahora eres ${next.name}`, '🥋')
  }
  const SYNC = {
    local: ['Modo local: los datos están solo en este celular', CloudOff, '#C98500'],
    idle: ['Conectando…', Cloud, '#8A8FA3'],
    syncing: ['Sincronizando…', Cloud, '#1FA2FF'],
    ok: ['Todo guardado en la nube', Cloud, '#3FC46A'],
    offline: ['Sin internet: se sube cuando vuelva', CloudOff, '#C98500'],
    error: ['Error al sincronizar (toca para reintentar)', CloudOff, '#FF4D4F'],
  }
  const [syncText, SyncIcon, syncColor] = SYNC[sync]

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-bold text-muted">Tu tigre y tus reglas</p>
        <h1 className="text-2xl font-black">Perfil</h1>
      </header>

      <Shop />

      <h2 className="mt-2 px-1 text-lg font-black">Ajustes</h2>

      <Group emoji="👤" title="Tú">
        <label className="block text-xs font-black text-muted">¿Cómo te llamo?
          <input value={settings.name} onChange={(e) => set('name')(e.target.value)} placeholder="Tu nombre" className={`${field} mt-1`} />
        </label>
        <label className="block text-xs font-black text-muted">Tu porqué (sale en el botón SOS)
          <textarea rows={3} value={settings.why} onChange={(e) => set('why')(e.target.value)} placeholder="Ej: Quiero competir en −63 kg y sentirme orgulloso de mí." className={`${field} mt-1 resize-none`} />
        </label>
      </Group>

      <Group emoji="🥋" title="Cinturón y examen">
        <label className="block text-xs font-black text-muted">Tu cinturón actual
          <select value={settings.belt} onChange={(e) => set('belt')(e.target.value)} className={`${field} mt-1`}>
            {BELTS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="block text-xs font-black text-muted">Fecha del examen de ascenso
          <input type="date" value={settings.examDate} onChange={(e) => e.target.value && set('examDate')(e.target.value)} className={`${field} mt-1`} />
        </label>
        <Button color="red" className="w-full" onClick={promote}>🎉 ¡Ascendí! (pasar a {nextBeltOf(settings.belt).name})</Button>
      </Group>

      <Group emoji="🎯" title="Metas diarias">
        <Row label="💧 Agua"><Stepper value={settings.waterGoal} onChange={set('waterGoal')} step={250} min={1000} max={6000} unit="ml" /></Row>
        <Row label="🥛 Vaso"><Stepper value={settings.glass} onChange={set('glass')} step={50} min={100} max={1000} unit="ml" /></Row>
        <Row label="🍗 Proteína"><Stepper value={settings.proteinGoal} onChange={set('proteinGoal')} step={5} min={40} max={300} unit="g" /></Row>
        <Row label="🍽️ Calorías máx."><Stepper value={settings.kcalGoal} onChange={set('kcalGoal')} step={50} min={1200} max={4500} unit="kcal" /></Row>
        <Row label="🔥 Calorías en la racha"><Switch checked={settings.kcalTrack !== false} onChange={set('kcalTrack')} /></Row>
        <KcalCalculator />
        <Row label="🧠 IA"><Stepper value={settings.studyAiGoal} onChange={set('studyAiGoal')} step={5} min={5} max={240} unit="min" /></Row>
        <Row label="🇺🇸 Inglés"><Stepper value={settings.studyEnGoal} onChange={set('studyEnGoal')} step={5} min={5} max={240} unit="min" /></Row>
        <Row label="📱 Redes máx."><Stepper value={settings.socialLimit} onChange={set('socialLimit')} step={5} min={0} max={240} unit="min" /></Row>
        <Row label="🎮 Juegos máx."><Stepper value={settings.gamesLimit} onChange={set('gamesLimit')} step={5} min={0} max={240} unit="min" /></Row>
        <Row label="⚖️ Peso inicial"><Stepper value={settings.startWeight} onChange={set('startWeight')} step={0.5} min={40} max={150} unit="kg" /></Row>
        <Row label="🏆 Peso meta"><Stepper value={settings.goalWeight} onChange={set('goalWeight')} step={0.5} min={40} max={150} unit="kg" /></Row>
      </Group>

      <Group emoji="🌱" title="Crecimiento">
        <Row label="📵 Domingo digital">
          <Switch checked={settings.digitalSunday !== false} onChange={set('digitalSunday')} />
        </Row>
        <p className="-mt-2 text-xs font-bold text-muted">Los domingos la meta de redes y videojuegos es 0 minutos.</p>
        <Row label="🌅 Madrugar antes de">
          <input type="time" value={settings.wakeGoal || '06:00'} onChange={(e) => e.target.value && set('wakeGoal')(e.target.value)} className="rounded-xl border-2 border-line px-3 py-2 font-black" />
        </Row>
        <Row label="📖 Capítulos por día">
          <Stepper value={settings.bible?.goal || 3} onChange={(v) => updateSettings((d) => { d.bible = { ...(d.bible || {}), goal: v } })} step={1} min={1} max={20} />
        </Row>
        <BiblePosition />
        <Row label={`💸 Presupuesto de ${monthName(today.slice(0, 7))}`}>
          <input
            inputMode="numeric"
            value={(settings.budgets?.[today.slice(0, 7)] || 0).toLocaleString('es-CO')}
            onChange={(e) => {
              const v = Number(e.target.value.replace(/[^0-9]/g, '')) || 0
              updateSettings((d) => { d.budgets = { ...(d.budgets || {}), [today.slice(0, 7)]: v } })
            }}
            className="w-36 rounded-xl border-2 border-line px-3 py-2 text-right font-black"
          />
        </Row>
        <Row label="🐷 Meta de ahorro">
          <input
            inputMode="numeric"
            value={(settings.savings?.goal || 0).toLocaleString('es-CO')}
            onChange={(e) => {
              const v = Number(e.target.value.replace(/[^0-9]/g, '')) || 0
              updateSettings((d) => { d.savings = { ...(d.savings || {}), goal: v } })
            }}
            className="w-36 rounded-xl border-2 border-line px-3 py-2 text-right font-black"
          />
        </Row>
      </Group>

      <Group emoji="✨" title="Hábitos">
        {settings.habits.map((h) => {
          const Icon = HABIT_ICONS[h.icon] || HABIT_ICONS.custom
          const color = HABIT_COLORS[h.icon] || HABIT_COLORS.custom
          return (
            <div key={h.id} className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl" style={{ background: `${color}1f`, color }}><Icon size={18} strokeWidth={2.6} /></div>
              <p className="flex-1 font-extrabold">{h.name}</p>
              {h.custom && (
                <button onClick={() => updateSettings((d) => { d.habits = d.habits.filter((x) => x.id !== h.id) })} className="text-muted"><Trash2 size={16} /></button>
              )}
              <Switch checked={h.active} onChange={(v) => updateSettings((d) => { d.habits = d.habits.map((x) => (x.id === h.id ? { ...x, active: v } : x)) })} />
            </div>
          )
        })}
        <div className="flex gap-2">
          <input value={newHabit} onChange={(e) => setNewHabit(e.target.value)} placeholder="Nuevo hábito" className={field} />
          <Button
            color="green"
            disabled={!newHabit.trim()}
            onClick={() => {
              updateSettings((d) => { d.habits = [...d.habits, { id: `c${Date.now().toString(36)}`, name: newHabit.trim(), short: newHabit.trim().slice(0, 12), detail: '', icon: 'custom', active: true, custom: true, since: today }] })
              setNewHabit('')
            }}
          >
            <Plus size={18} />
          </Button>
        </div>
      </Group>

      <Group emoji="🔔" title="Recordatorios"><Reminders /></Group>
      <Group emoji="📱" title="Widget de Android"><WidgetSetup /></Group>
      {hasCloud && <Group emoji="🧠" title="IA de Kihap"><AiStatus /></Group>}

      <Group emoji="⚙️" title="App">
        <Row label="🔊 Sonidos de logro"><Switch checked={settings.sound !== false} onChange={set('sound')} /></Row>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-black text-muted">Inicio del reto<input type="date" value={settings.challengeStart} onChange={(e) => e.target.value && set('challengeStart')(e.target.value)} className={`${field} mt-1 px-2`} /></label>
          <label className="text-xs font-black text-muted">Inicio taekwondo<input type="date" value={settings.tkdStart} onChange={(e) => e.target.value && set('tkdStart')(e.target.value)} className={`${field} mt-1 px-2`} /></label>
        </div>
        <button onClick={() => sync === 'error' && flush()} className="flex w-full items-center gap-2 text-sm font-black" style={{ color: syncColor }}>
          <SyncIcon size={16} /> {syncText}
        </button>
        {session?.user?.email && <p className="text-xs font-bold text-muted">Cuenta: {session.user.email}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={exportData}><Download size={16} /> Exportar</Button>
          {hasCloud && <Button variant="ghost" onClick={() => supabase.auth.signOut()}><LogOut size={16} /> Salir</Button>}
        </div>
      </Group>
      <p className="pb-2 text-center text-xs font-bold text-muted">Indomable · Espíritu indomable, todos los días</p>
    </div>
  )
}
