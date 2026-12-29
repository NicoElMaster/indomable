import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useTransform } from 'motion/react'
import confetti from 'canvas-confetti'
import { BookOpen, Wind, HandHeart, Moon, Salad, PersonStanding, NotebookPen, Sparkles, X } from 'lucide-react'

export const HABIT_ICONS = {
  read: BookOpen,
  meditate: Wind,
  pray: HandHeart,
  sleep: Moon,
  clean: Salad,
  flex: PersonStanding,
  gratitude: NotebookPen,
  custom: Sparkles,
}

export const haptic = (ms = 12) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* sin vibración */
  }
}

export function celebrate(kind = 'small') {
  const colors = ['#ff5a1f', '#ffb020', '#ef4444', '#3b82f6', '#ffffff']
  if (kind === 'big') {
    const end = Date.now() + 1400
    ;(function frame() {
      confetti({ particleCount: 5, angle: 60, spread: 70, origin: { x: 0, y: 0.75 }, colors })
      confetti({ particleCount: 5, angle: 120, spread: 70, origin: { x: 1, y: 0.75 }, colors })
      if (Date.now() < end) requestAnimationFrame(frame)
    })()
  } else {
    confetti({ particleCount: 60, spread: 70, startVelocity: 32, origin: { y: 0.7 }, colors, scalar: 0.9 })
  }
}

export function Card({ className = '', children, ...rest }) {
  return (
    <motion.section
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className={`glass rounded-3xl p-4 ${className}`}
      {...rest}
    >
      {children}
    </motion.section>
  )
}

export function CardHeader({ icon: Icon, color, title, right, subtitle }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      {Icon && (
        <div className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: `${color}22`, color }}>
          <Icon size={18} strokeWidth={2.4} />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-bold leading-tight">{title}</h3>
        {subtitle && <p className="truncate text-xs text-white/50">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function AnimatedNumber({ value, decimals = 0, className = '' }) {
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) => v.toLocaleString('es-CO', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.7, ease: [0.22, 1, 0.36, 1] })
    return c.stop
  }, [value, mv])
  return <motion.span className={`tabular ${className}`}>{text}</motion.span>
}

export function ProgressRing({ value, size = 120, stroke = 10, from = '#ff2d55', to = '#ffb020', track = 'rgb(255 255 255 / 0.08)', children }) {
  const id = useId()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Bar({ value, color = '#ff5a1f', className = 'h-2', over }) {
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <div className={`overflow-hidden rounded-full bg-white/8 ${className}`}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: over ? '#ef4444' : color }}
        initial={{ width: 0 }}
        animate={{ width: `${v * 100}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
      />
    </div>
  )
}

export function Chip({ children, onClick, active, className = '', color }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={(e) => {
        haptic()
        onClick?.(e)
      }}
      className={`rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${
        active ? 'bg-white text-ink-950' : 'bg-white/8 text-white/85 active:bg-white/15'
      } ${className}`}
      style={color && !active ? { background: `${color}1f`, color } : undefined}
    >
      {children}
    </motion.button>
  )
}

export function Button({ children, onClick, variant = 'primary', className = '', disabled, type = 'button' }) {
  const styles = {
    primary: 'bg-gradient-to-r from-[#ff2d55] via-[#ff5a1f] to-[#ffb020] text-white shadow-[0_10px_30px_-10px_rgba(255,90,31,0.7)]',
    blue: 'bg-gradient-to-r from-[#3b82f6] to-[#6366f1] text-white shadow-[0_10px_30px_-10px_rgba(59,130,246,0.7)]',
    ghost: 'bg-white/8 text-white',
    danger: 'bg-red-500/15 text-red-300',
    done: 'bg-emerald-500/15 text-emerald-300',
  }
  return (
    <motion.button
      type={type}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      disabled={disabled}
      onClick={(e) => {
        haptic()
        onClick?.(e)
      }}
      className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold disabled:opacity-40 ${styles[variant]} ${className}`}
    >
      {children}
    </motion.button>
  )
}

export function Switch({ checked, onChange }) {
  return (
    <button
      onClick={() => {
        haptic()
        onChange(!checked)
      }}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-[#ff5a1f]' : 'bg-white/15'}`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-1 size-5 rounded-full bg-white shadow"
        style={{ left: checked ? 26 : 4 }}
      />
    </button>
  )
}

export function Check({ done, color = '#34d399', size = 28 }) {
  return (
    <motion.div
      animate={{ scale: done ? [1, 1.25, 1] : 1, backgroundColor: done ? color : 'rgba(255,255,255,0)' }}
      transition={{ duration: 0.35 }}
      className="grid shrink-0 place-items-center rounded-full border-2"
      style={{ width: size, height: size, borderColor: done ? color : 'rgba(255,255,255,0.22)' }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6}>
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="#08080d"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: done ? 1 : 0 }}
          transition={{ duration: 0.3, delay: done ? 0.1 : 0 }}
        />
      </svg>
    </motion.div>
  )
}

export function Sheet({ open, onClose, title, children, tone = 'default' }) {
  const controls = useDragControls()
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            drag="y"
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className={`pb-safe relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] border-t border-white/10 px-5 pt-3 ${
              tone === 'sos' ? 'bg-gradient-to-b from-[#1a1036] to-ink-950' : 'bg-ink-900'
            }`}
          >
            <div className="touch-none" onPointerDown={(e) => controls.start(e)}>
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" />
            </div>
            <div className="mb-4 flex touch-none items-center justify-between" onPointerDown={(e) => controls.start(e)}>
              <h2 className="text-lg font-extrabold">{title}</h2>
              <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-white/10">
                <X size={16} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ---------- Toasts ----------
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const n = useRef(0)
  const push = useCallback((text, emoji = '🔥') => {
    const id = ++n.current
    setItems((x) => [...x.slice(-2), { id, text, emoji }])
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 2600)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 pt-safe">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="glass flex items-center gap-2 rounded-full bg-ink-800/90 px-4 py-2 text-sm font-semibold"
            >
              <span>{t.emoji}</span>
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}
