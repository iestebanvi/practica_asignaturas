import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { T } from '../../textos.js'
import { clausDeRuta, llegirEstat, desarEstat, obertPerDefecte, totesLesClaus } from '../../logic/arbreConsola.js'

const RUTA = '/profesorat/consola'

function Inactiu({ activo }) {
  return activo ? null : <span className="etiqueta-inactiu">{T.inactiu}</span>
}

// Botón ▸/▾ que pliega o despliega un curso o una asignatura.
function Plegador({ obert, nom, onClick }) {
  return (
    <button
      type="button"
      className="plegador"
      aria-expanded={obert}
      aria-label={obert ? T.plega(nom) : T.desplega(nom)}
      onClick={onClick}
    >
      {obert ? '▾' : '▸'}
    </button>
  )
}

// Menú lateral: cursos → assignatures → modes (plegables), i els bancs de
// preguntes. Lo inactivo se muestra igualmente, en gris y marcado.
export default function ArbreConsola({ contenido }) {
  const { pathname } = useLocation()
  const [estat, setEstat] = useState(llegirEstat)

  const canvia = (canvis) =>
    setEstat((actual) => {
      const nou = { ...actual, ...canvis }
      desarEstat(nou)
      return nou
    })

  // Lo que se está viendo se despliega solo (también al llegar por un enlace).
  useEffect(() => {
    const claus = clausDeRuta(contenido, pathname)
    if (claus.length) canvia(Object.fromEntries(claus.map((c) => [c, true])))
  }, [contenido, pathname])

  const obert = (clau, curso) => estat[clau] ?? obertPerDefecte(clau, curso)
  const alterna = (clau, curso) => canvia({ [clau]: !obert(clau, curso) })
  const totes = (valor) => canvia(Object.fromEntries(totesLesClaus(contenido).map((c) => [c, valor])))

  return (
    <nav className="arbre-consola" aria-label="Contingut">
      <div className="arbre-accions">
        <Link to={`${RUTA}/curs/nou`} className="boto-enllac boto-petit">
          {T.nouCurs}
        </Link>
        <button type="button" className="boto-petit boto-secundari" onClick={() => totes(true)}>
          {T.desplegaTot}
        </button>
        <button type="button" className="boto-petit boto-secundari" onClick={() => totes(false)}>
          {T.plegaTot}
        </button>
      </div>
      {contenido.cursos.map((curso) => {
        const cursObert = obert(`c${curso.id}`, curso)
        return (
          <section key={curso.id} className={curso.activo ? '' : 'es-inactiu'}>
            <h2 className="arbre-fila">
              <Plegador obert={cursObert} nom={curso.nombre} onClick={() => alterna(`c${curso.id}`, curso)} />
              <NavLink to={`${RUTA}/curs/${curso.id}`} end>
                {curso.icono} {curso.nombre} <Inactiu activo={curso.activo} />
              </NavLink>
            </h2>
            {cursObert &&
              curso.asignaturas.map((asig) => {
                const asigOberta = obert(`a${asig.id}`)
                return (
                  <div key={asig.id} className={`arbre-assignatura${asig.activo ? '' : ' es-inactiu'}`}>
                    <h3 className="arbre-fila">
                      <Plegador obert={asigOberta} nom={asig.nombre} onClick={() => alterna(`a${asig.id}`)} />
                      <NavLink to={`${RUTA}/assignatura/${asig.id}`}>
                        {asig.icono} {asig.nombre} <Inactiu activo={asig.activo} />
                        <span className="compte" title={T.nModes(asig.modos.length)}>
                          {asig.modos.length}
                        </span>
                      </NavLink>
                    </h3>
                    {asigOberta && (
                      <ul>
                        {asig.modos.map((modo) => (
                          <li key={modo.id} className={modo.activo ? '' : 'es-inactiu'}>
                            <NavLink to={`${RUTA}/mode/${modo.id}`}>
                              <span className="mostra-color" style={{ background: modo.color }} aria-hidden="true" />
                              {modo.nombre} <Inactiu activo={modo.activo} />
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
          </section>
        )
      })}

      <section>
        <h2>
          <NavLink to={`${RUTA}/tokens`}>🔑 {T.tokensAgent}</NavLink>
        </h2>
      </section>

      <section>
        <h2>🗂️ {T.bancs}</h2>
        <Link to={`${RUTA}/banc/nou`} className="boto-enllac boto-petit">
          {T.nouBanc}
        </Link>
        <ul>
          {contenido.bancos.map((banco) => (
            <li key={banco.id}>
              <NavLink to={`${RUTA}/banc/${banco.id}`}>
                {banco.nombre}{' '}
                <span className="compte" title={T.preguntesActives(banco.preguntasActivas, banco.preguntas)}>
                  {banco.preguntasActivas}/{banco.preguntas}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      </section>
    </nav>
  )
}
