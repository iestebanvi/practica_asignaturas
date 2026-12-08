import { useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import {
  obtenerBancoAdmin,
  crearPregunta,
  actualizarPregunta,
  borrarPregunta,
  publicarTema,
  urlCsvBanco,
} from '../../../logic/admin.js'
import { agruparPreguntes, estatPregunta } from '../../../logic/consolaNova.js'
import { T } from '../../../textos.js'
import FormPregunta from '../FormPregunta.jsx'
import PanelImportar from '../PanelImportar.jsx'
import EditorApartats from '../EditorApartats.jsx'

// Pestaña Preguntes: las del banco del tema agrupadas por apartado
// (plegables), con filtros, y crear, editar, activar/desactivar, publicar los
// borradores de un agente, borrar, importar y descargar el CSV.
export default function PreguntesTema({ tema, onCanvi }) {
  const [estado, setEstado] = useState({ estado: 'carregant' })
  // "?estat=esborranys": se llega desde "Pendent de revisar".
  const [cerca] = useSearchParams()
  const [filtres, setFiltres] = useState(() => ({
    text: '',
    apartat: null,
    estat: ['actives', 'inactives', 'esborranys'].includes(cerca.get('estat')) ? cerca.get('estat') : 'totes',
  }))
  const [oberts, setOberts] = useState(() => new Set())
  const [editant, setEditant] = useState(null) // id de la pregunta, o { nova: apartat }
  const [confirmant, setConfirmant] = useState(null)
  const [important, setImportant] = useState(false)
  const [avis, setAvis] = useState(null)
  const [errorAccio, setErrorAccio] = useState(null)

  const bancId = tema.banc.id
  useEffect(() => {
    let vigent = true
    obtenerBancoAdmin(bancId)
      .then((banco) => vigent && setEstado({ estado: 'ok', banco }))
      .catch((err) => vigent && setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' }))
    return () => {
      vigent = false
    }
  }, [bancId])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'error') return <p>{T.errorCarrega}</p>

  const { banco } = estado
  const grups = agruparPreguntes(banco.preguntas, banco.apartats, filtres)
  const filtrant = Boolean(filtres.text.trim()) || filtres.apartat !== null || filtres.estat !== 'totes'
  const esborranys = banco.preguntas.filter((p) => estatPregunta(p) === 'esborrany')
  const apartatsUsats = [...new Set(banco.preguntas.map((p) => p.tema).filter(Boolean))]
  const numsApartats = [...new Set([...banco.apartats.map((a) => a.num), ...apartatsUsats])].sort((a, b) => a - b)
  const nomApartat = new Map(banco.apartats.map((a) => [a.num, a.nom]))
  // Con un filtro, todo lo que queda se ve abierto; sin filtro, lo que se haya abierto.
  const obert = (num) => filtrant || grups.length === 1 || oberts.has(num)

  const filtre = (camp, valor) => setFiltres((f) => ({ ...f, [camp]: valor }))
  const alterna = (num) =>
    setOberts((s) => {
      const nou = new Set(s)
      if (nou.has(num)) nou.delete(num)
      else nou.add(num)
      return nou
    })

  function canviaPreguntes(transformar) {
    setEstado((e) => ({ ...e, banco: { ...e.banco, preguntas: transformar(e.banco.preguntas) } }))
    onCanvi()
  }

  async function accio(fn) {
    setErrorAccio(null)
    try {
      await fn()
    } catch (err) {
      if (err.codigo === 'sessio_requerida') return setEstado({ estado: 'sense-sessio' })
      setErrorAccio(err.datos?.missatge ?? T.errorDesar)
    }
  }

  const substitueix = (guardada) => canviaPreguntes((ps) => ps.map((p) => (p.id === guardada.id ? guardada : p)))

  async function desaNova(datos) {
    const creada = await crearPregunta(banco.id, datos)
    canviaPreguntes((ps) => [...ps, creada])
    setEditant(null)
    if (creada.tema) setOberts((s) => new Set(s).add(creada.tema))
  }

  async function desaEdicio(pregunta, datos) {
    substitueix(await actualizarPregunta(pregunta.id, datos))
    setEditant(null)
  }

  // Activar un borrador lo publica (el servidor le quita la marca).
  const alternaActiva = (p) => accio(async () => substitueix(await actualizarPregunta(p.id, { activo: !p.activo })))

  const esborra = (p) =>
    accio(async () => {
      await borrarPregunta(p.id)
      canviaPreguntes((ps) => ps.filter((q) => q.id !== p.id))
      setConfirmant(null)
    })

  const publicaEsborranys = () =>
    accio(async () => {
      const r = await publicarTema(tema.id, esborranys.map((p) => p.id))
      setAvis(T.esborranysPublicats(r.preguntesPublicades))
      setEstado({ estado: 'ok', banco: await obtenerBancoAdmin(banco.id) })
      onCanvi()
    })

  async function importat(n) {
    setImportant(false)
    setAvis(T.importades(n))
    setEstado({ estado: 'ok', banco: await obtenerBancoAdmin(banco.id) })
    onCanvi()
  }

  return (
    <section className="pestanya preguntes-tema">
      {tema.banc.altresTemes.length > 0 && (
        <p className="avis-inactiu">
          {T.bancCompartitAvis(tema.banc.altresTemes.map((t) => `${t.assignatura} › ${t.nom}`).join(', '))}
        </p>
      )}

      {esborranys.length > 0 && (
        <div className="avis-esborranys" role="status">
          <span>{T.hiHaEsborranys(esborranys.length)}</span>
          <button className="boto-petit" onClick={() => filtre('estat', 'esborranys')}>
            {T.veuEsborranys}
          </button>
          <button className="boto-petit" onClick={publicaEsborranys}>
            {T.publicaEsborranys(esborranys.length)}
          </button>
        </div>
      )}

      <div className="barra-banc">
        <input
          type="search"
          className="cerca"
          placeholder={T.cerca}
          aria-label={T.cerca}
          value={filtres.text}
          onChange={(e) => filtre('text', e.target.value)}
        />
        {numsApartats.length > 0 && (
          <select
            aria-label={T.filtreApartat}
            value={filtres.apartat ?? ''}
            onChange={(e) => filtre('apartat', e.target.value === '' ? null : Number(e.target.value))}
          >
            <option value="">{T.totsElsApartats}</option>
            {numsApartats.map((n) => (
              <option key={n} value={n}>
                {T.temaN(n, nomApartat.get(n))}
              </option>
            ))}
            <option value="0">{T.senseApartat}</option>
          </select>
        )}
        <select aria-label={T.filtreEstat} value={filtres.estat} onChange={(e) => filtre('estat', e.target.value)}>
          <option value="totes">{T.estatTotes}</option>
          <option value="actives">{T.estatActives}</option>
          <option value="inactives">{T.estatInactives}</option>
          <option value="esborranys">{T.estatEsborranys}</option>
        </select>
      </div>
      <div className="barra-banc">
        {editant?.nova === undefined && (
          <button className="boto-petit" onClick={() => setEditant({ nova: null })}>
            {T.afegeixPregunta}
          </button>
        )}
        {!important && (
          <button className="boto-petit boto-secundari" onClick={() => { setImportant(true); setAvis(null) }}>
            {T.importa}
          </button>
        )}
        <a className="boto-enllac boto-petit boto-secundari" href={urlCsvBanco(banco.id)} download>
          {T.descarregaCsv}
        </a>
      </div>

      {avis && (
        <p className="avis-ok" role="status">
          {avis}
        </p>
      )}
      {important && <PanelImportar banco={banco} onImportat={importat} onTanca={() => setImportant(false)} />}
      {editant?.nova !== undefined && (
        <div className="pregunta-nova">
          <FormPregunta
            formato={banco.formato}
            inicial={editant.nova ? { tema: editant.nova } : undefined}
            onDesa={desaNova}
            onCancela={() => setEditant(null)}
          />
        </div>
      )}
      {errorAccio && (
        <p className="camp-error" role="alert">
          {errorAccio}
        </p>
      )}

      {grups.length === 0 && <p>{banco.preguntas.length === 0 ? T.senseePreguntes : T.cap}</p>}
      {grups.map((g) => (
        <section key={g.num} className="grup-apartat" aria-label={g.num ? T.temaN(g.num, g.nom) : T.senseApartat}>
          <h3>
            <button type="button" className="assignatura-capcalera" aria-expanded={obert(g.num)} onClick={() => alterna(g.num)}>
              <span className="plegador-icona" aria-hidden="true">
                {obert(g.num) ? '▾' : '▸'}
              </span>
              <span className="assignatura-nom">{g.num ? T.temaN(g.num, g.nom) : T.senseApartat}</span>
              <span className="compte">
                {g.preguntes.length === g.total ? g.total : `${g.preguntes.length} / ${g.total}`}
              </span>
            </button>
          </h3>
          {obert(g.num) && (
            <>
              <ul className="llista-preguntes">
                {g.preguntes.map((p) =>
                  editant === p.id ? (
                    <li key={p.id} className="pregunta-editant">
                      <FormPregunta
                        formato={banco.formato}
                        inicial={p}
                        onDesa={(datos) => desaEdicio(p, datos)}
                        onCancela={() => setEditant(null)}
                      />
                    </li>
                  ) : (
                    <Pregunta
                      key={p.id}
                      p={p}
                      confirmant={confirmant === p.id}
                      onEdita={() => setEditant(p.id)}
                      onAlterna={() => alternaActiva(p)}
                      onEsborra={() => setConfirmant(p.id)}
                      onConfirma={() => esborra(p)}
                      onCancela={() => setConfirmant(null)}
                    />
                  ),
                )}
              </ul>
              {g.num > 0 && banco.formato === 'opcio_multiple' && editant?.nova === undefined && (
                <button className="boto-petit boto-secundari" onClick={() => setEditant({ nova: g.num })}>
                  {T.afegeixAAquest}
                </button>
              )}
            </>
          )}
        </section>
      ))}

      {(banco.formato === 'opcio_multiple' || banco.apartats.length > 0) && (
        <EditorApartats
          key={banco.id}
          banco={banco}
          usats={apartatsUsats}
          onDesat={(apartats) => {
            setEstado((e) => ({ ...e, banco: { ...e.banco, apartats } }))
            onCanvi()
          }}
        />
      )}
    </section>
  )
}

function Pregunta({ p, confirmant, onEdita, onAlterna, onEsborra, onConfirma, onCancela }) {
  const estat = estatPregunta(p)
  return (
    <li className={`pregunta-item${estat === 'activa' ? '' : ' es-inactiu'}${estat === 'esborrany' ? ' es-esborrany' : ''}`}>
      <div className="pregunta-text">
        <p className="pregunta-enunciat">{p.enunciado}</p>
        <p className="pregunta-resposta">
          <span className="resposta-correcta">✔ {p.respuesta}</span>
          {p.opciones?.length > 0 && (
            <span className="camp-ajuda"> · {p.opciones.filter((o) => o !== p.respuesta).join(' · ')}</span>
          )}
        </p>
      </div>
      <div className="pregunta-accions">
        {estat === 'esborrany' && (
          <span className="etiqueta-inactiu etiqueta-esborrany" title={T.esborranyTitol}>
            {T.esborrany}
          </span>
        )}
        {estat === 'inactiva' && <span className="etiqueta-inactiu">{T.inactiva}</span>}
        {confirmant ? (
          <>
            <span>{T.segurEsborrar}</span>
            <button className="boto-petit boto-perill" onClick={onConfirma}>
              {T.siEsborra}
            </button>
            <button className="boto-petit boto-secundari" onClick={onCancela}>
              {T.no}
            </button>
          </>
        ) : (
          <>
            <button className="boto-petit" onClick={onEdita}>
              {T.edita}
            </button>
            <button className="boto-petit boto-secundari" onClick={onAlterna}>
              {estat === 'activa' ? T.desactivar : estat === 'esborrany' ? T.publica : T.activar}
            </button>
            <button className="boto-petit boto-perill" onClick={onEsborra}>
              {T.esborra}
            </button>
          </>
        )}
      </div>
    </li>
  )
}
