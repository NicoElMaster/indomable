import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useTransform } from 'motion/react'
import confetti from 'canvas-confetti'
import { BookOpen, Wind, HandHeart, Moon, Salad, PersonStanding, NotebookPen, Sparkles, X, Star, Church, HeartHandshake, PhoneOff, Sunrise, Grid3x3 } from 'lucide-react'
import { play } from '../lib/sound'

export const HABIT_ICONS = { read: BookOpen, meditate: Wind, pray: HandHeart, church: Church, kind: HeartHandshake, nophone: PhoneOff, early: Sunrise, sleep: Moon, clean: Salad, flex: PersonStanding, wordsearch: Grid3x3, gratitude: NotebookPen, custom: Sparkles }
export const HABIT_COLORS = { read: '#B7791F', meditate: '#22B8F0', pray: '#FF6FA5', church: '#8B5CF6', kind: '#F43F5E', nophone: '#0EA5E9', early: '#F59E0B', sleep: '#7C6CF2', clean: '#3FC46A', flex: '#FF7A45', wordsearch: '#6366F1', gratitude: '#C158DC', custom: '#F5B700' }

// Colores principales con su "sombra" para botones 3D.
export const COLORS = {
  red: ['#FF4D4F', '#D93A3C'],
  blue: ['#1FA2FF', '#1482D1'],
  green: ['#3FC46A', '#2E9E53'],
  orange: ['#FF9F1C', '#DB8200'],
  purple: ['#9B6BFF', '#7A4FE0'],
  gold: ['#FFC93C', '#DDA400'],
  pink: ['#FF6FA5', '#DB4D84'],
  aqua: ['#22B8F0', '#1494C7'],
}

export const haptic = (ms = 12) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* sin vibración */
  }
}

export function celebrate(kind = 'small') {
  const colors = ['#FF4D4F', '#1FA2FF', '#FFC93C', '#3FC46A', '#FF9F1C', '#9B6BFF']
  if (kind === 'big') {
    play('perfect')
    const end = Date.now() + 1500
    ;(function frame() {
      confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.75 }, colors })
      confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.75 }, colors })
      if (Date.now() < end) requestAnimationFrame(frame)
    })()
  } else {
    play('goal')
    confetti({ particleCount: 70, spread: 75, startVelocity: 34, origin: { y: 0.72 }, colors, scalar: 0.95 })
  }
}

export function Tile({ className = '', children, as = 'section', ...rest }) {
  const C = as === 'button' ? motion.button : motion.section
  return (
    <C
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      whileTap={as === 'button' ? { scale: 0.97 } : undefined}
      className={`tile p-4 text-left ${className}`}
      {...rest}
    >
      {children}
    </C>
  )
}

export function IconBubble({ icon: Icon, color, size = 40, emoji }) {
  return (
    <div className="grid shrink-0 place-items-center rounded-2xl" style={{ width: size, height: size, background: `${color}1f`, color }}>
      {emoji ? <span style={{ fontSize: size * 0.5 }}>{emoji}</span> : <Icon size={size * 0.48} strokeWidth={2.6} />}
    </div>
  )
}

export function SectionTitle({ children, right }) {
  return (
    <div className="mt-1 mb-2 flex items-center justify-between px-1">
      <h2 className="text-lg font-black">{children}</h2>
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

export function ProgressRing({ value, size = 120, stroke = 10, color = '#FF9F1C', color2, track = '#EEF0F5', children }) {
  const id = useId()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color} />
            <stop offset="1" stopColor={color2 || color} />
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
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Bar({ value, color = '#FF9F1C', className = 'h-3', over, track = '#EEF0F5' }) {
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <div className={`overflow-hidden rounded-full ${className}`} style={{ background: track }}>
      <motion.div
        className="relative h-full rounded-full"
        style={{ background: over ? '#FF4D4F' : color }}
        initial={{ width: 0 }}
        animate={{ width: `${v * 100}%` }}
        transition={{ type: 'spring', stiffness: 110, damping: 20 }}
      >
        <span className="absolute inset-x-2 top-[3px] h-[30%] rounded-full bg-white/35" />
      </motion.div>
    </div>
  )
}

export function Chip({ children, onClick, color = '#8A8FA3', className = '', active }) {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={(e) => {
        e.stopPropagation()
        haptic()
        play('tap')
        onClick?.(e)
      }}
      className={`rounded-full px-3 py-1.5 text-[13px] font-extrabold ${className}`}
      style={active ? { background: color, color: '#fff' } : { background: `${color}1c`, color }}
    >
      {children}
    </motion.button>
  )
}

export function Button({ children, onClick, color = 'red', variant, className = '', disabled, type = 'button', small }) {
  const ghost = variant === 'ghost'
  const [bg, shade] = COLORS[color] || COLORS.red
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={(e) => {
        haptic()
        play('tap')
        onClick?.(e)
      }}
      className={`btn3d flex items-center justify-center gap-2 rounded-2xl font-black tracking-wide uppercase disabled:opacity-40 ${small ? 'px-3 py-2 text-xs' : 'px-4 py-3.5 text-sm'} ${className}`}
      style={ghost ? { background: '#fff', color: '#4B4F63', border: '2px solid #E7E9F0', '--shade': '#E7E9F0' } : { background: bg, color: '#fff', '--shade': shade }}
    >
      {children}
    </button>
  )
}

export function Switch({ checked, onChange }) {
  return (
    <button
      onClick={() => {
        haptic()
        play('tap')
        onChange(!checked)
      }}
      className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
      style={{ background: checked ? '#3FC46A' : '#DADDE6' }}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="absolute top-1 size-5 rounded-full bg-white shadow" style={{ left: checked ? 26 : 4 }} />
    </button>
  )
}

export function Check({ done, color = '#3FC46A', size = 30 }) {
  return (
    <motion.div
      animate={{ scale: done ? [1, 1.25, 1] : 1, backgroundColor: done ? color : '#ffffff' }}
      transition={{ duration: 0.35 }}
      className="grid shrink-0 place-items-center rounded-full border-2"
      style={{ width: size, height: size, borderColor: done ? color : '#DADDE6' }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62}>
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="#fff"
          strokeWidth="3.4"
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

export function Stars({ value = 0, max = 3, onChange, size = 20 }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <motion.button
          key={i}
          whileTap={{ scale: 0.8 }}
          onClick={(e) => {
            e.stopPropagation()
            haptic()
            play(i + 1 > value ? 'coin' : 'tap')
            onChange?.(value === i + 1 ? i : i + 1)
          }}
        >
          <Star size={size} fill={i < value ? '#FFC93C' : 'none'} stroke={i < value ? '#E0A800' : '#C9CDD8'} strokeWidth={2.2} />
        </motion.button>
      ))}
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl bg-[#EEF0F5] p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => {
            haptic()
            play('tap')
            onChange(o.id)
          }}
          className="relative flex-1 shrink-0 rounded-xl px-3 py-2 text-[13px] font-extrabold whitespace-nowrap"
          style={{ color: value === o.id ? '#2B2D42' : '#8A8FA3' }}
        >
          {value === o.id && <motion.span layoutId={`seg-${options.map((x) => x.id).join('')}`} className="absolute inset-0 rounded-xl bg-white shadow-sm" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, unit = '', format }) {
  const set = (v) => {
    haptic()
    play('tap')
    onChange(Math.round(Math.min(max, Math.max(min, v)) * 100) / 100)
  }
  return (
    <div className="flex items-center gap-2">
      <button onClick={() => set(value - step)} className="grid size-9 place-items-center rounded-xl border-2 border-line bg-white text-lg font-black">
        −
      </button>
      <span className="tabular min-w-16 text-center text-base font-black">
        {format ? format(value) : value.toLocaleString('es-CO')} {unit}
      </span>
      <button onClick={() => set(value + step)} className="grid size-9 place-items-center rounded-xl border-2 border-line bg-white text-lg font-black">
        +
      </button>
    </div>
  )
}

export function Sheet({ open, onClose, title, children, tone }) {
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
          <div className="absolute inset-0 bg-[#1d1f33]/45 backdrop-blur-[2px]" onClick={onClose} />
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
            transition={{ type: 'spring', stiffness: 330, damping: 34 }}
            className="pb-safe relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[30px] px-5 pt-3"
            style={{ background: tone === 'sos' ? 'linear-gradient(180deg,#EFE8FF,#FFFFFF 40%)' : '#FFFFFF' }}
          >
            <div className="touch-none" onPointerDown={(e) => controls.start(e)}>
              <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#DADDE6]" />
            </div>
            <div className="mb-4 flex touch-none items-center justify-between gap-3" onPointerDown={(e) => controls.start(e)}>
              <h2 className="text-xl font-black">{title}</h2>
              <button onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F0F1F6]">
                <X size={18} strokeWidth={3} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Ventana centrada para celebraciones. */
export function Modal({ open, onClose, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[55] grid place-items-center bg-[#1d1f33]/55 p-6 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            initial={{ scale: 0.7, y: 40 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 230, damping: 18 }}
            className="w-full max-w-sm rounded-[32px] bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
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
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex flex-col items-center gap-2 pt-safe">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="flex items-center gap-2 rounded-full border-2 border-line bg-white px-4 py-2 text-sm font-extrabold shadow-lg"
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
