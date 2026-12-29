// Kihap: tigre de taekwondo (mascota original de Indomable).
// SVG puro: las poses van en atributos (sirven para exportar PNG) y las
// animaciones en CSS (.tg-anim en index.css).
import { beltById } from '@shared/belts.js'

const C = {
  fur: '#FF9A2E',
  furDark: '#F07C12',
  stripe: '#3A2416',
  cream: '#FFF3E2',
  ear: '#FFC3A6',
  nose: '#F2667D',
  mouth: '#7A2E2E',
  tongue: '#FF8FA3',
  eye: '#2A1A12',
  blush: '#FF7A8A',
}

// front: brazos delante de la cabeza (cuando van levantados)
const POSES = {
  happy: { armR: 'rotate(-128 132 146)', armRAnim: 'tg-wave', front: true },
  fire: { armR: 'rotate(-138 132 146)', armL: 'rotate(14 68 146)', front: true },
  celebrate: { armL: 'rotate(130 68 146)', armR: 'rotate(-130 132 146)', front: true },
  worried: { armL: 'rotate(-28 68 146)', armR: 'rotate(28 132 146)' },
  sad: { armL: 'rotate(6 68 146)', armR: 'rotate(-6 132 146)' },
  sleep: { armL: 'rotate(4 68 146)', armR: 'rotate(-4 132 146)' },
  kick: {
    armL: 'rotate(72 68 146)',
    armR: 'rotate(-35 132 146)',
    legR: 'rotate(-118 112 186) translate(112 186) scale(1 1.4) translate(-112 -186)',
    kickLeg: true,
    body: 'rotate(-9 100 205)',
  },
  drink: { armR: 'rotate(-124 132 146)', front: true },
}

const FACES = {
  happy: { eyes: 'open', mouth: 'smile' },
  fire: { eyes: 'open', brows: 'determined', mouth: 'grin' },
  celebrate: { eyes: 'joy', mouth: 'grin', extra: 'sparks' },
  worried: { eyes: 'open', brows: 'worried', mouth: 'wobble', extra: 'sweat' },
  sad: { eyes: 'down', brows: 'worried', mouth: 'frown', extra: 'tear' },
  sleep: { eyes: 'closed', mouth: 'o', extra: 'zzz' },
  kick: { eyes: 'open', brows: 'determined', mouth: 'shout' },
  drink: { eyes: 'joy', mouth: 'smile' },
}

function Eyes({ kind }) {
  if (kind === 'closed') {
    return (
      <g stroke={C.eye} strokeWidth="3.6" strokeLinecap="round" fill="none">
        <path d="M65 90 Q76 97 87 90" />
        <path d="M113 90 Q124 97 135 90" />
      </g>
    )
  }
  if (kind === 'joy') {
    return (
      <g stroke={C.eye} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M65 92 Q76 79 87 92" />
        <path d="M113 92 Q124 79 135 92" />
      </g>
    )
  }
  const dy = kind === 'down' ? 3 : 0
  return (
    <g className="tg-eyes">
      <ellipse cx="76" cy="88" rx="12" ry="14" fill="#fff" />
      <ellipse cx="124" cy="88" rx="12" ry="14" fill="#fff" />
      <circle cx="78" cy={89 + dy} r="7.6" fill={C.eye} />
      <circle cx="122" cy={89 + dy} r="7.6" fill={C.eye} />
      <circle cx="81" cy={85 + dy} r="2.7" fill="#fff" />
      <circle cx="125" cy={85 + dy} r="2.7" fill="#fff" />
    </g>
  )
}

function Brows({ kind }) {
  if (!kind) return null
  const d = kind === 'determined' ? ['M63 70 L88 77', 'M137 70 L112 77'] : ['M64 76 L88 69', 'M136 76 L112 69']
  return (
    <g stroke={C.stripe} strokeWidth="5" strokeLinecap="round">
      <path d={d[0]} />
      <path d={d[1]} />
    </g>
  )
}

function Mouth({ kind }) {
  const s = { stroke: C.eye, strokeWidth: 3.2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }
  switch (kind) {
    case 'grin':
      return (
        <g>
          <path d="M84 112 Q100 136 116 112 Z" fill={C.mouth} />
          <path d="M92 124 Q100 131 108 124 Q100 119 92 124 Z" fill={C.tongue} />
          <path d="M88 112 l3 6 l3 -6 Z M106 112 l3 6 l3 -6 Z" fill="#fff" />
        </g>
      )
    case 'shout':
      return (
        <g>
          <ellipse cx="100" cy="120" rx="12" ry="11" fill={C.mouth} />
          <path d="M91 126 Q100 132 109 126 Q100 121 91 126 Z" fill={C.tongue} />
        </g>
      )
    case 'wobble':
      return <path d="M88 120 q4 -4 8 0 t8 0 t8 0" {...s} />
    case 'frown':
      return <path d="M88 123 Q100 112 112 123" {...s} />
    case 'o':
      return <ellipse cx="100" cy="119" rx="4.5" ry="5.5" fill={C.mouth} />
    default:
      return (
        <g {...s}>
          <path d="M100 108 L100 113" />
          <path d="M87 113 Q93.5 121 100 113 Q106.5 121 113 113" />
        </g>
      )
  }
}

function Extra({ kind }) {
  if (kind === 'sweat') return <path className="tg-sweat" d="M156 56 C 162 66 163 72 156 75 C 149 72 150 66 156 56 Z" fill="#8FD3FF" />
  if (kind === 'tear') return <path className="tg-tear" d="M70 102 C 75 110 75 115 70 117 C 65 115 65 110 70 102 Z" fill="#8FD3FF" />
  if (kind === 'zzz') {
    return (
      <g fill="#7A86B6" fontWeight="900" fontFamily="Nunito Variable, sans-serif">
        <text className="tg-zzz" x="150" y="44" fontSize="18">z</text>
        <text className="tg-zzz d1" x="160" y="30" fontSize="14">z</text>
        <text className="tg-zzz d2" x="168" y="18" fontSize="11">z</text>
      </g>
    )
  }
  if (kind === 'sparks') {
    const star = (x, y, r) => `M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`
    return (
      <g fill="#FFC93C">
        <path className="tg-spark" d={star(28, 42, 9)} />
        <path className="tg-spark d1" d={star(176, 34, 8)} />
        <path className="tg-spark d2" d={star(182, 116, 7)} />
        <path className="tg-spark d1" d={star(20, 120, 6)} />
      </g>
    )
  }
  return null
}

function Belt({ b }) {
  const knot = b.color
  return (
    <g>
      <rect x="58" y="170" width="84" height="12" rx="4" fill={b.color} />
      {b.stripe && <rect x="58" y="174.5" width="84" height="3.2" fill={b.stripe} />}
      {b.bars && Array.from({ length: b.bars }).map((_, i) => <rect key={i} x={128 - i * 5} y="171" width="2.6" height="10" fill="#E0B13A" />)}
      <path d="M96 182 L88 200 L96 202 L101 185 Z" fill={knot} />
      <path d="M104 182 L112 200 L104 202 L99 185 Z" fill={knot} />
      {b.stripe && <path d="M93 189 L90.5 195 L93.5 195.8 L96 190 Z M107 189 L109.5 195 L106.5 195.8 L104 190 Z" fill={b.stripe} />}
      <rect x="92.5" y="166.5" width="15" height="18" rx="4.5" fill={knot} />
      <rect x="92.5" y="166.5" width="15" height="18" rx="4.5" fill="#000" opacity=".12" />
      {b.stripe && <rect x="92.5" y="173.5" width="15" height="3.2" fill={b.stripe} />}
    </g>
  )
}

function Arm({ side, transform, anim, sleeve, line }) {
  const left = side === 'L'
  const d = left
    ? 'M70 140 C 56 148 49 165 51 179 L 64 181 C 64 170 68 160 76 153 Z'
    : 'M130 140 C 144 148 151 165 149 179 L 136 181 C 136 170 132 160 124 153 Z'
  return (
    <g transform={transform}>
      <g className={anim}>
        <path d={d} fill={sleeve} stroke={line} strokeWidth="2" strokeLinejoin="round" />
        <circle cx={left ? 57 : 143} cy="184" r="9.5" fill={C.fur} />
        <path d={left ? 'M52 186 q5 3 10 0' : 'M138 186 q5 3 10 0'} stroke={C.furDark} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </g>
  )
}

function Leg({ side, transform, pants, line }) {
  const x = side === 'L' ? 76 : 102
  const fx = side === 'L' ? 86 : 114
  return (
    <g transform={transform}>
      <rect x={x} y="182" width="22" height="30" rx="8" fill={pants} stroke={line} strokeWidth="2" />
      <ellipse cx={fx} cy="214" rx="14" ry="8" fill={C.fur} />
      <path d={`M${fx - 6} 211 v5 M${fx} 210 v6 M${fx + 6} 211 v5`} stroke={C.furDark} strokeWidth="1.8" strokeLinecap="round" />
    </g>
  )
}

function Chest({ item }) {
  if (item === 'medalla') {
    return (
      <g>
        <path d="M89 131 L100 151 L111 131 L106 131 L100 143 L94 131 Z" fill="#E53935" />
        <path d="M94 131 L100 143 L106 131 Z" fill="#1F6FE0" />
        <circle cx="100" cy="155" r="9.5" fill="#FFC93C" stroke="#E0A800" strokeWidth="2.4" />
        <path d="M100 149.5 l1.7 3.6 3.9 .4 -2.9 2.6 .9 3.8 -3.6 -2 -3.6 2 .9 -3.8 -2.9 -2.6 3.9 -.4 Z" fill="#fff" />
      </g>
    )
  }
  if (item === 'peto-azul' || item === 'peto-rojo') {
    const c = item === 'peto-azul' ? '#1F6FE0' : '#E53935'
    return (
      <g>
        <path d="M70 139 C 84 133 116 133 130 139 L 133 173 C 112 180 88 180 67 173 Z" fill={c} />
        <path d="M75 143 C 88 138 112 138 125 143 L 127 169 C 110 175 90 175 73 169 Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
        <circle cx="100" cy="156" r="8" fill="#fff" />
        <path d="M92 156 a8 8 0 0 1 16 0 a4 4 0 0 1 -8 0 a4 4 0 0 0 -8 0 Z" fill={c} />
      </g>
    )
  }
  return null
}

function HeadItem({ item }) {
  if (item === 'banda' || item === 'banda-taegeuk') {
    const c = item === 'banda' ? '#E53935' : '#FFFFFF'
    return (
      <g>
        <path d="M160 74 C 172 70 182 72 189 63 C 188 78 179 85 166 83 Z" fill={item === 'banda' ? '#C62828' : '#E8EBF2'} />
        <path d="M161 80 C 174 85 180 93 182 104 C 172 98 166 93 159 88 Z" fill={item === 'banda' ? '#C62828' : '#E8EBF2'} />
        <path d="M35 71 C 70 52 130 52 165 71 L 163 84 C 128 66 72 66 37 84 Z" fill={c} stroke={item === 'banda' ? 'none' : '#DADFE8'} strokeWidth="1.5" />
        {item === 'banda-taegeuk' && (
          <g>
            <circle cx="100" cy="64" r="6.5" fill="#1F6FE0" />
            <path d="M93.5 64 a6.5 6.5 0 0 1 13 0 a3.25 3.25 0 0 1 -6.5 0 a3.25 3.25 0 0 0 -6.5 0 Z" fill="#E53935" />
          </g>
        )}
      </g>
    )
  }
  if (item === 'casco') {
    return (
      <g>
        <path d="M29 102 C 27 50 60 17 100 17 C 140 17 173 50 171 102 L 171 120 C 166 128 156 128 151 120 L 150 94 C 146 66 126 51 100 51 C 74 51 54 66 50 94 L 49 120 C 44 128 34 128 29 120 Z" fill="#E53935" />
        <path d="M44 70 C 54 40 76 28 100 27" stroke="#fff" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="100" cy="35" r="7" fill="#fff" />
        <path d="M93 35 a7 7 0 0 1 14 0 a3.5 3.5 0 0 1 -7 0 a3.5 3.5 0 0 0 -7 0 Z" fill="#1F6FE0" />
      </g>
    )
  }
  if (item === 'corona') {
    return (
      <g>
        <path d="M70 38 L76 12 L90 28 L100 4 L110 28 L124 12 L130 38 Z" fill="#FFC93C" stroke="#E0A800" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="100" cy="27" r="4" fill="#E53935" />
        <circle cx="83" cy="31" r="3" fill="#1F6FE0" />
        <circle cx="117" cy="31" r="3" fill="#1F6FE0" />
      </g>
    )
  }
  return null
}

function Glasses() {
  return (
    <g>
      <path d="M58 84 L38 79 M142 84 L162 79" stroke="#1C1C24" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="57" y="76" width="37" height="23" rx="9" fill="#1C1C24" />
      <rect x="106" y="76" width="37" height="23" rx="9" fill="#1C1C24" />
      <path d="M94 84 Q100 79 106 84" stroke="#1C1C24" strokeWidth="3.5" fill="none" />
      <path d="M63 82 l12 0 M112 82 l12 0" stroke="#fff" strokeOpacity=".55" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  )
}

function Bottle() {
  return (
    <g>
      <rect x="150" y="86" width="16" height="30" rx="5" fill="#8FD3FF" stroke="#1FA2FF" strokeWidth="2.4" />
      <rect x="153" y="80" width="10" height="7" rx="2" fill="#1FA2FF" />
      <rect x="152" y="98" width="12" height="16" rx="3" fill="#1FA2FF" opacity=".55" />
    </g>
  )
}

function Aura() {
  return (
    <g className="tg-aura">
      <path d="M100 0 C 128 40 186 70 186 140 C 186 196 146 226 100 226 C 54 226 14 196 14 140 C 14 100 34 74 56 56 C 56 86 70 104 92 108 C 80 66 86 30 100 0 Z" fill="#FF9F1C" opacity=".28" />
      <path d="M100 40 C 120 70 160 92 160 146 C 160 186 132 210 100 210 C 68 210 40 186 40 146 C 40 116 60 98 74 88 C 74 110 84 124 100 128 C 92 98 92 66 100 40 Z" fill="#FFC93C" opacity=".35" />
    </g>
  )
}

export default function Tiger({ mood = 'happy', size = 140, belt = 'rojo-negra', items = {}, animated = true, className = '', style }) {
  const b = typeof belt === 'string' ? beltById(belt) : belt
  const pose = POSES[mood] || POSES.happy
  const face = FACES[mood] || FACES.happy
  const dark = items.outfit === 'dobok-negro'
  const cloth = dark ? '#272733' : '#FFFFFF'
  const line = dark ? '#3D3D4D' : '#D9DEE8'
  const aura = items.aura === 'aura-fuego' || mood === 'fire'
  const arms = (
    <>
      <Arm side="L" transform={pose.armL} anim={pose.armLAnim} sleeve={cloth} line={line} />
      <Arm side="R" transform={pose.armR} anim={pose.armRAnim} sleeve={cloth} line={line} />
    </>
  )
  return (
    <svg
      viewBox="0 0 200 230"
      width={size}
      height={size * 1.15}
      className={`${animated ? 'tg-anim' : ''} tg-${mood} ${className}`}
      style={{ overflow: 'visible', ...style }}
      role="img"
      aria-label="Kihap, tu tigre de taekwondo"
    >
      <ellipse cx="100" cy="222" rx="46" ry="6.5" fill="#000" opacity=".1" />
      <g className="tg-all">
        {aura && <Aura />}
        <g transform={pose.body || undefined}>
          <g className="tg-body">
            <g className="tg-tail">
              <path d="M126 194 C 156 200 176 180 170 154" stroke={C.fur} strokeWidth="13" strokeLinecap="round" fill="none" />
              <path d="M158 191 l5 -9 M169 177 l9 -3 M172 164 l9 1" stroke={C.stripe} strokeWidth="4" strokeLinecap="round" />
              <circle cx="170" cy="153" r="6.8" fill={C.stripe} />
            </g>
            <Leg side="L" transform={pose.legL} pants={cloth} line={line} />
            {!pose.kickLeg && <Leg side="R" transform={pose.legR} pants={cloth} line={line} />}
            <path d="M62 146 C 62 136 80 130 100 130 C 120 130 138 136 138 146 L 142 190 C 122 197 78 197 58 190 Z" fill={cloth} stroke={line} strokeWidth="2" />
            <path d="M88 131 L100 152 L112 131 Z" fill={C.cream} />
            <path d="M86 130 L100 156 L114 130" fill="none" stroke={b.bars ? '#16161A' : line} strokeWidth="3.6" strokeLinejoin="round" />
            <path d="M100 156 L94 190" stroke={line} strokeWidth="2" />
            <Chest item={items.chest} />
            <Belt b={b} />
            {pose.kickLeg && <Leg side="R" transform={pose.legR} pants={cloth} line={line} />}
            {!pose.front && arms}
          </g>
        </g>
        <g className="tg-head">
          <circle cx="52" cy="46" r="20" fill={C.fur} />
          <circle cx="148" cy="46" r="20" fill={C.fur} />
          <circle cx="53" cy="48" r="11" fill={C.ear} />
          <circle cx="147" cy="48" r="11" fill={C.ear} />
          <path d="M38 94 L22 102 L37 108 L27 117 L45 116 Z" fill={C.fur} />
          <path d="M162 94 L178 102 L163 108 L173 117 L155 116 Z" fill={C.fur} />
          <ellipse cx="100" cy="88" rx="66" ry="58" fill={C.fur} />
          <g fill={C.stripe}>
            <path d="M100 31 C 95 40 95 48 100 55 C 105 48 105 40 100 31 Z" />
            <path d="M80 36 C 77 44 79 51 86 55 C 86 47 84 41 80 36 Z" />
            <path d="M120 36 C 123 44 121 51 114 55 C 114 47 116 41 120 36 Z" />
            <path d="M35 79 C 43 79 51 83 55 89 C 47 88 40 86 34 86 Z" />
            <path d="M37 97 C 45 97 51 99 55 103 C 47 103 41 102 37 101 Z" />
            <path d="M165 79 C 157 79 149 83 145 89 C 153 88 160 86 166 86 Z" />
            <path d="M163 97 C 155 97 149 99 145 103 C 153 103 159 102 163 101 Z" />
          </g>
          <ellipse cx="100" cy="111" rx="34" ry="24" fill={C.cream} />
          <ellipse cx="72" cy="78" rx="15" ry="9" fill={C.cream} opacity=".55" />
          <ellipse cx="128" cy="78" rx="15" ry="9" fill={C.cream} opacity=".55" />
          <Eyes kind={face.eyes} />
          <Brows kind={face.brows} />
          <path d="M91 101 Q100 96 109 101 Q105 109 100 110 Q95 109 91 101 Z" fill={C.nose} />
          <Mouth kind={face.mouth} />
          <g fill={C.stripe} opacity=".45">
            <circle cx="84" cy="114" r="1.6" />
            <circle cx="80" cy="109" r="1.6" />
            <circle cx="116" cy="114" r="1.6" />
            <circle cx="120" cy="109" r="1.6" />
          </g>
          <ellipse cx="57" cy="109" rx="9" ry="5" fill={C.blush} opacity=".35" />
          <ellipse cx="143" cy="109" rx="9" ry="5" fill={C.blush} opacity=".35" />
          <HeadItem item={items.head} />
          {items.eyes === 'gafas' && face.eyes !== 'closed' && <Glasses />}
          <Extra kind={face.extra} />
        </g>
        {pose.front && (
          <g transform={pose.body || undefined}>
            {arms}
            {mood === 'drink' && <Bottle />}
          </g>
        )}
      </g>
    </svg>
  )
}

export const MOODS = Object.keys(FACES)
