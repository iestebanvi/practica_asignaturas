import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useParams } from 'react-router-dom'
import { obtenerTema, publicarTema, despublicarTema } from '../../../logic/admin.js'
import { textNivells } from '../../../logic/consolaNova.js'
import { T } from '../../../textos.js'
import ResumTema from './ResumTema.jsx'
import PreguntesTema from './PreguntesTema.jsx'
import HistorialTema from './HistorialTema.jsx'

const ANTIGA = '/profesorat/consola'

// Ficha de un tema (C2b): cabecera con el estado, "Prova'l" y publicar, y las
// pestañas Resum, Preguntes, Nivells e Historial. Nivells y Avançat se rehacen en C3: de
// momento, un resumen y el enlace a la consola antigua.
export default function FitxaTema() {
  const { cursId, temaId } = useParams()
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const darrera = useRef(0)

  // También tras cada cambio (contadores, último cambio): sin "Carregant…".
  const carregar = useCallback(
    async ({ silenciosa = false } = {}) => {
      const peticio = ++darrera.current
      if (!silenciosa) setEstado({ estado: 'carregant' })
      try {
        const tema = await obtenerTema(temaId)
        if (peticio === darrera.current) setEstado({ estado: 'ok', tema })
      } catch (err) {
        const codis = { sessio_requerida: 'sense-sessio', tema_no_trobat: 'no-trobat' }
        if (peticio === darrera.current) setEstado({ estado: codis[err.codigo] ?? 'error' })
      }
    },
    [temaId],
  )

  useEffect(() => {
    carregar()
  }, [carregar])

  const refresca = useCallback(() => carregar({ silenciosa: true }), [carregar])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'no-trobat') return <p>{T.temaNoTrobat}</p>
  if (estado.estado === 'error') {
    return (
      <div className="practica-avis">
        <p>{T.errorCarrega}</p>
        <button onClick={() => carregar()}>{T.reintenta}</button>
      </div>
    )
  }

  const { tema } = estado
  const base = `/profesorat/c/curs/${cursId}/tema/${tema.id}`
  return (
    <article className="fitxa fitxa-tema">
      <Link to={`/profesorat/c/curs/${cursId}`} className="enllac-tornar">
        ← {T.tornaContingut}
      </Link>
      <CapcaleraTema tema={tema} onCanvi={refresca} />

      <nav className="pestanyes" aria-label={T.pestanyesTema}>
        <NavLink to={base} end>
          {T.pestanyaResum}
        </NavLink>
        {tema.banc && <NavLink to={`${base}/preguntes`}>{T.pestanyaPreguntes(tema.banc.preguntes)}</NavLink>}
        <NavLink to={`${base}/nivells`}>{T.pestanyaNivells}</NavLink>
        <NavLink to={`${base}/historial`}>{T.pestanyaHistorial}</NavLink>
      </nav>

      <Routes>
        <Route index element={<ResumTema tema={tema} onCanvi={refresca} />} />
        {tema.banc && <Route path="preguntes" element={<PreguntesTema tema={tema} onCanvi={refresca} />} />}
        <Route path="nivells" element={<NivellsResum tema={tema} />} />
        <Route path="historial" element={<HistorialTema tema={tema} onCanvi={refresca} />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </article>
  )
}

function CapcaleraTema({ tema, onCanvi }) {
  const [confirmant, setConfirmant] = useState(false)
  const [ocupat, setOcupat] = useState(false)
  const [avisos, setAvisos] = useState([])
  const [error, setError] = useState(null)

  async function canvia(fn) {
    setOcupat(true)
    setError(null)
    try {
      const r = await fn()
      setAvisos(r?.avisos ?? [])
      setConfirmant(false)
      await onCanvi()
    } catch (err) {
      setError(err.datos?.missatge ?? T.errorDesar)
    } finally {
      setOcupat(false)
    }
  }

  const esborranys = tema.banc?.esborranys ?? 0
  return (
    <div className="capcalera-tema">
      <div className="capcalera-tema-titol">
        <p className="camp-ajuda">
          {tema.curs.nom} › {tema.assignatura.nom}
        </p>
        <h2>
          {tema.nom}{' '}
          <span className={`etiqueta-estat estat-${tema.actiu ? 'publicat' : 'no-publicat'}`}>
            {tema.actiu ? T.publicat : T.noPublicat}
          </span>
        </h2>
      </div>
      <div className="capcalera-tema-accions">
        <Link to={`/profesorat/prova/${tema.id}`} className="boto-enllac boto-petit boto-secundari">
          {T.provaTema}
        </Link>
        {confirmant ? (
          <span className="confirmacio" role="group" aria-label={T.publica}>
            <span>{tema.actiu ? T.segurDespublicar : T.segurPublicar(esborranys)}</span>
            <button
              className="boto-petit"
              disabled={ocupat}
              onClick={() => canvia(() => (tema.actiu ? despublicarTema(tema.id) : publicarTema(tema.id)))}
            >
              {tema.actiu ? T.siDespublica : T.siPublica}
            </button>
            <button className="boto-petit boto-secundari" onClick={() => setConfirmant(false)}>
              {T.no}
            </button>
          </span>
        ) : (
          <button className={`boto-petit${tema.actiu ? ' boto-secundari' : ''}`} onClick={() => setConfirmant(true)}>
            {tema.actiu ? T.despublica : T.publica}
          </button>
        )}
      </div>
      {error && (
        <p className="camp-error" role="alert">
          {error}
        </p>
      )}
      {avisos.map((a) => (
        <p key={a} className="avis-inactiu" role="status">
          {a}
        </p>
      ))}
      {tema.actiu && !tema.assignatura.activa && <p className="avis-inactiu">{T.assignaturaNoPublicadaAvis}</p>}
    </div>
  )
}

// C2b: resumen de los niveles; se editan en la consola antigua hasta C3.
function NivellsResum({ tema }) {
  const tancats = tema.nivells.filter((n) => !n.obert).map((n) => n.num)
  return (
    <section className="pestanya">
      {tema.nivells.length > 1 && <p>{textNivells({ total: tema.nivells.length, tancats })}</p>}
      <ol className="llista-nivells">
        {tema.nivells.map((n) => (
          <li key={n.num}>
            <strong>
              {T.nivellN(n.num)}
              {!n.obert && ` (${T.tancat})`}
            </strong>
            {n.descripcio && <span> · {n.descripcio}</span>}
            <span className="camp-ajuda"> · {n.tipus.map((t) => t.nom).join(', ')}</span>
          </li>
        ))}
      </ol>
      <Link to={`${ANTIGA}/mode/${tema.id}`} className="boto-enllac boto-petit boto-secundari" title={T.aLaConsolaAntiga}>
        {T.editaNivellsAntiga} ↗
      </Link>
    </section>
  )
}
