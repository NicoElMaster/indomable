// Tienda de Kihap: accesorios que se compran con monedas.
export const SHOP_ITEMS = [
  { id: 'banda', name: 'Banda roja', slot: 'head', price: 60, emoji: '🎗️' },
  { id: 'gafas', name: 'Gafas de sol', slot: 'eyes', price: 90, emoji: '🕶️' },
  { id: 'medalla', name: 'Medalla de oro', slot: 'chest', price: 120, emoji: '🥇' },
  { id: 'banda-taegeuk', name: 'Banda taegeuk', slot: 'head', price: 140, emoji: '☯️' },
  { id: 'peto-azul', name: 'Peto azul (chung)', slot: 'chest', price: 160, emoji: '🟦' },
  { id: 'peto-rojo', name: 'Peto rojo (hong)', slot: 'chest', price: 160, emoji: '🟥' },
  { id: 'casco', name: 'Casco de combate', slot: 'head', price: 220, emoji: '⛑️' },
  { id: 'dobok-negro', name: 'Dobok negro', slot: 'outfit', price: 380, emoji: '🥋' },
  { id: 'aura-fuego', name: 'Aura de fuego', slot: 'aura', price: 450, emoji: '🔥' },
  { id: 'corona', name: 'Corona de campeón', slot: 'head', price: 650, emoji: '👑' },
]

export const itemById = (id) => SHOP_ITEMS.find((i) => i.id === id)
export const coinsSpent = (owned = []) => owned.reduce((a, id) => a + (itemById(id)?.price || 0), 0)
