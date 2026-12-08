import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { obtenerTemesCurs } from '../../../logic/admin.js'
import { llegirEstat, desarEstat } from '../../../logic/arbreConsola.js'
import { resumTema, textNivells } from '../../../logic/consolaNova.js'
import { pendentsDeRevisar } from '../../../logic/nouTema.js'
import { T } from '../../../textos.js'


// "Contingut" de un curso: sus asignaturas, plegables (se recuerda cuáles
// están abiertas, con el mismo estado que el árbol de la consola antigua), y
// los temas de cada una en una línea.
export default function Contingut() {
  const cursId = Number(useParams().cursId)
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const [oberts, setOberts] = useState(llegirEstat)

  // Si se cambia de curso antes de que llegue la respuesta del anterior, la
  // respuesta vieja se descarta (si no, pisaría la nueva).
  const darrera = useRef(0)
  const carregar = useCallback(async () => {
    const peticio = ++darrera.current
    setEstado({ estado: 'carregant' })
    try {
      const curs = await obtenerTemesCurs(cursId)
      if (peticio === darrera.current) setEstado({ estado: 'ok', curs })
    } catch (err) {
      const codis = { sessio_requerida: 'sense-sessio', curs_no_trobat: 'no-trobat' }
      if (peticio === darrera.current) setEstado({ estado: codis[err.codigo] ?? 'error' })
    }
  }, [cursId])

  useEffect(() => {
    carregar()
  }, [carregar])

  const alterna = (clau) =>
    setOberts((actual) => {
      const nou = { ...actual, [clau]: !actual[clau] }
      desarEstat(nou)
      return nou
    })

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'no-trobat') return <p>{T.cursNoTrobat}</p>
  if (estado.estado === 'error') {
    return (
      <div className="practica-avis">
        <p>{T.errorCarrega}</p>
        <button onClick={carregar}>{T.reintenta}</button>
      </div>
    )
  }

  const { curs } = estado
  return (
    <section className="contingut-curs" aria-label={T.contingutDe(curs.nom)}>
      {!curs.actiu && <p className="avis-inactiu">{T.cursInactiuAvis}</p>}
      <PendentDeRevisar curs={curs} />
      {curs.assignatures.length === 0 && <p>{T.cursSenseAssignatures}</p>}
      {curs.assignatures.map((a) => {
        const oberta = Boolean(oberts[`a${a.id}`])
        return (
          <article key={a.id} className={`assignatura-temes${a.activa ? '' : ' es-inactiu'}`}>
            <h2>
              <button
                type="button"
                className="assignatura-capcalera"
                aria-expanded={oberta}
                onClick={() => alterna(`a${a.id}`)}
              >
                <span className="plegador-icona" aria-hidden="true">
                  {oberta ? '▾' : '▸'}
                </span>
                <span className="assignatura-nom">
                  {a.icona} {a.nom}
                </span>
                {!a.activa && <span className="etiqueta-inactiu">{T.noPublicada}</span>}
                <span className="compte">{T.nTemes(a.temes.length)}</span>
              </button>
            </h2>
            {oberta && (
              <>
                {a.temes.length > 0 ? (
                  <ul className="llista-temes">
                    {a.temes.map((tema) => (
                      <LiniaTema key={tema.id} tema={tema} cursId={curs.id} />
                    ))}
                  </ul>
                ) : (
                  <p className="camp-ajuda">{T.senseTemes}</p>
                )}
                <Link to={`/profesorat/c/curs/${curs.id}/nou-tema?assignatura=${a.id}`} className="boto-enllac boto-petit">
                  {T.nouTema}
                </Link>
              </>
            )}
          </article>
        )
      })}
    </section>
  )
}

function LiniaTema({ tema, cursId }) {
  const r = resumTema(tema)
  return (
    <li className={r.estat === 'publicat' ? '' : 'es-inactiu'}>
      <Link to={`/profesorat/c/curs/${cursId}/tema/${tema.id}`} className="linia-tema">
        <span className="tema-nom">{tema.nom}</span>
        <span className={`etiqueta-estat estat-${r.estat}`}>{r.estat === 'publicat' ? T.publicat : T.noPublicat}</span>
        {r.esborranys > 0 && <span className="etiqueta-inactiu etiqueta-esborrany">{T.nEsborranys(r.esborranys)}</span>}
        <span className="tema-que">{r.preguntes === null ? T.generat : T.nPreguntes(r.preguntes)}</span>
        {r.nivells && <span className="tema-nivells">{textNivells(r.nivells)}</span>}
      </Link>
    </li>
  )
}

// Arriba de la lista: temas sin publicar o con borradores de un agente.
function PendentDeRevisar({ curs }) {
  const pendents = pendentsDeRevisar(curs)
  if (pendents.length === 0) return null
  return (
    <section className="pendent-revisar" aria-label={T.pendentDeRevisar}>
      <h2>{T.pendentDeRevisar}</h2>
      <ul>
        {pendents.map((p) => (
          <li key={p.id}>
            <Link to={`/profesorat/c/curs/${curs.id}/tema/${p.id}${p.esborranys ? '/preguntes?estat=esborranys' : ''}`}>
              {p.assignatura} › {p.tema}
            </Link>
            {' · '}
            {[
              p.noPublicat && T.noPublicat,
              p.esborranys > 0 && T.nEsborranysDe(p.esborranys, p.autors),
            ]
              .filter(Boolean)
              .join(' · ')}
          </li>
        ))}
      </ul>
    </section>
  )
}
