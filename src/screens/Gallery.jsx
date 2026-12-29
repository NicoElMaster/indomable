import Tiger, { MOODS } from '../mascot/Tiger'
import { SHOP_ITEMS } from '@shared/shop.js'

// Galería de la mascota (abre la app con ?gallery para verla).
export default function Gallery() {
  return (
    <div className="mx-auto max-w-3xl p-4">
      <h1 className="mb-3 text-2xl font-black">Kihap · estados</h1>
      <div className="grid grid-cols-4 gap-3">
        {MOODS.map((m) => (
          <div key={m} className="tile grid place-items-center p-2">
            <Tiger mood={m} size={150} />
            <p className="text-sm font-extrabold">{m}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-6 mb-3 text-xl font-black">Accesorios</h2>
      <div className="grid grid-cols-4 gap-3">
        {SHOP_ITEMS.map((it) => (
          <div key={it.id} className="tile grid place-items-center p-2">
            <Tiger mood="happy" size={150} items={{ [it.slot]: it.id }} />
            <p className="text-sm font-extrabold">{it.name}</p>
          </div>
        ))}
        <div className="tile grid place-items-center p-2">
          <Tiger mood="fire" size={150} belt="negro-1" items={{ head: 'banda', chest: 'medalla', eyes: 'gafas' }} />
          <p className="text-sm font-extrabold">combo + negro</p>
        </div>
      </div>
    </div>
  )
}
