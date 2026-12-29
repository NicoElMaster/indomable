// Camino al cinturón negro: lo que se evalúa y cómo practicarlo.
// Videos: canal oficial del Kukkiwon (verificados).
export const POOMSAE = [
  { id: 't1', name: 'Taegeuk Il Jang', ko: '태극 1장', meaning: 'Keon · el cielo', yt: 'WhkjRruCBTo', edu: '__4pltpaPJo' },
  { id: 't2', name: 'Taegeuk Ee Jang', ko: '태극 2장', meaning: 'Tae · la alegría', yt: 'tGlrUplKHh8' },
  { id: 't3', name: 'Taegeuk Sam Jang', ko: '태극 3장', meaning: 'Ri · el fuego', yt: 'ksSqKt0UkWo' },
  { id: 't4', name: 'Taegeuk Sa Jang', ko: '태극 4장', meaning: 'Jin · el trueno', yt: 'Lt917gacJho', edu: 'Fc75IxwD5VY' },
  { id: 't5', name: 'Taegeuk Oh Jang', ko: '태극 5장', meaning: 'Seon · el viento', yt: 'VdqNEAHWCBM', edu: '4VPFBUq0v2M' },
  { id: 't6', name: 'Taegeuk Yuk Jang', ko: '태극 6장', meaning: 'Gam · el agua', yt: 'jcBwWo4wN7c' },
  { id: 't7', name: 'Taegeuk Chil Jang', ko: '태극 7장', meaning: 'Gan · la montaña', yt: '6FUM1p6qqhQ' },
  { id: 't8', name: 'Taegeuk Pal Jang', ko: '태극 8장', meaning: 'Gon · la tierra', yt: 'Gr_Je2ZkgkI', edu: 'djVVT-fnZkw' },
  { id: 'koryo', name: 'Koryo', ko: '고려', meaning: 'Primer poomsae de cinturón negro', yt: 'mGa60JDtWmg', optional: true },
]

export const KICKS = [
  { id: 'k-ap', name: 'Ap chagi', es: 'Frontal', emoji: '🦶' },
  { id: 'k-dollyo', name: 'Dollyo chagi', es: 'Circular', emoji: '🌀' },
  { id: 'k-bandal', name: 'Bandal chagi', es: 'Media luna', emoji: '🌙' },
  { id: 'k-yeop', name: 'Yeop chagi', es: 'Lateral', emoji: '➡️' },
  { id: 'k-dwi', name: 'Dwi chagi', es: 'Hacia atrás', emoji: '↩️' },
  { id: 'k-naeryo', name: 'Naeryo chagi', es: 'Descendente', emoji: '⬇️' },
  { id: 'k-huryeo', name: 'Huryeo chagi', es: 'Gancho', emoji: '🪝' },
  { id: 'k-dwihuryeo', name: 'Dwi huryeo chagi', es: 'Gancho giratorio', emoji: '🔄' },
  { id: 'k-tornado', name: 'Momdollyo chagi', es: 'Giro 360°', emoji: '🌪️' },
]

export const COMBAT = [
  { id: 'c-step', name: 'Desplazamientos y distancia', emoji: '👣' },
  { id: 'c-counter', name: 'Contraataques', emoji: '⚔️' },
  { id: 'c-combo', name: 'Combinaciones de patadas', emoji: '⚡' },
  { id: 'c-rounds', name: '3 rounds de 2 min sin parar', emoji: '⏱️' },
  { id: 'c-break', name: 'Rompimiento (gyeokpa)', emoji: '🪵' },
  { id: 'c-split', name: 'Flexibilidad: spagat', emoji: '🧘' },
]

export const MASTERY = ['Nuevo', 'Aprendiendo', 'Lo hago', 'Dominado']

export const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
export const ytEmbed = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`
export const ytSearch = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
