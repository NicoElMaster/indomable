import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, hasCloud } from './supabase'
import { mergeSettings, computeStats, dayItems, stampGoals } from '@shared/rules.js'
import { todayKey } from '@shared/dates.js'
import { setBadge } from './push'
import { setSoundEnabled } from './sound'
import { buildSnapshot } from '@shared/snapshot.js'
import { pushSnapshot } from './widget'

const LS = 'indomable:v1'
const Ctx = createContext(null)

function loadLocal(userId) {
  try {
    const s = JSON.parse(localStorage.getItem(LS)) || {}
    if (s.userId && s.userId !== userId) return null
    return s
  } catch {
    return null
  }
}

function freshState(userId) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  return { userId, settings: { ...mergeSettings({}), timezone: tz }, days: {}, dirtyDays: [], dirtySettings: true }
}

export function StoreProvider({ session, children }) {
  const userId = session?.user?.id ?? 'local'
  const [state, setState] = useState(() => {
    const s = loadLocal(userId)
    if (!s) return freshState(userId)
    return {
      userId,
      settings: mergeSettings(s.settings),
      days: s.days || {},
      dirtyDays: s.dirtyDays || [],
      dirtySettings: !!s.dirtySettings,
    }
  })
  const [sync, setSync] = useState(hasCloud ? 'idle' : 'local')
  const [today, setToday] = useState(todayKey())
  const stateRef = useRef(state)
  stateRef.current = state

  // Guardado local inmediato (funciona sin internet)
  useEffect(() => {
    localStorage.setItem(LS, JSON.stringify(state))
  }, [state])

  // Cambio de día a medianoche / al volver a la app
  useEffect(() => {
    const tick = () => setToday(todayKey())
    const id = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  // ---------- Nube ----------
  const flushing = useRef(false)
  const pulled = useRef(false) // no subir nada hasta haber bajado lo de la nube
  const flush = useCallback(async () => {
    if (!hasCloud || !session || flushing.current || !pulled.current) return
    const st = stateRef.current
    if (!st.dirtyDays.length && !st.dirtySettings) return setSync('ok')
    if (!navigator.onLine) return setSync('offline')
    flushing.current = true
    setSync('syncing')
    try {
      const sent = {}
      if (st.dirtyDays.length) {
        const rows = st.dirtyDays
          .filter((k) => st.days[k])
          .map((k) => {
            sent[k] = st.days[k]._u
            return { user_id: userId, date: k, data: st.days[k], updated_at: new Date().toISOString() }
          })
        const { error } = await supabase.from('days').upsert(rows)
        if (error) throw error
      }
      let sentU = null
      if (st.dirtySettings) {
        sentU = st.settings._u
        const { error } = await supabase
          .from('profiles')
          .upsert({ id: userId, data: st.settings, updated_at: new Date().toISOString() })
        if (error) throw error
      }
      setState((cur) => ({
        ...cur,
        dirtyDays: cur.dirtyDays.filter((k) => cur.days[k] && cur.days[k]._u !== sent[k]),
        dirtySettings: cur.dirtySettings && !(sentU !== null && cur.settings._u === sentU),
      }))
      setSync('ok')
      // el widget de Android lee este resumen
      pushSnapshot(userId, buildSnapshot(st.days, st.settings, todayKey(), new Date().getHours())).catch((e) => console.warn('widget', e))
    } catch (e) {
      console.error('sync', e)
      setSync('error')
    } finally {
      flushing.current = false
    }
  }, [session, userId])

  const pull = useCallback(async () => {
    if (!hasCloud || !session) return
    setSync('syncing')
    try {
      const [p, d] = await Promise.all([
        supabase.from('profiles').select('data').eq('id', userId).maybeSingle(),
        supabase.from('days').select('date, data').eq('user_id', userId).limit(5000),
      ])
      if (p.error) throw p.error
      if (d.error) throw d.error
      setState((st) => {
        const days = { ...st.days }
        const remoteU = {}
        for (const r of d.data) {
          remoteU[r.date] = r.data?._u || 0
          if (!days[r.date] || remoteU[r.date] > (days[r.date]._u || 0)) days[r.date] = r.data
        }
        const dirty = new Set(st.dirtyDays)
        for (const [k, v] of Object.entries(days)) if ((v._u || 0) > (remoteU[k] || 0)) dirty.add(k)
        let settings = st.settings
        let dirtySettings = st.dirtySettings
        const remote = p.data?.data
        if (remote && (remote._u || 0) > (st.settings._u || 0)) {
          settings = mergeSettings(remote)
          dirtySettings = false
        } else if (!remote || (st.settings._u || 0) > (remote._u || 0)) {
          dirtySettings = true
        }
        return { ...st, days, settings, dirtyDays: [...dirty], dirtySettings }
      })
      pulled.current = true
      setSync('ok')
    } catch (e) {
      console.error('pull', e)
      setSync('error')
    }
  }, [session, userId])

  useEffect(() => {
    pull()
  }, [pull])

  useEffect(() => {
    if (!state.dirtyDays.length && !state.dirtySettings) return
    const t = setTimeout(flush, 800)
    return () => clearTimeout(t)
  }, [state.dirtyDays, state.dirtySettings, flush])

  useEffect(() => {
    const onOnline = () => (pulled.current ? flush() : pull())
    const onHide = () => document.visibilityState === 'hidden' && flush()
    const onShow = () => document.visibilityState === 'visible' && pull()
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onHide)
    document.addEventListener('visibilitychange', onShow)
    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onHide)
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [flush, pull])

  // ---------- Acciones ----------
  const updateDay = useCallback((key, fn) => {
    setState((st) => {
      const draft = structuredClone(st.days[key] || {})
      fn(draft)
      // El día guarda sus metas: hoy siempre con las actuales; un día pasado solo si no tenía
      if (key === todayKey() || !draft.goals) draft.goals = stampGoals(st.settings, key)
      draft._u = Date.now()
      return {
        ...st,
        days: { ...st.days, [key]: draft },
        dirtyDays: st.dirtyDays.includes(key) ? st.dirtyDays : [...st.dirtyDays, key],
      }
    })
  }, [])

  const updateSettings = useCallback((fn) => {
    setState((st) => {
      const draft = structuredClone(st.settings)
      fn(draft)
      draft._u = Date.now()
      // Si cambió una meta, el día de hoy se actualiza con ella (los días pasados no)
      const k = todayKey()
      const cur = st.days[k]
      const goals = cur ? stampGoals(draft, k) : null
      if (!cur || JSON.stringify(goals) === JSON.stringify(cur.goals)) return { ...st, settings: draft, dirtySettings: true }
      return {
        ...st,
        settings: draft,
        dirtySettings: true,
        days: { ...st.days, [k]: { ...cur, goals, _u: Date.now() } },
        dirtyDays: st.dirtyDays.includes(k) ? st.dirtyDays : [...st.dirtyDays, k],
      }
    })
  }, [])

  const stats = useMemo(() => computeStats(state.days, state.settings, today), [state.days, state.settings, today])
  const pendingToday = useMemo(
    () => dayItems(state.days[today] || {}, state.settings, today).filter((i) => !i.done),
    [state.days, state.settings, today],
  )

  useEffect(() => setBadge(pendingToday.length), [pendingToday.length])
  useEffect(() => setSoundEnabled(state.settings.sound), [state.settings.sound])

  const value = {
    session,
    userId,
    settings: state.settings,
    days: state.days,
    today,
    stats,
    pendingToday,
    sync,
    updateDay,
    updateSettings,
    flush,
    pull,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
