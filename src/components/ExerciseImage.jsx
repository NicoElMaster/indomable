import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Tiger from '../mascot/Tiger'
import { useMascot } from '../mascot/useMascot'

const src = (img, f) => `${import.meta.env.BASE_URL}ex/${img}-${f}.webp`

/** Imagen del ejercicio: alterna posición inicial y final como animación. */
export default function ExerciseImage({ info, size = 64, className = '', rounded = 'rounded-2xl', playing = true }) {
  const { belt, items } = useMascot()
  const frames = info?.frames || [0, 1]
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!playing || frames.length < 2) return
    const id = setInterval(() => setI((x) => (x + 1) % frames.length), 900)
    return () => clearInterval(id)
  }, [playing, frames.length])
  const box = { width: size, height: typeof size === 'number' ? size * 0.75 : undefined }
  if (!info?.img) {
    const kindEmoji = { cardio: '❤️' }
    return (
      <div className={`grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-[#FFF1E0] to-[#E8F5FF] ${rounded} ${className}`} style={box}>
        {info?.tiger ? <Tiger mood={info.tiger} size={(typeof size === 'number' ? size : 300) * 0.62} belt={belt} items={items} animated={playing} /> : <span className="text-3xl">{kindEmoji[info?.kind] || '💪'}</span>}
      </div>
    )
  }
  return (
    <div className={`relative shrink-0 overflow-hidden bg-[#EEF0F5] ${rounded} ${className}`} style={box}>
      <AnimatePresence initial={false}>
        <motion.img
          key={frames[i]}
          src={src(info.img, frames[i])}
          alt={info.name}
          loading="lazy"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
    </div>
  )
}
