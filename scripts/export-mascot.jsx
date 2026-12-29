// Exporta a Kihap como SVG estático (para generar los PNG del widget de Android).
import { renderToStaticMarkup } from 'react-dom/server'
import Tiger from '../src/mascot/Tiger.jsx'

export const render = (mood, belt = 'rojo-negra') =>
  renderToStaticMarkup(<Tiger mood={mood} size={400} belt={belt} animated={false} />).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
