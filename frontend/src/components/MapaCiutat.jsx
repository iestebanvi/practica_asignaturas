import { LLOCS, CARRERS_H, CARRERS_V, AMPLADA, ALTURA, INICI, SEMAFORS, ROTONDA } from '../logic/direccions.js'

// Mapa de la ciudad de "Routes and directions" (SVG). Si llega un recorrido
// (lista de tramos, en orden), lo dibuja en azul desde START hasta el lugar
// "fins" (por defecto, el destino). Una ruta a medias acaba en el cruce donde
// estás, con un trozo de flecha hacia donde vas ("cap").

const X = (x) => 80 + x * 260
const Y = (y) => 70 + (ALTURA - 1 - y) * 180
const CARRER = 28
const SLOTS = [0.2, 0.5, 0.8]
const LLOC = { w: 74, h: 34 }

const extrems = (tram) => {
  const [tipus, coord] = tram.split(':')
  const [x, y] = coord.split(',').map(Number)
  return tipus === 'h' ? [{ x, y }, { x: x + 1, y }] : [{ x, y }, { x, y: y + 1 }]
}

// Centro del rectángulo de un lugar
function posicio(lloc) {
  const [a, b] = extrems(lloc.tram)
  const t = SLOTS[lloc.slot]
  const px = X(a.x) + (X(b.x) - X(a.x)) * t
  const py = Y(a.y) + (Y(b.y) - Y(a.y)) * t
  const despl = lloc.tram[0] === 'h' ? CARRER / 2 + 4 + LLOC.h / 2 : CARRER / 2 + 4 + LLOC.w / 2
  const [dx, dy] = { N: [0, -despl], S: [0, despl], E: [despl, 0], W: [-despl, 0] }[lloc.costat]
  return { cx: px + dx, cy: py + dy, carrer: { x: px, y: py } }
}

// Puntos del recorrido: START, los cruces y el punto de la calle frente al destino
function punts(recorregut, desti, cap) {
  const p = [{ x: X(INICI.x), y: Y(INICI.y) + 62 }]
  let actual = { x: INICI.x, y: INICI.y }
  p.push({ x: X(actual.x), y: Y(actual.y) })
  recorregut.forEach((tram, i) => {
    const [a, b] = extrems(tram)
    const seg = a.x === actual.x && a.y === actual.y ? b : a
    if (i === recorregut.length - 1 && desti) {
      const lloc = LLOCS.find((l) => l.nom === desti)
      p.push(posicio(lloc).carrer)
    } else {
      p.push({ x: X(seg.x), y: Y(seg.y) })
      actual = seg
    }
  })
  if (cap) {
    const [dx, dy] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[cap.rumb]
    p.push({ x: X(cap.x) + dx * 70, y: Y(cap.y) + dy * 55 })
  }
  return p
}

function Etiqueta({ nom, cx, cy, destacat }) {
  const paraules = nom.split(' ')
  const linies = paraules.length > 1 ? [paraules.slice(0, -1).join(' '), paraules.at(-1)] : [nom]
  return (
    <g>
      <rect x={cx - LLOC.w / 2} y={cy - LLOC.h / 2} width={LLOC.w} height={LLOC.h} rx="4" className={`mapa-lloc${destacat ? ' destacat' : ''}`} />
      {linies.map((l, i) => (
        <text key={l} x={cx} y={cy + (i - (linies.length - 1) / 2) * 13 + 4} textAnchor="middle" className="mapa-lloc-text">
          {l}
        </text>
      ))}
    </g>
  )
}

export default function MapaCiutat({ recorregut, desti, fins = desti, cap = null }) {
  const amplada = X(AMPLADA - 1) + 110
  const altura = Y(0) + 100
  const ruta = recorregut ? punts(recorregut, fins, cap) : null
  const [rx, ry] = ROTONDA.split(',').map(Number)
  return (
    <svg
      className="mapa-ciutat"
      viewBox={`0 0 ${amplada} ${altura}`}
      role="img"
      aria-label="Town map"
      data-recorregut={recorregut?.join(' ')}
    >
      <defs>
        <marker id="fletxa-ruta" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="mapa-ruta-fletxa" />
        </marker>
      </defs>
      {/* Calles */}
      {CARRERS_H.map((nom, y) => (
        <g key={nom}>
          <line x1={X(0) - 40} y1={Y(y)} x2={X(AMPLADA - 1) + 40} y2={Y(y)} className="mapa-carrer" strokeWidth={CARRER} />
        </g>
      ))}
      {CARRERS_V.map((nom, x) => (
        <g key={nom}>
          <line x1={X(x)} y1={Y(ALTURA - 1) - 40} x2={X(x)} y2={Y(0) + (x === INICI.x ? 70 : 40)} className="mapa-carrer" strokeWidth={CARRER} />
        </g>
      ))}
      {/* Rotonda y semáforos */}
      <circle cx={X(rx)} cy={Y(ry)} r={24} className="mapa-carrer-fons" />
      <circle cx={X(rx)} cy={Y(ry)} r={10} className="mapa-rotonda" />
      {SEMAFORS.map((k) => {
        const [x, y] = k.split(',').map(Number)
        return (
          <g key={k} transform={`translate(${X(x) + 17} ${Y(y) - 34})`}>
            <rect width="9" height="22" rx="2" className="mapa-semafor" />
            <circle cx="4.5" cy="5" r="2.5" fill="#e53935" />
            <circle cx="4.5" cy="11" r="2.5" fill="#fdd835" />
            <circle cx="4.5" cy="17" r="2.5" fill="#43a047" />
          </g>
        )
      })}
      {/* Lugares */}
      {LLOCS.map((l) => {
        const { cx, cy } = posicio(l)
        return <Etiqueta key={l.nom} nom={l.nom} cx={cx} cy={cy} destacat={l.nom === desti} />
      })}
      {/* START */}
      <text x={X(INICI.x)} y={Y(INICI.y) + 88} textAnchor="middle" className="mapa-start">
        START ↑
      </text>
      {/* Ruta */}
      {ruta && <polyline points={ruta.map((p) => `${p.x},${p.y}`).join(' ')} className="mapa-ruta" markerEnd="url(#fletxa-ruta)" />}
      {/* Nombres de las calles, por encima de la ruta */}
      {CARRERS_H.map((nom, y) => (
        <text key={nom} x={(X(0) + X(1)) / 2} y={Y(y) + 4} textAnchor="middle" className="mapa-carrer-nom">
          {nom.toUpperCase()}
        </text>
      ))}
      {CARRERS_V.map((nom, x) => (
        <text key={nom} x={X(x) + 4} y={(Y(1) + Y(2)) / 2} textAnchor="middle" transform={`rotate(-90 ${X(x) + 4} ${(Y(1) + Y(2)) / 2})`} className="mapa-carrer-nom">
          {nom.toUpperCase()}
        </text>
      ))}
    </svg>
  )
}
