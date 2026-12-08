import { useState } from 'react'
import { Link } from 'react-router-dom'
import { actualizarEstructura, borrarEstructura, moverEstructura, crearCurso } from '../../../logic/admin.js'
import { T } from '../../../textos.js'
import FormEstructura from '../FormEstructura.jsx'
import AccionsElement from '../AccionsElement.jsx'

// Administració › Cursos: la lista de cursos; "Edita" abre su formulario (el
// de siempre: nombre, icono, color, dificultad, preguntas por bloque,
// mayúsculas, celebración, récords, activo), con ↑↓ y borrar si no tiene
// asignaturas. "+ Nou curs" al final.
export default function AdminCursos({ cursos, onCanvi }) {
  const [editant, setEditant] = useState(null) // id del curso abierto
  const [creant, setCreant] = useState(false)

  async function crea(datos) {
    const nou = await crearCurso(datos)
    setCreant(false)
    setEditant(nou.id)
    await onCanvi()
  }

  return (
    <div className="admin-cursos">
      <h2>{T.seccioAdmin.cursos}</h2>
      <ul className="llista-admin">
        {cursos.map((c, i) => {
          const obert = editant === c.id
          return (
            <li key={c.id}>
              <div className="linia-admin">
                <span className="tema-nom">
                  {c.icono} {c.nombre}
                </span>
                {!c.activo && <span className="etiqueta-inactiu">{T.inactiu}</span>}
                <span className="tema-que">{T.nAssignatures(c.asignaturas.length)}</span>
                <Link to={`/profesorat/c/curs/${c.id}`} className="boto-enllac boto-petit boto-secundari">
                  {T.seccioContingut}
                </Link>
                <button
                  type="button"
                  className="boto-petit boto-secundari"
                  aria-expanded={obert}
                  aria-label={T.editaElCurs(c.nombre)}
                  onClick={() => setEditant(obert ? null : c.id)}
                >
                  {T.edita}
                </button>
              </div>
              {obert && <EditaCurs curs={c} primer={i === 0} darrer={i === cursos.length - 1} onCanvi={onCanvi} onEsborrat={() => setEditant(null)} />}
            </li>
          )
        })}
      </ul>
      {creant ? (
        <div className="pregunta-nova">
          <h3>{T.nouCursTitol}</h3>
          <FormEstructura tipo="curso" creando onDesa={crea} onCancela={() => setCreant(false)} />
        </div>
      ) : (
        <button type="button" className="boto-petit boto-secundari" onClick={() => setCreant(true)}>
          {T.nouCurs}
        </button>
      )}
    </div>
  )
}

function EditaCurs({ curs, primer, darrer, onCanvi, onEsborrat }) {
  async function desa(datos) {
    await actualizarEstructura('curso', curs.id, datos)
    await onCanvi()
  }
  async function mou(direccio) {
    await moverEstructura('curso', curs.id, direccio)
    await onCanvi()
  }
  async function esborra() {
    await borrarEstructura('curso', curs.id)
    onEsborrat()
    await onCanvi()
  }
  return (
    <div className="edita-assignatura">
      <p className="camp-ajuda">
        {T.adreca}: <code>/{curs.slug}</code> {T.adrecaFixa}
      </p>
      <FormEstructura tipo="curso" inicial={curs} onDesa={desa} />
      <AccionsElement
        nombre={curs.nombre}
        primero={primer}
        ultimo={darrer}
        vacio={curs.asignaturas.length === 0}
        textoEsborra={T.esborraCurs}
        textoNoBuit={T.noBuitCurs}
        onMou={mou}
        onEsborra={esborra}
      />
    </div>
  )
}
