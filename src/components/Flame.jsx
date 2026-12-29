import { motion } from 'motion/react'

/** Llama animada. `level` 0..1 controla el tamaño/brillo; `lit` la enciende. */
export default function Flame({ size = 64, lit = true, level = 1 }) {
  const s = 0.75 + 0.25 * Math.max(0, Math.min(1, level))
  return (
    <motion.svg
      viewBox="0 0 512 512"
      width={size}
      height={size}
      style={{ filter: lit ? 'drop-shadow(0 0 18px rgba(255,90,31,0.55))' : 'grayscale(1) opacity(0.35)', originY: 1 }}
      animate={lit ? { scaleY: [s, s * 1.06, s * 0.97, s * 1.03, s], scaleX: [s, s * 0.97, s * 1.02, s * 0.98, s], rotate: [0, -1.5, 1, -0.5, 0] } : { scale: 0.85 }}
      transition={lit ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
    >
      <defs>
        <linearGradient id="flame-g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff2d55" />
          <stop offset=".55" stopColor="#ff6a00" />
          <stop offset="1" stopColor="#ffd000" />
        </linearGradient>
      </defs>
      <path d="M256 40c38 72 136 124 136 250 0 84-61 150-136 150s-136-66-136-150c0-60 32-100 64-130 0 48 20 78 52 86-16-76-4-146 20-206z" fill="url(#flame-g)" />
      <motion.path
        d="M256 236c30 40 72 68 72 120 0 44-32 72-72 72s-72-28-72-72c0-38 32-66 72-120z"
        fill="#ffe7a3"
        style={{ originY: 1 }}
        animate={lit ? { scaleY: [1, 0.9, 1.08, 0.95, 1], opacity: [0.95, 0.8, 1, 0.85, 0.95] } : {}}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.svg>
  )
}
