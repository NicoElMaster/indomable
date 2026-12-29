import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Bell, Cloud, CloudOff, Download, LogOut, Minus, Plus, Target, Trash2, User, Sparkles, CalendarDays } from 'lucide-react'
import { useStore } from '../lib/store'
import { supabase, hasCloud } from '../lib/supabase'
import { enablePush, permission, pushSupported, testPush, currentSubscription } from '../lib/push'
import { Button, Card, CardHeader, Switch, HABIT_ICONS, haptic, useToast } from '../components/ui'
import { HABIT_COLORS } from '../components/cards'

const input = 'w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-orange-400/60'

function Stepper({ label, value, onChange, step, min, max, unit, hint }) {
  const set = (v) => {
    haptic()
    onChange(Math.min(max, Math.max(min, v)))
  }
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        {hint && <p className="text-xs text-white/40">{hint}</p>}
      </div>
      <button onClick={() => set(value - step)} className="grid size-8 place-items-center rounded-full bg-white/8">
        <Minus size={14} />
      </button>
      <span className="tabular w-20 text-center text-sm font-bold">
        {value.toLocaleString('es-CO')} {unit}
      </span>
      <button onClick={() => set(value + step)} className="grid size-8 place-items-center rounded-full bg-white/8">
        <Plus size={14} />
      </button>
    </div>
  )
}

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const fmtH = (h) => `${h % 12 || 12}:00 ${h < 12 ? 'a. m.' : 'p. m.'}`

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
  const setR = (patch) =>
    updateSettings((d) => {
      d.reminders = { ...d.reminders, ...patch }
    })

  const enable = async () => {
    setBusy(true)
    try {
      const res = await enablePush(userId)
      setPerm(permission())
      setSubscribed(true)
      toast(res.local ? 'Permiso concedido (falta configurar la nube)' : '¡Recordatorios activados!', '🔔')
    } catch (e) {
      setPerm(permission())
      toast(e.message, '⚠️')
    } finally {
      setBusy(false)
    }
  }
  const test = async () => {
    try {
      await testPush()
      toast('Notificación enviada', '🔔')
    } catch (e) {
      toast(e.message, '⚠️')
    }
  }

  const slots = []
  for (let h = r.start; h <= r.end; h++) if ((h - r.start) % r.every === 0 || h === r.end) slots.push(h)

  return (
    <Card>
      <CardHeader icon={Bell} color="#facc15" title="Recordatorios" subtitle="Te avisan lo que te falta, sin horarios fijos" right={<Switch checked={r.enabled} onChange={(v) => setR({ enabled: v })} />} />
      {!pushSupported() ? (
        <p className="text-sm text-white/55">Este navegador no soporta notificaciones. Instala la app desde Chrome en tu Android.</p>
      ) : perm !== 'granted' || !subscribed ? (
        <Button variant="primary" className="w-full" onClick={enable} disabled={busy}>
          {busy ? 'Activando…' : perm === 'denied' ? 'Permiso bloqueado: revisa Ajustes de Android' : 'Activar notificaciones en este celular'}
        </Button>
      ) : (
        <p className="rounded-2xl bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-300">✓ Este celular recibe recordatorios</p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-xs text-white/50">
          Desde
          <select value={r.start} onChange={(e) => setR({ start: Number(e.target.value) })} className={`${input} mt-1`}>
            {HOURS.filter((h) => h < r.end).map((h) => (
              <option key={h} value={h}>
                {fmtH(h)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-white/50">
          Hasta
          <select value={r.end} onChange={(e) => setR({ end: Number(e.target.value) })} className={`${input} mt-1`}>
            {HOURS.filter((h) => h > r.start).map((h) => (
              <option key={h} value={h}>
                {fmtH(h)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="mt-2 block text-xs text-white/50">
        Frecuencia
        <select value={r.every} onChange={(e) => setR({ every: Number(e.target.value) })} className={`${input} mt-1`}>
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              Cada {n === 1 ? 'hora' : `${n} horas`}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-3 text-xs leading-relaxed text-white/45">
        Avisos de hoy: {slots.map(fmtH).join(' · ')}. El primero trae tu entreno y una frase; el último te pide los check-ins de NoFap y redes. Si ya cumpliste todo, no te molesta.
      </p>
      {perm === 'granted' && (
        <Button variant="ghost" className="mt-3 w-full" onClick={test}>
          Probar notificación
        </Button>
      )}
    </Card>
  )
}

function Habits() {
  const { settings, updateSettings } = useStore()
  const [name, setName] = useState('')
  const [detail, setDetail] = useState('')
  const add = () => {
    if (!name.trim()) return
    updateSettings((d) => {
      d.habits = [...d.habits, { id: `c${Date.now().toString(36)}`, name: name.trim(), detail: detail.trim(), icon: 'custom', active: true, custom: true }]
    })
    setName('')
    setDetail('')
  }
  return (
    <Card>
      <CardHeader icon={Sparkles} color="#facc15" title="Hábitos" subtitle="Activa, desactiva o crea los tuyos" />
      <div className="space-y-1">
        {settings.habits.map((h) => {
          const Icon = HABIT_ICONS[h.icon] || HABIT_ICONS.custom
          const color = HABIT_COLORS[h.icon] || HABIT_COLORS.custom
          return (
            <div key={h.id} className="flex items-center gap-3 py-1.5">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: `${color}1f`, color }}>
                <Icon size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{h.name}</p>
                <p className="truncate text-xs text-white/40">{h.detail}</p>
              </div>
              {h.custom && (
                <button
                  onClick={() =>
                    updateSettings((d) => {
                      d.habits = d.habits.filter((x) => x.id !== h.id)
                    })
                  }
                  className="grid size-8 place-items-center rounded-full text-white/40"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <Switch
                checked={h.active}
                onChange={(v) =>
                  updateSettings((d) => {
                    d.habits = d.habits.map((x) => (x.id === h.id ? { ...x, active: v } : x))
                  })
                }
              />
            </div>
          )
        })}
      </div>
      <div className="mt-3 space-y-2 rounded-2xl bg-white/4 p-3">
        <p className="text-xs font-bold text-white/50 uppercase">Nuevo hábito</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Tender la cama" className={input} />
        <input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Detalle (opcional)" className={input} />
        <Button variant="ghost" className="w-full" onClick={add} disabled={!name.trim()}>
          <Plus size={16} /> Agregar
        </Button>
      </div>
    </Card>
  )
}

export default function Settings() {
  const { settings, updateSettings, session, sync, days, flush } = useStore()
  const set = (k) => (v) =>
    updateSettings((d) => {
      d[k] = v
    })
  const exportData = () => {
    const blob = new Blob([JSON.stringify({ settings, days }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `indomable-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  const SYNC = {
    local: ['Modo local: los datos solo están en este celular', CloudOff, 'text-amber-300'],
    idle: ['Conectando…', Cloud, 'text-white/50'],
    syncing: ['Sincronizando…', Cloud, 'text-sky-300'],
    ok: ['Todo guardado en la nube', Cloud, 'text-emerald-300'],
    offline: ['Sin internet: se sube cuando vuelva la conexión', CloudOff, 'text-amber-300'],
    error: ['Error al sincronizar (toca para reintentar)', CloudOff, 'text-red-300'],
  }
  const [syncText, SyncIcon, syncColor] = SYNC[sync]

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm text-white/50">Tu reto, tus reglas</p>
        <h1 className="text-2xl font-extrabold">Ajustes</h1>
      </header>

      <Card>
        <CardHeader icon={User} color="#60a5fa" title="Perfil" />
        <label className="text-xs text-white/50">
          ¿Cómo te llamo?
          <input value={settings.name} onChange={(e) => set('name')(e.target.value)} placeholder="Tu nombre" className={`${input} mt-1`} />
        </label>
        <label className="mt-3 block text-xs text-white/50">
          Mi porqué (aparece cuando presionas SOS)
          <textarea
            rows={3}
            value={settings.why}
            onChange={(e) => set('why')(e.target.value)}
            placeholder="Ej: Quiero competir en −63 kg, sentirme orgulloso de mí y tener la mente clara."
            className={`${input} mt-1 resize-none`}
          />
        </label>
      </Card>

      <Card>
        <CardHeader icon={Target} color="#ff5a1f" title="Metas diarias" />
        <Stepper label="Agua" value={settings.waterGoal} onChange={set('waterGoal')} step={250} min={1000} max={6000} unit="ml" />
        <Stepper label="Tamaño del vaso" value={settings.glass} onChange={set('glass')} step={50} min={100} max={1000} unit="ml" />
        <Stepper label="Estudio de IA" value={settings.studyAiGoal} onChange={set('studyAiGoal')} step={5} min={5} max={240} unit="min" />
        <Stepper label="Estudio de inglés" value={settings.studyEnGoal} onChange={set('studyEnGoal')} step={5} min={5} max={240} unit="min" />
        <Stepper label="Límite de redes" value={settings.socialLimit} onChange={set('socialLimit')} step={5} min={0} max={240} unit="min" />
        <Stepper label="Peso inicial" value={settings.startWeight} onChange={set('startWeight')} step={0.5} min={40} max={150} unit="kg" />
        <Stepper label="Peso meta" value={settings.goalWeight} onChange={set('goalWeight')} step={0.5} min={40} max={150} unit="kg" />
      </Card>

      <Habits />
      <Reminders />

      <Card>
        <CardHeader icon={CalendarDays} color="#34d399" title="Fechas del reto" />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-white/50">
            Inicio del reto
            <input type="date" value={settings.challengeStart} onChange={(e) => e.target.value && set('challengeStart')(e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="text-xs text-white/50">
            Inicio taekwondo
            <input type="date" value={settings.tkdStart} onChange={(e) => e.target.value && set('tkdStart')(e.target.value)} className={`${input} mt-1`} />
          </label>
        </div>
        <p className="mt-2 text-xs text-white/40">Antes del inicio del reto puedes probar la app: esos días no cuentan para las rachas ni los XP desde el día 1.</p>
      </Card>

      <Card>
        <button onClick={() => sync === 'error' && flush()} className={`flex w-full items-center gap-2 text-sm font-semibold ${syncColor}`}>
          <SyncIcon size={16} /> {syncText}
        </button>
        {session?.user?.email && <p className="mt-1 text-xs text-white/40">Cuenta: {session.user.email}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={exportData}>
            <Download size={16} /> Exportar
          </Button>
          {hasCloud && (
            <Button variant="danger" onClick={() => supabase.auth.signOut()}>
              <LogOut size={16} /> Salir
            </Button>
          )}
        </div>
      </Card>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pb-2 text-center text-xs text-white/25">
        Indomable · Espíritu indomable, todos los días
      </motion.p>
    </div>
  )
}
