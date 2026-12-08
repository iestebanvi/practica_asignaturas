import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ordreAgent, seguentsPassos } from '../../../logic/nouTema.js'
import { T } from '../../../textos.js'

const clauProvat = (id) => `consola-provat-${id}`

// "Següents passos" (C4): mientras el tema no está publicado, qué falta, y
// cada paso se marca solo (preguntas, descripción del nivel 1, haberlo
// probado). Incluye la orden para que un agente cree las preguntas.
export default function SeguentsPassos({ tema, base }) {
  const [provat, setProvat] = useState(() => {
    try {
      return localStorage.getItem(clauProvat(tema.id)) === '1'
    } catch {
      return false
    }
  })
  const [agent, setAgent] = useState(false)
  const [copiat, setCopiat] = useState(false)

  if (tema.actiu) return null
  const passos = seguentsPassos(tema, { provat })
  const ordre = ordreAgent(tema)

  const marcaProvat = () => {
    setProvat(true)
    try {
      localStorage.setItem(clauProvat(tema.id), '1')
    } catch {
      // Sin localStorage: se queda sin marcar al recargar.
    }
  }

  async function copia() {
    try {
      await navigator.clipboard.writeText(ordre)
      setCopiat(true)
    } catch {
      setCopiat(false)
    }
  }

  return (
    <section className="seguents-passos" aria-label={T.seguentsPassos}>
      <h3>{T.seguentsPassos}</h3>
      <ol>
        {passos.map(({ pas, fet }) => (
          <li key={pas} className={fet ? 'fet' : ''}>
            <span className="marca" aria-hidden="true">
              {fet ? '✔' : '○'}
            </span>
            <span className="pas-text">
              {pas === 'preguntes' && (
                <>
                  {T.pasPreguntes}{' '}
                  <Link to={`${base}/preguntes`}>{T.escriuOImporta}</Link>
                  {' · '}
                  <button type="button" className="boto-enllac-text" aria-expanded={agent} onClick={() => setAgent((a) => !a)}>
                    {T.queHoFaciUnAgent}
                  </button>
                </>
              )}
              {pas === 'nivells' && (
                <>
                  {T.pasNivells} <Link to={`${base}/nivells`}>{T.anarANivells}</Link>
                </>
              )}
              {pas === 'prova' && (
                <>
                  {T.pasProva}{' '}
                  <Link to={`/profesorat/prova/${tema.id}`} onClick={marcaProvat}>
                    {T.provaTema}
                  </Link>
                </>
              )}
              {pas === 'publica' && T.pasPublica}
            </span>
          </li>
        ))}
      </ol>
      {agent && (
        <div className="ordre-agent">
          <p className="camp-ajuda">{T.ordreAgentAjuda}</p>
          <pre>{ordre}</pre>
          <button type="button" className="boto-petit" onClick={copia}>
            {copiat ? T.copiat : T.copiaOrdre}
          </button>
        </div>
      )}
    </section>
  )
}
