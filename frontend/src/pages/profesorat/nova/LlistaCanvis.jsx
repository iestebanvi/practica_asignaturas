import { useState } from 'react'
import { Link } from 'react-router-dom'
import { desferCanvi } from '../../../logic/admin.js'
import { descriuCanvi, detallCanvi, llocDelCanvi, nomAutor } from '../../../logic/historial.js'
import { T } from '../../../textos.js'

// Lista de cambios en catalán, con el detalle de qué cambió y "Desfés" en los
// que se pueden deshacer (el servidor dice cuáles: "potDesfer"). La usan la
// pestaña Historial del tema y Administració › Historial ("ambLloc": a qué
// tema o curso se refiere cada cambio, con enlace).
export default function LlistaCanvis({ canvis, onDesfet, ambLloc = false }) {
  const [confirmant, setConfirmant] = useState(null)
  const [error, setError] = useState(null)
  const [avis, setAvis] = useState(null)
  const perId = new Map(canvis.map((c) => [c.id, c]))

  async function desfes(c) {
    setError(null)
    setAvis(null)
    try {
      await desferCanvi(c.id)
      setConfirmant(null)
      setAvis(T.canviDesfet)
      await onDesfet()
    } catch (err) {
      setError(err.datos?.missatge ?? T.errorDesar)
    }
  }

  return (
    <>
      {avis && (
        <p className="avis-ok" role="status">
          {avis}
        </p>
      )}
      {error && (
        <p className="camp-error" role="alert">
          {error}
        </p>
      )}
      {canvis.length === 0 && <p>{T.capCanvi}</p>}
      <ol className="llista-canvis">
        {canvis.map((c) => {
          const detall = detallCanvi(c)
          const lloc = ambLloc ? llocDelCanvi(c) : []
          return (
            <li key={c.id} className={c.desfetPer ? 'es-desfet' : ''}>
              <div className="canvi-linia">
                <span className="canvi-quan">
                  {new Date(c.quan).toLocaleString('ca-ES', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
                <span className="canvi-autor">{nomAutor(c.autor)}</span>
                <span className="canvi-que">
                  {descriuCanvi(c, perId)}
                  {c.desfetPer && <span className="etiqueta-inactiu">{T.desfet}</span>}
                </span>
                {c.potDesfer &&
                  (confirmant === c.id ? (
                    <span className="confirmacio">
                      <span>{T.segurDesfer}</span>
                      <button className="boto-petit" onClick={() => desfes(c)}>
                        {T.siDesfes}
                      </button>
                      <button className="boto-petit boto-secundari" onClick={() => setConfirmant(null)}>
                        {T.no}
                      </button>
                    </span>
                  ) : (
                    <button className="boto-petit boto-secundari" onClick={() => setConfirmant(c.id)}>
                      {T.desfes}
                    </button>
                  ))}
              </div>
              {lloc.length > 0 && (
                <p className="canvi-lloc">
                  {lloc.map((l, i) => (
                    <span key={i}>
                      {i > 0 && ' · '}
                      {l.to ? <Link to={l.to}>{l.nom}</Link> : l.nom}
                    </span>
                  ))}
                </p>
              )}
              {detall.length > 0 && (
                <details className="canvi-detall">
                  <summary>{T.veureDetall}</summary>
                  <dl>
                    {detall.map((d) => (
                      <div key={d.camp}>
                        <dt>{d.camp}</dt>
                        <dd>
                          <del>{d.abans}</del> → <ins>{d.despres}</ins>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
