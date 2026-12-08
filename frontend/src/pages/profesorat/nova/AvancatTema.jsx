import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { actualizarEstructura, borrarEstructura } from '../../../logic/admin.js'
import { BLOC_PER_DEFECTE } from '../../../logic/blocs.js'
import { NOMBRES_FORMATOS } from '../../../logic/tiposEjercicio.js'
import { T } from '../../../textos.js'

// Pestaña Avançat (C3b): lo que se toca poco. La dirección (no cambia), el
// color, las preguntas por bloque, el banco y borrar el tema (solo si nadie lo
// ha jugado: borrarlo se llevaría las puntuaciones; si no, despublicar).
export default function AvancatTema({ tema, cursId, onCanvi }) {
  const navigate = useNavigate()
  const [color, setColor] = useState(tema.color)
  const [bloc, setBloc] = useState(tema.preguntesPerBloc ? String(tema.preguntesPerBloc) : '')
  const [errores, setErrores] = useState({})
  const [desat, setDesat] = useState(false)
  const [confirmant, setConfirmant] = useState(false)
  const [errorEsborrar, setErrorEsborrar] = useState(null)

  const blocCurs = tema.curs.bloc ?? BLOC_PER_DEFECTE
  const canviat = color !== tema.color || bloc !== (tema.preguntesPerBloc ? String(tema.preguntesPerBloc) : '')

  async function desa(evento) {
    evento.preventDefault()
    setErrores({})
    try {
      await actualizarEstructura('modo', tema.id, { color, bloc: bloc.trim() === '' ? null : Number(bloc) })
      setDesat(true)
      await onCanvi()
    } catch (err) {
      setErrores(err.codigo === 'validacio' ? err.datos.camps : { general: T.errorDesar })
    }
  }

  async function esborra() {
    setErrorEsborrar(null)
    try {
      await borrarEstructura('modo', tema.id)
      navigate(`/profesorat/c/curs/${cursId}`, { replace: true })
    } catch {
      setErrorEsborrar(T.errorDesar)
    }
  }

  return (
    <section className="pestanya avancat-tema">
      <dl className="fitxa-dades">
        <dt>{T.adrecaWeb}</dt>
        <dd>
          <code>{tema.ruta}</code> <span className="camp-ajuda">({T.adrecaNoCanvia})</span>
        </dd>
        <dt>{T.campBanc}</dt>
        <dd>
          {tema.banc ? (
            <>
              {tema.banc.nom} · {NOMBRES_FORMATOS[tema.banc.format] ?? tema.banc.format}
              {tema.banc.altresTemes.length > 0 && (
                <>
                  {' · '}
                  {T.tambeLesFaServir} {tema.banc.altresTemes.map((t) => `${t.curs} › ${t.assignatura} › ${t.nom}`).join(', ')}
                </>
              )}
            </>
          ) : (
            T.exercicisGenerats
          )}
        </dd>
      </dl>

      <form className="form-pregunta" onSubmit={desa} onChange={() => setDesat(false)}>
        <label>
          {T.campColor}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="camp-color" />
        </label>
        {errores.color && <p className="camp-error">{errores.color}</p>}
        <label>
          {T.campBlocMode}
          <input
            type="number"
            min={5}
            max={100}
            value={bloc}
            placeholder={String(blocCurs)}
            onChange={(e) => setBloc(e.target.value)}
            className="camp-numero"
          />
        </label>
        <p className="camp-ajuda">{T.ajudaBlocMode(blocCurs)}</p>
        {errores.bloc && <p className="camp-error">{errores.bloc}</p>}
        {errores.general && <p className="camp-error">{errores.general}</p>}
        <div className="form-botons">
          <button type="submit" className="boto-petit" disabled={!canviat}>
            {T.desa}
          </button>
          {desat && !canviat && (
            <span className="avis-desat" role="status">
              {T.desat}
            </span>
          )}
        </div>
      </form>

      <div className="zona-perill">
        <h3>{T.esborraTema}</h3>
        {tema.blocsJugats > 0 ? (
          <p>{T.noEsPotEsborrarTema(tema.blocsJugats)}</p>
        ) : confirmant ? (
          <div className="confirmacio">
            <span>{T.segurEsborrarTema(tema.nom)}</span>
            <button className="boto-petit boto-perill" onClick={esborra}>
              {T.siEsborra}
            </button>
            <button className="boto-petit boto-secundari" onClick={() => setConfirmant(false)}>
              {T.no}
            </button>
          </div>
        ) : (
          <>
            <p className="camp-ajuda">{tema.banc ? T.esborraTemaAjudaBanc : T.esborraTemaAjuda}</p>
            <button className="boto-petit boto-perill" onClick={() => setConfirmant(true)}>
              {T.esborraTema}
            </button>
          </>
        )}
        {errorEsborrar && (
          <p className="camp-error" role="alert">
            {errorEsborrar}
          </p>
        )}
      </div>
    </section>
  )
}
