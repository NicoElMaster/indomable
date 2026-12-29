// Sonidos de logro sintetizados con Web Audio (sin archivos).
let ctx = null
let enabled = true

export const setSoundEnabled = (v) => {
  enabled = v !== false
}

function ac() {
  if (!enabled) return null
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  } catch {
    return null
  }
}

// Nota con envolvente suave. t = segundos desde ahora.
function tone(a, freq, t, dur, { type = 'sine', gain = 0.18, glide } = {}) {
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  const start = a.currentTime + t
  o.frequency.setValueAtTime(freq, start)
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(gain, start + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(a.destination)
  o.start(start)
  o.stop(start + dur + 0.02)
}

const N = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G6: 1568 }

const SOUNDS = {
  tap: (a) => tone(a, 900, 0, 0.05, { type: 'triangle', gain: 0.06 }),
  check: (a) => {
    tone(a, N.E5, 0, 0.12, { type: 'triangle', gain: 0.16 })
    tone(a, N.B5, 0.08, 0.2, { type: 'triangle', gain: 0.16 })
  },
  coin: (a) => {
    tone(a, N.B5, 0, 0.07, { type: 'square', gain: 0.06 })
    tone(a, N.E6, 0.06, 0.22, { type: 'square', gain: 0.06 })
  },
  goal: (a) => {
    ;[N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(a, f, i * 0.07, 0.25, { type: 'triangle', gain: 0.14 }))
  },
  level: (a) => {
    ;[N.G5, N.C6, N.E6, N.G6].forEach((f, i) => tone(a, f, i * 0.09, 0.3, { type: 'sine', gain: 0.16 }))
    tone(a, N.C5, 0, 0.6, { type: 'triangle', gain: 0.08 })
  },
  perfect: (a) => {
    const seq = [N.C5, N.E5, N.G5, N.C6, N.G5, N.C6, N.E6]
    seq.forEach((f, i) => tone(a, f, i * 0.085, 0.28, { type: 'triangle', gain: 0.13 }))
    tone(a, N.C5 / 2, 0.42, 0.7, { type: 'sine', gain: 0.12 })
  },
  wrong: (a) => {
    tone(a, 220, 0, 0.18, { type: 'sawtooth', gain: 0.05, glide: 160 })
  },
  timer: (a) => {
    ;[0, 0.22, 0.44].forEach((t) => tone(a, 1320, t, 0.12, { type: 'square', gain: 0.07 }))
  },
  tick: (a) => tone(a, 1500, 0, 0.03, { type: 'square', gain: 0.03 }),
  whoosh: (a) => tone(a, 300, 0, 0.25, { type: 'triangle', gain: 0.05, glide: 1200 }),
}

export function play(name) {
  const a = ac()
  if (!a || !SOUNDS[name]) return
  try {
    SOUNDS[name](a)
  } catch {
    /* ignore */
  }
}
