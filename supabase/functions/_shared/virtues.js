// Virtud de la semana (principios del taekwondo) y buenas acciones.
import { diffDays, weekday } from './dates.js'

export const VIRTUES = [
  {
    id: 'cortesia', name: 'Cortesía', ko: 'Ye Ui', emoji: '🙇', color: '#1FA2FF',
    idea: 'Respeta a los demás y a ti mismo, dentro y fuera del dojang.',
    daily: [
      'Agradece a tu sabeomnim o a alguien que te enseñó algo esta semana.',
      'Saluda con una sonrisa a todas las personas que veas hoy.',
      'Di “por favor” y “gracias” en cada conversación.',
      'Escucha a alguien sin interrumpir ni mirar el celular.',
      'Haz un cumplido sincero a un compañero de entreno o de trabajo.',
      'Llega 5 minutos antes a todo lo que tengas hoy.',
      'Ordena tu espacio o el dojang sin que te lo pidan.',
    ],
  },
  {
    id: 'integridad', name: 'Integridad', ko: 'Yom Chi', emoji: '⚖️', color: '#3FC46A',
    idea: 'Haz lo correcto aunque nadie te esté viendo.',
    daily: [
      'Revisa tu semana: ¿tus acciones se parecieron a tus valores?',
      'Cumple hoy cada cosa que prometas, por pequeña que sea.',
      'Registra tus datos en la app con total honestidad.',
      'No digas ni una mentira hoy, ni siquiera una “blanca”.',
      'Haz tu entreno completo, aunque nadie te esté mirando.',
      'Devuelve algo que te prestaron o paga algo pendiente.',
      'Admite un error y pide disculpas si hace falta.',
    ],
  },
  {
    id: 'perseverancia', name: 'Perseverancia', ko: 'In Nae', emoji: '🧗', color: '#FF9F1C',
    idea: 'La constancia conquista cualquier meta.',
    daily: [
      'Escribe qué te costó esta semana y cómo lo superaste.',
      'Termina una tarea que llevas días aplazando.',
      'Haz una serie extra en tu ejercicio más difícil.',
      'Practica 10 veces seguidas la técnica que peor te sale.',
      'Estudia 10 minutos más de lo planeado.',
      'Cuando quieras rendirte hoy, cuenta hasta 10 y sigue.',
      'Repite un poomsae completo 3 veces seguidas.',
    ],
  },
  {
    id: 'autocontrol', name: 'Autocontrol', ko: 'Guk Gi', emoji: '🧘', color: '#9B6BFF',
    idea: 'Domina tus impulsos y tu mente.',
    daily: [
      'Medita 10 minutos extra para entrenar tu mente.',
      'Cero azúcar añadida hoy.',
      'Respira 3 veces antes de responder cuando algo te moleste.',
      'Deja el celular en otra habitación mientras estudias.',
      'Come despacio y sin pantallas en al menos una comida.',
      'Di “no” a un antojo o a una compra impulsiva.',
      'Acuéstate a la hora que te propusiste.',
    ],
  },
  {
    id: 'indomable', name: 'Espíritu indomable', ko: 'Baekjul Boolgool', emoji: '🔥', color: '#FF4D4F',
    idea: 'Nunca te rindas, aunque la batalla sea difícil.',
    daily: [
      'Escribe tu meta de junio y por qué no te vas a rendir.',
      'Haz primero lo más difícil del día.',
      'Da el 100 % en el último round o la última serie.',
      'Enfrenta algo que te dé miedo o vergüenza.',
      'Anima a alguien que esté pasando un mal momento.',
      'Si fallas en algo hoy, vuelve a intentarlo enseguida.',
      'Sal de tu zona de confort: prueba una técnica nueva.',
    ],
  },
]

// Semana que arranca el lunes 28 de diciembre de 2026 (semana del día 1 del reto)
const BASE = '2026-12-28'

/** Virtud de la semana y reto del día para una fecha. */
export function virtueOf(key) {
  const week = Math.floor(diffDays(BASE, key) / 7)
  const v = VIRTUES[((week % VIRTUES.length) + VIRTUES.length) % VIRTUES.length]
  return { ...v, challenge: v.daily[weekday(key)] }
}

export const GOOD_DEEDS = [
  'Ayuda en casa sin que te lo pidan: lava los platos o barre.',
  'Llama a tu mamá, papá o abuelos solo para saludar.',
  'Escríbele a un amigo que no ves hace tiempo.',
  'Agradece a alguien por algo específico que hizo por ti.',
  'Invita una fruta o un café a alguien.',
  'Ayuda a un compañero nuevo en el dojang.',
  'Enseña una técnica a alguien que está empezando.',
  'Dona ropa o cosas que ya no usas.',
  'Comparte algo que aprendiste de IA con quien quiera aprender.',
  'Ayuda a alguien con el celular o el computador.',
  'Cede tu puesto o ayuda a alguien con sus bolsas.',
  'Recoge basura que veas en la calle o el parque.',
  'Escucha con atención a alguien que necesite hablar.',
  'Haz un favor sin esperar nada a cambio.',
  'Felicita a alguien por un logro.',
  'Ora por alguien y díselo.',
  'Prepara comida para tu familia.',
  'Perdona a alguien y suelta el rencor.',
  'Pide perdón a quien hayas lastimado.',
  'Visita o llama a alguien que esté enfermo o solo.',
  'Ofrece tu ayuda en la iglesia.',
  'Deja una nota bonita a alguien.',
  'Sé paciente con alguien que normalmente te irrita.',
  'Cómprale a un emprendedor del barrio.',
  'Saluda por su nombre al vigilante, al conductor o al cajero.',
  'Deja una buena reseña a un negocio local que te guste.',
  'Regala o recomienda un libro.',
  'Da tu lugar en la fila a alguien con prisa.',
  'Reconoce en público el esfuerzo de un compañero.',
  'Ayuda a tu familia con un mandado.',
]

export const goodDeedOf = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  const n = Math.floor(Date.UTC(y, m - 1, d) / 864e5)
  return GOOD_DEEDS[(n * 11) % GOOD_DEEDS.length]
}
