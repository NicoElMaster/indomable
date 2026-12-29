import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { House, Dumbbell, ChartLine, Settings as Cog } from 'lucide-react'
import { supabase, hasCloud } from './lib/supabase'
import { StoreProvider, useStore } from './lib/store'
import { ToastProvider, haptic } from './components/ui'
import Flame from './components/Flame'
import Login from './screens/Login'
import Today from './screens/Today'
import Training from './screens/Training'
import Progress from './screens/Progress'
import Settings from './screens/Settings'

const TABS = [
  { id: 'today', label: 'Hoy', icon: House },
  { id: 'training', label: 'Entreno', icon: Dumbbell },
  { id: 'progress', label: 'Progreso', icon: ChartLine },
  { id: 'settings', label: 'Ajustes', icon: Cog },
]

function Shell() {
  const [tab, setTab] = useState('today')
  const [planKey, setPlanKey] = useState(null)
  const { pendingToday, sync } = useStore()
  const go = (id) => {
    haptic()
    setTab(id)
    window.scrollTo({ top: 0 })
  }
  const openPlan = (key) => {
    setPlanKey(key)
    go('training')
  }
  const screens = {
    today: <Today onOpenPlan={openPlan} />,
    training: <Training focusKey={planKey} />,
    progress: <Progress />,
    settings: <Settings />,
  }
  return (
    <div className="mx-auto min-h-dvh max-w-md">
      {sync === 'local' && (
        <div className="bg-amber-400/15 px-4 py-1.5 text-center text-[11px] font-semibold text-amber-200">Modo local · configura la nube para guardar tus datos</div>
      )}
      <main className="pt-safe px-4 pb-32">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            {screens[tab]}
          </motion.div>
        </AnimatePresence>
      </main>
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-4">
        <div className="glass flex rounded-[26px] bg-ink-900/80 p-1.5">
          {TABS.map((t) => {
            const active = tab === t.id
            const Icon = t.icon
            return (
              <button key={t.id} onClick={() => go(t.id)} className="relative flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-2">
                {active && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-[20px] bg-white/10" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative">
                  <Icon size={21} strokeWidth={active ? 2.6 : 2} className={active ? 'text-orange-300' : 'text-white/50'} />
                  {t.id === 'today' && pendingToday.length > 0 && (
                    <motion.span
                      key={pendingToday.length}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#ff2d55] px-1 text-[9px] font-extrabold"
                    >
                      {pendingToday.length}
                    </motion.span>
                  )}
                </span>
                <span className={`relative text-[10px] font-bold ${active ? 'text-white' : 'text-white/45'}`}>{t.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Flame size={90} />
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(hasCloud ? undefined : null)
  useEffect(() => {
    if (!hasCloud) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <ToastProvider>
      {session === undefined ? (
        <Splash />
      ) : hasCloud && !session ? (
        <Login />
      ) : (
        <StoreProvider key={session?.user?.id || 'local'} session={session}>
          <Shell />
        </StoreProvider>
      )}
    </ToastProvider>
  )
}
