import { useState } from 'react'
import { Link } from 'react-router-dom'
import { actualizarEstructura, obtenerBancoAdmin } from '../../../logic/admin.js'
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

const ANTIGA = '/profesorat/consola'

// Pestaña Nivells (C3a): un nivel por tarjeta, en lenguaje de alumno: qué
// incluye, si está abierto, qué apartados entran, qué ejercicios salen (con
// un ejemplo) y probarlo. Todo se guarda junto con "Desa" (decisión de C3).
// El padre la vuelve a montar (key) cuando cambian los niveles guardados.
export default function NivellsTema({ tema, onCanvi }) {
  const inicials = nivellsEditables(tema)
  const [nivells, setNivells] = useState(inicials)
  const [desant, setDesant] = useState(false)
  const [error, setError] = useState(null)
  const [exemples, setExemples] = useState({}) // num → { tipus, enunciado, respuesta } | 'cap'
  const [banco, setBanco] = useState(null)

  const canviat = JSON.stringify(nivells) !== JSON.stringify(inicials)
  const apartats = (tema.banc?.apartats ?? []).filter((a) => a.num !== null)

  const canvia = (i, fn) => {
    setNivells((ns) => ns.map((n, j) => (j === i ? fn(n) : n)))
    setError(null)
  }

  async function mostraExemple(i) {
    let b = banco
    if (!b && tema.banc && nivells[i].tipus.some(esTipoDeBanco)) {
      b = await obtenerBancoAdmin(tema.banc.id).catch(() => null)
      setBanco(b)
    }
    const e = exempleDelNivell(nivells[i], { nivelCurs: tema.curs.nivell, banco: b })
    setExemples((ex) => ({ ...ex, [i]: e ?? 'cap' }))
  }

  async function desa() {
    setDesant(true)
    setError(null)
    try {
      await actualizarEstructura('modo', tema.id, aCanvisModo(nivells))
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

      <p className="camp-ajuda">
        {T.tipusIDificultatAntiga}{' '}
        <Link to={`${ANTIGA}/mode/${tema.id}`} title={T.aLaConsolaAntiga}>
          {T.consolaAntiga} ↗
        </Link>
      </p>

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
