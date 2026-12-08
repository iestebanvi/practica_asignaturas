import { useState } from 'react'
import { Link } from 'react-router-dom'
import { actualizarEstructura, obtenerBancoAdmin, obtenerParametres } from '../../../logic/admin.js'
import {
  nivellsEditables,
  aCanvisModo,
  tipusAmbApartats,
  apartatsDelNivell,
  ambApartats,
  afegeixNivell,
  treuNivell,
  exempleDelNivell,
  MAX_NIVELLS,
} from '../../../logic/nivellsTema.js'
import { nombreTipo, esTipoDeBanco } from '../../../logic/tiposEjercicio.js'
import { T } from '../../../textos.js'
import { paramsPerDesar } from '../CampsParams.jsx'
import TipusNivell from './TipusNivell.jsx'

// Pestaña Nivells (C3a): un nivel por tarjeta, en lenguaje de alumno: qué
// incluye, si está abierto, qué apartados entran, qué ejercicios salen (con
// un ejemplo) y probarlo. Todo se guarda junto con "Desa" (decisión de C3).
// Debajo, plegadas, las opciones avanzadas: tipos y dificultad (C3b). El padre
// la vuelve a montar (key) cuando cambian los niveles guardados.
export default function NivellsTema({ tema, onCanvi }) {
  const inicials = nivellsEditables(tema)
  const [nivells, setNivells] = useState(inicials)
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)
  const [exemples, setExemples] = useState({}) // num → { tipus, enunciado, respuesta } | 'cap'
  const [banco, setBanco] = useState(null)
  const [specs, setSpecs] = useState(null)

  const canviat = JSON.stringify(nivells) !== JSON.stringify(inicials)
  const apartats = (tema.banc?.apartats ?? []).filter((a) => a.num !== null)

  const canvia = (i, fn) => {
    setNivells((ns) => ns.map((n, j) => (j === i ? fn(n) : n)))
    setError(null)
  }

  // Las preguntas del banco solo hacen falta para los ejemplos: se piden la primera vez.
  async function carregaBanc() {
    if (banco || !tema.banc) return banco
    const b = await obtenerBancoAdmin(tema.banc.id).catch(() => null)
    setBanco(b)
    return b
  }

  async function obreAvancades(evento) {
    if (!evento.currentTarget.open) return
    if (!specs) obtenerParametres().then(setSpecs).catch(() => setSpecs({}))
    carregaBanc()
  }

  async function mostraExemple(i) {
    const b = nivells[i].tipus.some(esTipoDeBanco) ? await carregaBanc() : banco
    const e = exempleDelNivell(nivells[i], { nivelCurs: tema.curs.nivell, banco: b })
    setExemples((ex) => ({ ...ex, [i]: e ?? 'cap' }))
  }

  async function desa() {
    setDesant(true)
    setError(null)
    try {
      // La dificultad se escribe como texto; se convierte al guardar (como en la consola antigua).
      const nets = nivells.map((n) => ({ ...n, params: paramsPerDesar(n.tipus, n.params, specs ?? {}) }))
      await actualizarEstructura('modo', tema.id, aCanvisModo(nets))
      await onCanvi()
    } catch (err) {
      setError(err.codigo === 'validacio' ? Object.values(err.datos.camps).join(' ') : T.errorDesar)
    } finally {
      setDesant(false)
    }
  }

  return (
    <section className="pestanya nivells-tema">
      <div className="graella-nivells">
        {nivells.map((n, i) => {
          const num = i + 1
          const ambApartatsNivell = tema.banc && apartats.length > 0 && tipusAmbApartats(n).length > 0
          const marcats = apartatsDelNivell(n)
          const exemple = exemples[i]
          return (
            <article key={num} className={`targeta-nivell${n.obert ? '' : ' es-tancat'}`} aria-label={T.nivellN(num)}>
              <h3>
                {T.nivellN(num)}
                {!n.obert && <span className="etiqueta-inactiu">{T.tancat}</span>}
              </h3>

              <label className="camp-nivell">
                <span>{T.queInclou}</span>
                <textarea
                  rows={4}
                  maxLength={200}
                  value={n.descripcio}
                  placeholder={T.queIncloPlaceholder}
                  onChange={(e) => canvia(i, (x) => ({ ...x, descripcio: e.target.value }))}
                />
              </label>

              {num === 1 ? (
                <p className="camp-ajuda">{T.nivell1SempreObert}</p>
              ) : (
                <label className="interruptor">
                  <input type="checkbox" checked={n.obert} onChange={(e) => canvia(i, (x) => ({ ...x, obert: e.target.checked }))} />
                  {T.obertAlumnes}
                </label>
              )}

              {ambApartatsNivell && (
                <fieldset className="camp-nivell apartats-nivell">
                  <legend>{T.apartatsNivell}</legend>
                  {apartats.map((a) => (
                    <label key={a.num}>
                      <input
                        type="checkbox"
                        checked={marcats.includes(a.num)}
                        onChange={(e) =>
                          canvia(i, (x) =>
                            ambApartats(x, e.target.checked ? [...marcats, a.num] : marcats.filter((m) => m !== a.num)),
                          )
                        }
                      />
                      {T.temaN(a.num, a.nom)}
                    </label>
                  ))}
                  <p className="camp-ajuda">{marcats.length ? T.nApartatsMarcats(marcats.length) : T.capMarcatTots}</p>
                </fieldset>
              )}

              <div className="camp-nivell">
                <span>{T.exercicis}</span>
                <ul className="tipus-nivell">
                  {n.tipus.map((t) => (
                    <li key={t}>{nombreTipo(t)}</li>
                  ))}
                </ul>
              </div>

              <div className="camp-nivell exemple-nivell">
                {exemple && exemple !== 'cap' && (
                  <p className="exemple" aria-label={T.exemple}>
                    <span>{exemple.enunciado}</span> <span className="resposta-correcta">→ {exemple.respuesta}</span>
                  </p>
                )}
                {exemple === 'cap' && <p className="camp-ajuda">{T.senseExemple}</p>}
                <div className="botons-nivell">
                  <button type="button" className="boto-petit boto-secundari" onClick={() => mostraExemple(i)}>
                    {exemple ? `🔄 ${T.unAltreExemple}` : T.mostraExemple}
                  </button>
                  <Link to={`/profesorat/prova/${tema.id}?nivell=${num}`} className="boto-enllac boto-petit boto-secundari">
                    {T.provaNivell}
                  </Link>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      <div className="botons-nivell">
        {nivells.length < MAX_NIVELLS && (
          <button type="button" className="boto-petit" onClick={() => setNivells(afegeixNivell)}>
            {T.afegeixNivell(nivells.length + 1)}
          </button>
        )}
        {nivells.length > 1 && (
          <button type="button" className="boto-petit boto-perill" onClick={() => setNivells(treuNivell)}>
            {T.treuNivell(nivells.length)}
          </button>
        )}
      </div>

      <details className="opcions-avancades" onToggle={obreAvancades}>
        <summary>{T.opcionsAvancades}</summary>
        <p className="camp-ajuda">{T.opcionsAvancadesAjuda}</p>
        <div className="graella-nivells">
          {nivells.map((n, i) => (
            <TipusNivell
              key={i}
              num={i + 1}
              nivell={n}
              formatBanc={tema.banc?.format ?? null}
              specs={specs}
              nivelCurs={tema.curs.nivell}
              banco={banco}
              onCanvi={(nou) => canvia(i, () => nou)}
            />
          ))}
        </div>
      </details>

      {(canviat || error) && (
        <div className="barra-desar" role="region" aria-label={T.canvisSenseDesar}>
          <span>{T.canvisSenseDesar}</span>
          {error && (
            <span className="camp-error" role="alert">
              {error}
            </span>
          )}
          <button className="boto-petit" disabled={desant || !canviat} onClick={desa}>
            {desant ? T.desant : T.desa}
          </button>
          <button
            className="boto-petit boto-secundari"
            disabled={desant}
            onClick={() => {
              setNivells(inicials)
              setError(null)
            }}
          >
            {T.descarta}
          </button>
        </div>
      )}
    </section>
  )
}
