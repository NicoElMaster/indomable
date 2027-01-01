import Tiger, { MOODS } from '../mascot/Tiger'
import { SHOP_ITEMS } from '@shared/shop.js'
import { CoachNoteView } from '../components/CoachCard'
import { FoodAiResult } from '../components/food'
import { EnglishResult } from '../components/EnglishPractice'
import { Rich } from './Chat'

const DEMO_COACH = { titulo: 'Semana sólida, cierra mejor', mensaje: 'Cumpliste 6 de 7 entrenos y el peso baja a buen ritmo. El inglés quedó corto el fin de semana: arreglemos eso.', fortalezas: ['6 entrenos', 'NoFap firme', 'Proteína en meta 5 días'], ajustes: [{ area: 'estudio', accion: 'Inglés antes del almuerzo, 15 + 15 min', porque: 'Solo cumpliste 3 de 7 días de inglés.' }, { area: 'sueño', accion: 'Acuéstate a las 10:30 p. m. de lunes a viernes', porque: 'Promediaste 6,4 h y entrenas doble.' }, { area: 'rodilla', accion: 'Isométricos 5 × 45 s antes de cada clase', porque: 'El dolor subió a 4/10 el jueves.' }], foco: 'Dormir 7 h para rendir en doble sesión', alerta: '' }
const DEMO_FOOD = { alimentos: [{ nombre: 'Pechuga a la plancha', porcion: '150 g', calorias: 250, proteina_g: 46, carbohidratos_g: 0, grasa_g: 6 }, { nombre: 'Arroz blanco', porcion: '1 taza', calorias: 205, proteina_g: 4, carbohidratos_g: 45, grasa_g: 0 }, { nombre: 'Ensalada', porcion: '1 plato', calorias: 60, proteina_g: 2, carbohidratos_g: 8, grasa_g: 3 }], calorias: 515, proteina_g: 52, limpio: true, consejo: 'Buen plato: con esto llegas a 110 g de proteína y te quedan 900 kcal para la tarde.', confianza: 'media' }
const DEMO_EN = { sentence: 'I want leverage AI for study more fast', correcta: false, corregida: 'I want to leverage AI to study faster.', explicacion: 'Después de "want" va "to". "More fast" se dice "faster".', alternativa: 'I want to use AI to learn faster.', puntaje: 6, usa_palabra: true }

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
      <h2 className="mt-6 mb-3 text-xl font-black">IA · ejemplos</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="tile p-4"><CoachNoteView note={DEMO_COACH} /></div>
        <div className="tile p-4"><FoodAiResult res={DEMO_FOOD} onAdd={() => {}} onDiscard={() => {}} /></div>
        <div className="tile p-4"><EnglishResult res={DEMO_EN} word={{ w: 'leverage' }} /></div>
        <div className="tile space-y-1 p-4 text-[15px] font-semibold"><Rich text={'¡Vas en **80%** hoy! Te falta:\n- 1 L de agua\n- 20 min de inglés\n\nTermina con el agua antes de la clase de la tarde 💪'} /></div>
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
