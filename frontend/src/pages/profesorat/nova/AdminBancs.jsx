import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { obtenerBancs, borrarBancAmbPreguntes } from '../../../logic/admin.js'
import { NOMBRES_FORMATOS } from '../../../logic/tiposEjercicio.js'
import { T } from '../../../textos.js'

// Administració › Bancs: los bancos se crean solos con el tema (C4); aquí se
// ven los que comparten varios temas (con quién) y los que ya no usa ninguno,
// que se pueden borrar con sus preguntas (decisión 2 de C5). Los de un solo
// tema se gestionan desde ese tema.
export default function AdminBancs() {
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const [confirmant, setConfirmant] = useState(null)
  const [error, setError] = useState(null)
  const [avis, setAvis] = useState(null)

  const carregar = useCallback(async () => {
    try {
      setEstado({ estado: 'ok', bancs: await obtenerBancs() })
    } catch (err) {
      setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' })
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'error') return <p>{T.errorCarrega}</p>

  const sensTema = estado.bancs.filter((b) => b.temes.length === 0)
  const compartits = estado.bancs.filter((b) => b.temes.length > 1)
  const dUnTema = estado.bancs.length - sensTema.length - compartits.length

  async function esborra(b) {
    setError(null)
    setAvis(null)
    try {
      await borrarBancAmbPreguntes(b.id)
      setConfirmant(null)
      setAvis(T.bancEsborrat(b.nom))
      await carregar()
    } catch {
      setError(T.errorDesar)
    }
  }

  const format = (b) => NOMBRES_FORMATOS[b.format] ?? b.format

  return (
    <div className="admin-bancs">
      <h2>{T.seccioAdmin.bancs}</h2>
      <p className="camp-ajuda">{T.bancsAjuda(dUnTema)}</p>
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

      <section aria-label={T.bancsSenseTema}>
        <h3>{T.bancsSenseTema}</h3>
        {sensTema.length === 0 ? (
          <p className="camp-ajuda">{T.capBancSenseTema}</p>
        ) : (
          <ul className="llista-admin">
            {sensTema.map((b) => (
              <li key={b.id}>
                <div className="linia-admin">
                  <span className="tema-nom">{b.nom}</span>
                  <span className="tema-que">
                    {format(b)} · {T.nPreguntes(b.preguntes)}
                  </span>
                  {confirmant === b.id ? (
                    <span className="confirmacio">
                      <span>{T.segurEsborrarBanc(b.nom, b.preguntes)}</span>
                      <button className="boto-petit boto-perill" onClick={() => esborra(b)}>
                        {T.siEsborra}
                      </button>
                      <button className="boto-petit boto-secundari" onClick={() => setConfirmant(null)}>
                        {T.no}
                      </button>
                    </span>
                  ) : (
                    <button className="boto-petit boto-perill" onClick={() => setConfirmant(b.id)}>
                      {T.esborraBancAmbPreguntes(b.preguntes)}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label={T.bancsCompartits}>
        <h3>{T.bancsCompartits}</h3>
        {compartits.length === 0 ? (
          <p className="camp-ajuda">{T.capBancCompartit}</p>
        ) : (
          <ul className="llista-admin">
            {compartits.map((b) => (
              <li key={b.id}>
                <div className="linia-admin">
                  <span className="tema-nom">{b.nom}</span>
                  <span className="tema-que">
                    {format(b)} · {T.nPreguntes(b.preguntes)}
                  </span>
                </div>
                <p className="canvi-lloc">
                  {T.elFanServir}{' '}
                  {b.temes.map((t, i) => (
                    <span key={t.id}>
                      {i > 0 && ' · '}
                      <Link to={`/profesorat/c/curs/${t.cursId}/tema/${t.id}`}>
                        {t.curs} › {t.assignatura} › {t.nom}
                      </Link>
                    </span>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
