import { useState } from 'react'
import { Link } from 'react-router-dom'
import { actualizarEstructura } from '../../../logic/admin.js'
import { T } from '../../../textos.js'

// Pestaña Resum: nombre y descripción (se editan aquí mismo), enlace para los
// alumnos, números y último cambio; si el banco es compartido, con quién.
export default function ResumTema({ tema, onCanvi }) {
  const [nom, setNom] = useState(tema.nom)
  const [descripcio, setDescripcio] = useState(tema.nivells[0].descripcio ?? '')
  const [errores, setErrores] = useState({})
  const [desat, setDesat] = useState(false)
  const [desant, setDesant] = useState(false)

  const canviat = nom !== tema.nom || descripcio !== (tema.nivells[0].descripcio ?? '')

  async function desa(evento) {
    evento.preventDefault()
    setDesant(true)
    setErrores({})
    try {
      await actualizarEstructura('modo', tema.id, { nombre: nom, descripcio: descripcio.trim() || null })
      setDesat(true)
      await onCanvi()
    } catch (err) {
      setErrores(err.codigo === 'validacio' ? err.datos.camps : { general: T.errorDesar })
    } finally {
      setDesant(false)
    }
  }

  const apartatsAmbPreguntes = tema.banc?.apartats.filter((a) => a.num !== null && a.preguntes > 0).length ?? 0
  const urlAlumnes = `${window.location.origin}${tema.ruta}`
  return (
    <section className="pestanya resum-tema">
      <form className="form-pregunta" onSubmit={desa}>
        <label>
          {T.campNom}
          <input
            value={nom}
            onChange={(e) => {
              setNom(e.target.value)
              setDesat(false)
            }}
          />
        </label>
        {errores.nombre && <p className="camp-error">{errores.nombre}</p>}
        <label>
          {T.descripcioAlumnes}
          <textarea
            rows={2}
            maxLength={200}
            value={descripcio}
            onChange={(e) => {
              setDescripcio(e.target.value)
              setDesat(false)
            }}
          />
        </label>
        <p className="camp-ajuda">{T.descripcioAlumnesAjuda}</p>
        {errores.descripcio && <p className="camp-error">{errores.descripcio}</p>}
        {errores.general && <p className="camp-error">{errores.general}</p>}
        <div className="form-botons">
          <button type="submit" className="boto-petit" disabled={!canviat || desant}>
            {T.desa}
          </button>
          {desat && !canviat && (
            <span className="avis-desat" role="status">
              {T.desat}
            </span>
          )}
        </div>
      </form>

      <dl className="fitxa-dades">
        <dt>{T.enllacAlumnes}</dt>
        <dd>
          {tema.actiu ? (
            <a href={tema.ruta} target="_blank" rel="noreferrer">
              {urlAlumnes} ↗
            </a>
          ) : (
            <>
              <code>{urlAlumnes}</code> <span className="camp-ajuda">({T.quanEstiguiPublicat})</span>
            </>
          )}
        </dd>
        <dt>{T.contingutTema}</dt>
        <dd>
          {tema.banc
            ? T.preguntesEnApartats(tema.banc.actives, tema.banc.preguntes, apartatsAmbPreguntes)
            : T.exercicisGenerats}
          {tema.banc?.esborranys > 0 && (
            <>
              {' · '}
              <Link to="preguntes">{T.nEsborranysPerPublicar(tema.banc.esborranys)}</Link>
            </>
          )}
        </dd>
        <dt>{T.blocsJugats}</dt>
        <dd>{tema.blocsJugats}</dd>
        <dt>{T.ultimCanvi}</dt>
        <dd>
          {tema.ultimCanvi
            ? `${new Date(tema.ultimCanvi.quan).toLocaleString('ca-ES', { dateStyle: 'medium', timeStyle: 'short' })} · ${tema.ultimCanvi.autor}`
            : T.capCanvi}
        </dd>
        {tema.banc?.altresTemes.length > 0 && (
          <>
            <dt>{T.bancCompartit}</dt>
            <dd>
              {T.tambeLesFaServir}{' '}
              {tema.banc.altresTemes.map((t) => `${t.curs} › ${t.assignatura} › ${t.nom}`).join(', ')}
            </dd>
          </>
        )}
      </dl>
    </section>
  )
}
