import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  obtenerTemesCurs,
  crearAsignatura,
  actualizarEstructura,
  moverEstructura,
  borrarEstructura,
} from '../../../logic/admin.js'
import { llegirEstat, desarEstat } from '../../../logic/arbreConsola.js'
import { resumTema, textNivells } from '../../../logic/consolaNova.js'
import { pendentsDeRevisar } from '../../../logic/nouTema.js'
import { T } from '../../../textos.js'
import FormEstructura from '../FormEstructura.jsx'
import AccionsElement from '../AccionsElement.jsx'

// "Contingut" de un curso: sus asignaturas, plegables (se recuerda cuáles
// están abiertas, con el mismo estado que el árbol de la consola antigua), y
// los temas de cada una en una línea. Desde C5a también se crean, editan,
// ordenan y borran las asignaturas, y se ordenan sus temas ("Ordena").
export default function Contingut() {
  const cursId = Number(useParams().cursId)
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const [oberts, setOberts] = useState(llegirEstat)
  const [creant, setCreant] = useState(false)

  // Si se cambia de curso antes de que llegue la respuesta del anterior, la
  // respuesta vieja se descarta (si no, pisaría la nueva).
  const darrera = useRef(0)
  // En silencio (después de un cambio) no se vacía la lista mientras llega.
  const carregar = useCallback(async ({ silenci = false } = {}) => {
    const peticio = ++darrera.current
    if (!silenci) setEstado({ estado: 'carregant' })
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

  useEffect(() => setCreant(false), [cursId])

  const recarrega = () => carregar({ silenci: true })

  const obre = (clau, obert) =>
    setOberts((actual) => {
      const nou = { ...actual, [clau]: obert ?? !actual[clau] }
      desarEstat(nou)
      return nou
    })
  const alterna = (clau) => obre(clau)

  async function creaAssignatura(datos) {
    const nova = await crearAsignatura(cursId, datos)
    obre(`a${nova.id}`, true)
    setCreant(false)
    await recarrega()
  }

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
      {curs.assignatures.map((a, i) => {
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
              <CosAssignatura
                key={a.id}
                curs={curs}
                assignatura={a}
                primera={i === 0}
                darrera={i === curs.assignatures.length - 1}
                onCanvi={recarrega}
              />
            )}
          </article>
        )
      })}
      {creant ? (
        <div className="assignatura-temes nova-assignatura">
          <h2>{T.novaAssignaturaTitol}</h2>
          <FormEstructura tipo="asignatura" creando onDesa={creaAssignatura} onCancela={() => setCreant(false)} />
        </div>
      ) : (
        <button type="button" className="boto-petit boto-secundari boto-nova-assignatura" onClick={() => setCreant(true)}>
          {T.novaAssignatura}
        </button>
      )}
    </section>
  )
}

// Dentro de una asignatura abierta: sus temas y, debajo, "+ Nou tema",
// "Ordena" (↑↓ en cada tema) y "Edita" (formulario, ↑↓ de la asignatura y
// borrarla si no tiene temas).
function CosAssignatura({ curs, assignatura: a, primera, darrera, onCanvi }) {
  const [mode, setMode] = useState(null) // null | 'ordena' | 'edita'
  const [error, setError] = useState(null)
  const alterna = (m) => setMode((actual) => (actual === m ? null : m))

  async function mouTema(tema, direccio) {
    setError(null)
    try {
      await moverEstructura('modo', tema.id, direccio)
      await onCanvi()
    } catch {
      setError(T.errorDesar)
    }
  }

  async function desa(datos) {
    await actualizarEstructura('asignatura', a.id, datos)
    await onCanvi()
  }

  async function mou(direccio) {
    await moverEstructura('asignatura', a.id, direccio)
    await onCanvi()
  }

  async function esborra() {
    await borrarEstructura('asignatura', a.id)
    await onCanvi()
  }

  const ordenant = mode === 'ordena'
  return (
    <>
      {a.temes.length > 0 ? (
        <ul className={`llista-temes${ordenant ? ' ordenant' : ''}`}>
          {a.temes.map((tema, j) => (
            <LiniaTema key={tema.id} tema={tema} cursId={curs.id}>
              {ordenant && (
                <span className="botons-ordre">
                  <button
                    type="button"
                    className="boto-petit boto-secundari"
                    disabled={j === 0}
                    aria-label={T.pujaTema(tema.nom)}
                    onClick={() => mouTema(tema, 'amunt')}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="boto-petit boto-secundari"
                    disabled={j === a.temes.length - 1}
                    aria-label={T.baixaTema(tema.nom)}
                    onClick={() => mouTema(tema, 'avall')}
                  >
                    ↓
                  </button>
                </span>
              )}
            </LiniaTema>
          ))}
        </ul>
      ) : (
        <p className="camp-ajuda">{T.senseTemes}</p>
      )}
      {error && (
        <p className="camp-error" role="alert">
          {error}
        </p>
      )}
      <div className="accions-assignatura">
        <Link to={`/profesorat/c/curs/${curs.id}/nou-tema?assignatura=${a.id}`} className="boto-enllac boto-petit">
          {T.nouTema}
        </Link>
        {a.temes.length > 1 && (
          <button type="button" className="boto-petit boto-secundari" aria-pressed={ordenant} onClick={() => alterna('ordena')}>
            {ordenant ? T.fetOrdenar : T.ordena}
          </button>
        )}
        <button type="button" className="boto-petit boto-secundari" aria-expanded={mode === 'edita'} onClick={() => alterna('edita')}>
          {T.editaAssignatura}
        </button>
      </div>
      {mode === 'edita' && (
        <div className="edita-assignatura">
          <p className="camp-ajuda">
            {T.adreca}: <code>/{curs.slug}/{a.slug}</code> {T.adrecaFixa}
          </p>
          <FormEstructura
            tipo="asignatura"
            inicial={{ nombre: a.nom, icono: a.icona, color: a.color, activo: a.activa }}
            onDesa={desa}
          />
          <AccionsElement
            nombre={a.nom}
            primero={primera}
            ultimo={darrera}
            vacio={a.temes.length === 0}
            textoEsborra={T.esborraAssignatura}
            textoNoBuit={T.noBuitAssignaturaTemes}
            onMou={mou}
            onEsborra={esborra}
          />
        </div>
      )}
    </>
  )
}

function LiniaTema({ tema, cursId, children }) {
  const r = resumTema(tema)
  return (
    <li className={r.estat === 'publicat' ? '' : 'es-inactiu'}>
      {children}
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
