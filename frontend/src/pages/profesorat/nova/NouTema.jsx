import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { obtenerTemesCurs, obtenerParametres, proponerSlug, crearTema, copiarTema } from '../../../logic/admin.js'
import { dadesNouTema } from '../../../logic/nouTema.js'
import { T } from '../../../textos.js'
import TipusNivell from './TipusNivell.jsx'

// Asistente "Nou tema" (C4): nombre y qué se practica; crea el tema en
// borrador y abre su ficha, donde "Següents passos" guía el resto.
const OPCIONS = ['test', 'vocabulari', 'problemes', 'generats', 'copia']

export default function NouTema() {
  const cursId = Number(useParams().cursId)
  const [cerca] = useSearchParams()
  const navigate = useNavigate()
  const [curs, setCurs] = useState(null)
  const [estat, setEstat] = useState('carregant')
  const [assignaturaId, setAssignaturaId] = useState(Number(cerca.get('assignatura')) || null)
  const [nom, setNom] = useState('')
  const [slug, setSlug] = useState('')
  const [slugManual, setSlugManual] = useState(false)
  const [color, setColor] = useState(null)
  const [opcio, setOpcio] = useState(null)
  const [apartatsText, setApartatsText] = useState('')
  const [generats, setGenerats] = useState({ tipus: [], params: {} })
  const [specs, setSpecs] = useState(null)
  const [origen, setOrigen] = useState('')
  const [errores, setErrores] = useState({})
  const [creant, setCreant] = useState(false)

  useEffect(() => {
    obtenerTemesCurs(cursId)
      .then((c) => {
        setCurs(c)
        setEstat('ok')
        setAssignaturaId((id) => (c.assignatures.some((a) => a.id === id) ? id : c.assignatures[0]?.id ?? null))
      })
      .catch((err) => setEstat(err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error'))
  }, [cursId])

  useEffect(() => {
    if (opcio === 'generats' && !specs) obtenerParametres().then(setSpecs).catch(() => setSpecs({}))
  }, [opcio, specs])

  if (estat === 'carregant') return <p>{T.carregant}</p>
  if (estat === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estat === 'error') return <p>{T.errorCarrega}</p>

  const assignatura = curs.assignatures.find((a) => a.id === assignaturaId)
  const colorEfectiu = color ?? assignatura?.color ?? '#4fc3f7'
  const temesPerCopiar = curs.assignatures.filter((a) => a.temes.length)

  async function crea(evento) {
    evento.preventDefault()
    const errs = {}
    if (!opcio) errs.opcio = T.triaQuePractica
    if (opcio === 'generats' && generats.tipus.length === 0) errs.tipus = T.triaAlmenysUnTipus
    if (opcio === 'copia' && !origen) errs.origen = T.triaTemaACopiar
    setErrores(errs)
    if (Object.keys(errs).length) return
    setCreant(true)
    try {
      const tema =
        opcio === 'copia'
          ? await copiarTema(Number(origen), { assignatura_id: assignaturaId, nom, slug })
          : await crearTema(
              dadesNouTema({ opcio, assignaturaId, nom, slug, color: color ?? undefined, tipusGenerats: generats.tipus, apartatsText }),
            )
      navigate(`/profesorat/c/curs/${cursId}/tema/${tema.id}`)
    } catch (err) {
      setErrores(err.codigo === 'validacio' ? err.datos.camps : { general: err.datos?.missatge ?? T.errorDesar })
      setCreant(false)
    }
  }

  return (
    <article className="fitxa fitxa-tema nou-tema">
      <Link to={`/profesorat/c/curs/${cursId}`} className="enllac-tornar">
        ← {T.tornaContingut}
      </Link>
      <h2>{T.nouTemaTitol}</h2>
      <p className="camp-ajuda">{T.nouTemaAjuda}</p>

      <form className="form-pregunta" onSubmit={crea} noValidate>
        <label>
          {T.assignatura}
          <select value={assignaturaId ?? ''} onChange={(e) => setAssignaturaId(Number(e.target.value))}>
            {curs.assignatures.map((a) => (
              <option key={a.id} value={a.id}>
                {a.icona} {a.nom}
              </option>
            ))}
          </select>
        </label>

        <label>
          {T.nomTema}
          <input
            value={nom}
            autoFocus
            placeholder={T.nomTemaPlaceholder}
            onChange={(e) => {
              setNom(e.target.value)
              if (!slugManual) setSlug(proponerSlug(e.target.value))
            }}
          />
        </label>
        {errores.nom && <p className="camp-error">{errores.nom}</p>}

        <details className="mes-opcions" open={Boolean(errores.slug)}>
          <summary>{T.mesOpcions}</summary>
          <label>
            {T.adrecaWeb}
            <input
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value)
                setSlugManual(true)
              }}
            />
          </label>
          <p className="camp-ajuda">
            {curs.slug}/{assignatura?.slug}/<strong>{slug || '…'}</strong>
          </p>
          {errores.slug && <p className="camp-error">{errores.slug}</p>}
          <label>
            {T.campColor}
            <input type="color" value={colorEfectiu} onChange={(e) => setColor(e.target.value)} className="camp-color" />
          </label>
        </details>

        <fieldset className="opcions-tema">
          <legend>{T.quePractica}</legend>
          {OPCIONS.map((o) => (
            <label key={o} className={`targeta-opcio${opcio === o ? ' triada' : ''}`}>
              <input type="radio" name="opcio" value={o} checked={opcio === o} onChange={() => setOpcio(o)} />
              <span className="opcio-nom">{T.opcioTema[o].nom}</span>
              <span className="opcio-exemple">{T.opcioTema[o].exemple}</span>
            </label>
          ))}
        </fieldset>
        {errores.opcio && <p className="camp-error">{errores.opcio}</p>}

        {opcio === 'test' && (
          <label>
            {T.apartatsOpcionals}
            <textarea rows={4} value={apartatsText} placeholder={T.apartatsPlaceholder} onChange={(e) => setApartatsText(e.target.value)} />
            <span className="camp-ajuda">{T.apartatsAjuda}</span>
          </label>
        )}

        {opcio === 'generats' && (
          <div>
            <TipusNivell
              num={1}
              nivell={generats}
              formatBanc={null}
              specs={specs}
              nivelCurs={curs.nivell ?? 'medio'}
              banco={null}
              onCanvi={setGenerats}
            />
            {errores.tipus && <p className="camp-error">{errores.tipus}</p>}
          </div>
        )}

        {opcio === 'copia' && (
          <label>
            {T.temaACopiar}
            <select value={origen} onChange={(e) => setOrigen(e.target.value)}>
              <option value="">—</option>
              {temesPerCopiar.map((a) => (
                <optgroup key={a.id} label={a.nom}>
                  {a.temes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nom}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <span className="camp-ajuda">{T.copiaAjuda2}</span>
            {errores.origen && <span className="camp-error">{errores.origen}</span>}
          </label>
        )}

        {/* El resto de errores (del servidor), juntos al final */}
        {Object.entries(errores)
          .filter(([camp]) => !['nom', 'slug', 'opcio', 'origen'].includes(camp) && !(camp === 'tipus' && opcio === 'generats'))
          .map(([camp, msg]) => (
            <p key={camp} className="camp-error">
              {msg}
            </p>
          ))}
        <div className="form-botons">
          <button type="submit" disabled={creant}>
            {creant ? T.creant : T.creaEsborrany}
          </button>
        </div>
      </form>
    </article>
  )
}
