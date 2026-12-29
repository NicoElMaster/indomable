// Cinturones reales (para mostrar el tuyo y el siguiente).
export const BELTS = [
  { id: 'blanco', name: 'Blanco', color: '#F4F4F5' },
  { id: 'amarillo', name: 'Amarillo', color: '#FACC15' },
  { id: 'verde', name: 'Verde', color: '#22C55E' },
  { id: 'azul', name: 'Azul', color: '#3B82F6' },
  { id: 'rojo', name: 'Rojo', color: '#E53935' },
  { id: 'rojo-negra', name: 'Rojo franja negra', color: '#E53935', stripe: '#16161A' },
  { id: 'negro-1', name: 'Negro · 1er Dan', color: '#16161A', bars: 1 },
  { id: 'negro-2', name: 'Negro · 2º Dan', color: '#16161A', bars: 2 },
  { id: 'negro-3', name: 'Negro · 3er Dan', color: '#16161A', bars: 3 },
]
export const beltById = (id) => BELTS.find((b) => b.id === id) || BELTS[5]
export const nextBeltOf = (id) => BELTS[Math.min(BELTS.length - 1, BELTS.findIndex((b) => b.id === id) + 1)] || BELTS[6]
