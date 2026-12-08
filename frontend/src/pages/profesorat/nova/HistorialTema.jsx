import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { obtenerHistorialTema, desferCanvi } from '../../../logic/admin.js'
import { descriuCanvi, detallCanvi, nomAutor } from '../../../logic/historial.js'
import { T } from '../../../textos.js'

// Pestaña Historial: los últimos cambios del tema (él, su banco y sus
// preguntas) en catalán, con el detalle de qué cambió y "Desfés" en los que
// se pueden deshacer (el servidor dice cuáles: "potDesfer").
export default function HistorialTema({ tema, onCanvi }) {
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const [confirmant, setConfirmant] = useState(null)
  const [error, setError] = useState(null)
  const [avis, setAvis] = useState(null)

  const carregar = useCallback(async () => {
    try {
      setEstado({ estado: 'ok', canvis: await obtenerHistorialTema(tema.id) })
    } catch (err) {
      setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' })
    }
  }, [tema.id])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'error') return <p>{T.errorCarrega}</p>

  const perId = new Map(estado.canvis.map((c) => [c.id, c]))

  async function desfes(c) {
    setError(null)
    setAvis(null)
    try {
      await desferCanvi(c.id)
      setConfirmant(null)
      setAvis(T.canviDesfet)
      await Promise.all([carregar(), onCanvi()])
    } catch (err) {
      setError(err.datos?.missatge ?? T.errorDesar)
    }
  }

  return (
    <section className="pestanya historial-tema">
      <p className="camp-ajuda">{T.historialAjuda}</p>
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
      {estado.canvis.length === 0 && <p>{T.capCanvi}</p>}
      <ol className="llista-canvis">
        {estado.canvis.map((c) => {
          const detall = detallCanvi(c)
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
    </section>
  )
}
