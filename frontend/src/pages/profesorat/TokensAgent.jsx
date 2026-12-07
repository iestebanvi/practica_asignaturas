import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { obtenerTokens, crearToken, revocarToken } from '../../logic/admin.js'
import { T } from '../../textos.js'

// Tokens de los agentes de IA (servidor MCP): uno por persona. "admin" llega a
// todo; "professor", solo a las asignaturas marcadas. El token solo se ve al
// crearlo (en la BD queda su hash). docs/planes/plan-consola-i-mcp.md §7.3.
export default function TokensAgent({ contenido }) {
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const [nom, setNom] = useState('')
  const [rol, setRol] = useState('professor')
  const [assignatures, setAssignatures] = useState([])
  const [errors, setErrors] = useState(null)
  const [nou, setNou] = useState(null) // { token, fila } recién creado
  const [confirmant, setConfirmant] = useState(null)

  useEffect(() => {
    obtenerTokens()
      .then((tokens) => setEstado({ estado: 'ok', tokens }))
      .catch((err) => setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' }))
  }, [])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'error') return <p>{T.errorCarrega}</p>

  const nomsAssignatures = new Map(
    contenido.cursos.flatMap((c) => c.asignaturas.map((a) => [a.id, `${a.nombre} (${c.nombre})`])),
  )
  const alterna = (id) => setAssignatures((as) => (as.includes(id) ? as.filter((a) => a !== id) : [...as, id]))

  async function crea(evento) {
    evento.preventDefault()
    setErrors(null)
    try {
      const resultat = await crearToken({ nom, rol, assignatures })
      setNou(resultat)
      setEstado((e) => ({ ...e, tokens: [resultat.fila, ...e.tokens] }))
      setNom('')
      setAssignatures([])
    } catch (err) {
      if (err.codigo === 'sessio_requerida') return setEstado({ estado: 'sense-sessio' })
      setErrors(err.codigo === 'validacio' ? err.datos.camps : { general: T.errorDesar })
    }
  }

  async function revoca(token) {
    try {
      const fila = await revocarToken(token.id)
      setEstado((e) => ({ ...e, tokens: e.tokens.map((t) => (t.id === fila.id ? fila : t)) }))
      setConfirmant(null)
    } catch {
      setErrors({ general: T.errorDesar })
    }
  }

  const ordre = `claude mcp add --transport http practica ${window.location.origin}/mcp --header "Authorization: Bearer ${nou?.token ?? ''}"`

  return (
    <article className="fitxa">
      <h2>{T.tokensAgent}</h2>
      <p className="camp-ajuda">{T.ajudaTokens}</p>

      {nou && (
        <div className="token-nou" role="status">
          <p>
            <strong>{T.tokenCreat(nou.fila.nom)}</strong> {T.tokenNomesAra}
          </p>
          <code className="token-valor">{nou.token}</code>
          <p>{T.tokenOrdre}</p>
          <code className="token-valor">{ordre}</code>
          <button className="boto-petit boto-secundari" onClick={() => setNou(null)}>
            {T.tokenFet}
          </button>
        </div>
      )}

      <form className="form-token" onSubmit={crea}>
        <h3>{T.nouToken}</h3>
        <label>
          {T.campNomToken}
          <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder={T.exempleNomToken} />
        </label>
        {errors?.nom && <p className="camp-error">{errors.nom}</p>}
        <fieldset>
          <legend>{T.campRolToken}</legend>
          <label>
            <input type="radio" name="rol" checked={rol === 'professor'} onChange={() => setRol('professor')} /> {T.rolProfessor}
          </label>
          <label>
            <input type="radio" name="rol" checked={rol === 'admin'} onChange={() => setRol('admin')} /> {T.rolAdmin}
          </label>
        </fieldset>
        {rol === 'professor' && (
          <fieldset>
            <legend>{T.campAssignaturesToken}</legend>
            {contenido.cursos.map((c) => (
              <div key={c.id} className="assignatures-curs">
                <strong>{c.nombre}</strong>
                {c.asignaturas.map((a) => (
                  <label key={a.id}>
                    <input type="checkbox" checked={assignatures.includes(a.id)} onChange={() => alterna(a.id)} /> {a.icono}{' '}
                    {a.nombre}
                  </label>
                ))}
              </div>
            ))}
          </fieldset>
        )}
        {errors?.assignatures && <p className="camp-error">{errors.assignatures}</p>}
        {errors?.rol && <p className="camp-error">{errors.rol}</p>}
        {errors?.general && (
          <p className="camp-error" role="alert">
            {errors.general}
          </p>
        )}
        <button type="submit">{T.creaToken}</button>
      </form>

      <h3>{T.tokensExistents}</h3>
      {estado.tokens.length === 0 ? (
        <p>{T.capToken}</p>
      ) : (
        <div className="taula-desplacable">
          <table className="taula-tokens">
            <thead>
              <tr>
                <th>{T.campNomToken}</th>
                <th>{T.campRolToken}</th>
                <th>{T.ultimUs}</th>
                <th>{T.estat}</th>
                <th>{T.accions}</th>
              </tr>
            </thead>
            <tbody>
              {estado.tokens.map((t) => (
                <tr key={t.id} className={t.revocatEn ? 'es-inactiu' : ''}>
                  <td>{t.nom}</td>
                  <td>
                    {t.rol === 'admin'
                      ? T.rolAdmin
                      : t.assignatures.map((id) => nomsAssignatures.get(id) ?? `#${id}`).join(', ')}
                  </td>
                  <td>{t.ultimUs ? new Date(t.ultimUs).toLocaleString('ca') : T.mai}</td>
                  <td>{t.revocatEn ? <span className="etiqueta-inactiu">{T.revocat}</span> : T.actiu}</td>
                  <td className="accions-fila">
                    {!t.revocatEn &&
                      (confirmant === t.id ? (
                        <>
                          <span>{T.segurRevocar}</span>
                          <button className="boto-petit boto-perill" onClick={() => revoca(t)}>
                            {T.siRevoca}
                          </button>
                          <button className="boto-petit boto-secundari" onClick={() => setConfirmant(null)}>
                            {T.no}
                          </button>
                        </>
                      ) : (
                        <button className="boto-petit boto-perill" onClick={() => setConfirmant(t.id)}>
                          {T.revoca}
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  )
}
