import { AMPLE, ALT, TERRA, PAISOS } from '../logic/mapaMonGeo.js'
import { vista } from '../logic/mapaMon.js'

// Mapa del mundo de Medi (Expedient 1492) (SVG, Natural Earth). Puede llevar puntos (con
// número, o uno solo "destacat" sin número) y una ruta dibujada con flecha.
// Nunca escribe nombres: adivinarlos es la pregunta.
export default function MapaMon({ punts = [], ruta = null }) {
  return (
    <svg className="mapa-mon" viewBox={vista(punts, ruta)} role="img" aria-label="Mapa del món">
      <defs>
        <marker id="mapa-mon-fletxa" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" className="mapa-mon-fletxa" />
        </marker>
      </defs>
      <rect width={AMPLE} height={ALT} className="mapa-mon-mar" />
      <path d={TERRA} className="mapa-mon-terra" />
      {Object.entries(PAISOS).map(([id, d]) => (
        <path key={id} d={d} className="mapa-mon-pais" />
      ))}
      {ruta && (
        <polyline
          points={ruta.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
          className="mapa-mon-ruta"
          markerEnd="url(#mapa-mon-fletxa)"
        />
      )}
      {ruta && <circle cx={ruta[0].x} cy={ruta[0].y} r="5" className="mapa-mon-inici" />}
      {punts.map((p, i) =>
        p.destacat ? (
          <g key={i} className="mapa-mon-destacat">
            <circle cx={p.x} cy={p.y} r="18" className="mapa-mon-anella" />
            <circle cx={p.x} cy={p.y} r="7" className="mapa-mon-punt" />
          </g>
        ) : (
          <g key={i} className="mapa-mon-numerat">
            <circle cx={p.x} cy={p.y} r="17" className="mapa-mon-punt" />
            <text x={p.x} y={p.y} className="mapa-mon-numero" textAnchor="middle" dominantBaseline="central">
              {p.numero}
            </text>
          </g>
        ),
      )}
    </svg>
  )
}
