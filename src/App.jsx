import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { House, Dumbbell, ChartLine, CircleUserRound, Swords } from 'lucide-react'
import { supabase, hasCloud } from './lib/supabase'
import { StoreProvider, useStore } from './lib/store'
import { mondayOf, weekStats } from '@shared/rules.js'
import { addDays, weekday } from '@shared/dates.js'
import { play } from './lib/sound'
import { ToastProvider, haptic, AnimatedNumber } from './components/ui'
import { LevelUp, WeeklySummary } from './components/sheets'
import Tiger from './mascot/Tiger'
import Login from './screens/Login'
import Today from './screens/Today'
import Training from './screens/Training'
import Player from './screens/Player'
import Dojang from './screens/Dojang'
import Progress from './screens/Progress'
import Profile from './screens/Profile'
import Gallery from './screens/Gallery'
import ErrorBoundary from './components/ErrorBoundary'

const TABS = [
  { id: 'today', label: 'Hoy', icon: House, color: '#FF9F1C' },
  { id: 'training', label: 'Entreno', icon: Dumbbell, color: '#FF4D4F' },
  { id: 'dojang', label: 'Dojang', icon: Swords, color: '#16161A' },
  { id: 'progress', label: 'Progreso', icon: ChartLine, color: '#1FA2FF' },
  { id: 'profile', label: 'Perfil', icon: CircleUserRound, color: '#3FC46A' },
]

function TopBar({ go }) {
  const { stats } = useStore()
  const p = stats.streaks.perfect
  const chip = 'flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-black'
  return (
    <div className="pt-safe sticky top-0 z-30 -mx-4 mb-3 flex items-center justify-between bg-paper/85 px-4 pb-2 backdrop-blur-md">
      <button onClick={() => go('progress')} className={chip} style={{ color: '#FF9F1C' }}>
        <motion.span animate={p.cur > 0 ? { scale: [1, 1.18, 1] } : {}} transition={{ repeat: Infinity, duration: 1.8 }}>🔥</motion.span>
        <AnimatedNumber value={p.cur} />
      </button>
      <button onClick={() => go('progress')} className={chip} style={{ color: '#1FA2FF', opacity: p.shields ? 1 : 0.45 }}>🧊 {p.shields}</button>
      <button onClick={() => go('profile')} className={chip} style={{ color: '#C98500' }}>🪙 <AnimatedNumber value={stats.coins} /></button>
      <button onClick={() => go('progress')} className={chip} style={{ color: '#9B6BFF' }}>⭐ Nv {stats.level.level}</button>
    </div>
  )
}

function Shell() {
  const [tab, setTab] = useState('today')
  const [planKey, setPlanKey] = useState(null)
  const [player, setPlayer] = useState(null)
  const [week, setWeek] = useState(null)
  const { pendingToday, sync, stats, settings, updateSettings, today, days } = useStore()

  const go = (id) => {
    haptic()
    play('tap')
    setTab(id)
    window.scrollTo({ top: 0 })
  }
  const openPlan = (key) => {
    setPlanKey(key)
    go('training')
  }

  // ¿Subiste de nivel?
  const leveled = stats.level.level > (settings.seenLevel || 1)
  // Resumen semanal: domingo en la noche, o el de la semana pasada si no lo viste
  useEffect(() => {
    const mon = mondayOf(today)
    const prev = addDays(mon, -7)
    const seen = settings.seenWeek || ''
    if (weekday(today) === 0 && new Date().getHours() >= 18 && seen < mon && today >= settings.challengeStart) setWeek(mon)
    else if (seen < prev && weekStats(days, settings, prev, today).days === 7 && prev >= mondayOf(settings.challengeStart)) setWeek(prev)
  }, [today]) // eslint-disable-line react-hooks/exhaustive-deps

  const screens = {
    today: <Today onOpenPlan={openPlan} onStart={setPlayer} goTo={go} />,
    training: <Training focusKey={planKey} onStart={setPlayer} />,
    dojang: <Dojang />,
    progress: <Progress />,
    profile: <Profile />,
  }
  return (
    <div className="mx-auto min-h-dvh max-w-md">
      {sync === 'local' && <div className="bg-[#FFF1D6] px-4 py-1.5 text-center text-[11px] font-black text-[#B07400]">Modo local · configura la nube para guardar tus datos</div>}
      <main className="px-4 pb-32">
        <TopBar go={go} />
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <ErrorBoundary key={tab}>{screens[tab]}</ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </main>
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3">
        <div className="flex rounded-[26px] border-2 border-b-4 border-line bg-white p-1.5 shadow-lg">
          {TABS.map((t) => {
            const active = tab === t.id
            const Icon = t.icon
            return (
              <button key={t.id} onClick={() => go(t.id)} className="relative flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-1.5">
                {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[20px]" style={{ background: `${t.color}18` }} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2.8 : 2.2} color={active ? t.color : '#A3A8B8'} />
                  {t.id === 'today' && pendingToday.length > 0 && (
                    <motion.span key={pendingToday.length} initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-hong px-1 text-[9px] font-black text-white">
                      {pendingToday.length}
                    </motion.span>
                  )}
                </span>
                <span className="relative text-[10px] font-black" style={{ color: active ? t.color : '#A3A8B8' }}>{t.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
      <AnimatePresence>{player && <Player key={player} dateKey={player} onClose={() => setPlayer(null)} />}</AnimatePresence>
      <LevelUp open={leveled} level={stats.level} onClose={() => updateSettings((s) => { s.seenLevel = stats.level.level })} />
      <WeeklySummary open={!!week && !leveled} monday={week} onClose={() => { updateSettings((s) => { s.seenWeek = week }); setWeek(null) }} />
    </div>
  )
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Tiger mood="happy" size={120} />
    </div>
  )
}

function MainApp() {
  const [session, setSession] = useState(hasCloud ? undefined : null)
  useEffect(() => {
    if (!hasCloud) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <Splash />
  if (hasCloud && !session) return <Login />
  return (
    <StoreProvider key={session?.user?.id || 'local'} session={session}>
      <Shell />
    </StoreProvider>
  )
}

export default function App() {
  return <ToastProvider>{new URLSearchParams(location.search).has('gallery') ? <Gallery /> : <MainApp />}</ToastProvider>
}
