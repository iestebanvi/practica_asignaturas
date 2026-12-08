import { useState } from 'react'
import { GRUPOS_TIPOS, nombreTipo } from '../../../logic/tiposEjercicio.js'
import { normalizarTexto } from '../../../logic/common.js'
import { ambTipus, exempleDelNivell, tipusPermes } from '../../../logic/nivellsTema.js'
import { T } from '../../../textos.js'
import CampsParams from '../CampsParams.jsx'

// Opciones avanzadas de un nivel (C3b): sus tipos de ejercicio (los marcados,
// con un ejemplo de cada uno y para quitarlos; "Afegeix un tipus" abre el
// catálogo por grupos con buscador) y su dificultad (CampsParams, el de
// siempre). Solo se ofrecen los tipos que caben en el banco del tema.
export default function TipusNivell({ num, nivell, formatBanc, specs, nivelCurs, banco, onCanvi }) {
  const [afegint, setAfegint] = useState(false)
  const [cerca, setCerca] = useState('')
  const [exemples, setExemples] = useState({})

  const exemple = (t) =>
    setExemples((ex) => ({ ...ex, [t]: exempleDelNivell({ tipus: [t], params: nivell.params }, { nivelCurs, banco }) ?? 'cap' }))

  const filtre = normalizarTexto(cerca)
  const grups = GRUPOS_TIPOS.map((g) => ({
    ...g,
    tipos: g.tipos.filter(
      (t) =>
        !nivell.tipus.includes(t) &&
        tipusPermes(t, formatBanc) &&
        (!filtre || normalizarTexto(`${g.nombre} ${nombreTipo(t)}`).includes(filtre)),
    ),
  })).filter((g) => g.tipos.length)

  const textExemple = (t) =>
    exemples[t] ? (
      <span className="exemple-tipus">
        {exemples[t] === 'cap' ? T.senseExemple : `${exemples[t].enunciado} → ${exemples[t].respuesta}`}
      </span>
    ) : null

  // "temes" (apartados) se elige con las casillas de la tarjeta del nivel.
  const specsSenseTemes =
    specs &&
    Object.fromEntries(
      Object.entries(specs)
        .map(([t, camps]) => [t, Object.fromEntries(Object.entries(camps).filter(([clau]) => clau !== 'temes'))])
        .filter(([, camps]) => Object.keys(camps).length),
    )

  return (
    <fieldset className="tipus-avancat" aria-label={T.opcionsNivell(num)}>
      <legend>{T.nivellN(num)}</legend>
      <p className="grup-tipus-nom">{T.tipusExercici}</p>
      <ul className="tipus-marcats">
        {nivell.tipus.map((t) => (
          <li key={t}>
            <span className="tipus-nom">{nombreTipo(t)}</span>
            <button type="button" className="boto-petit boto-secundari" onClick={() => exemple(t)}>
              {T.exemple}
            </button>
            <button
              type="button"
              className="boto-petit boto-perill"
              disabled={nivell.tipus.length <= 1}
              title={nivell.tipus.length <= 1 ? T.almenysUnTipus : undefined}
              aria-label={T.treuTipus(nombreTipo(t))}
              onClick={() => onCanvi(ambTipus(nivell, t, false))}
            >
              ✕
            </button>
            {textExemple(t)}
          </li>
        ))}
      </ul>

      {afegint ? (
        <div className="cataleg-tipus">
          <input
            type="search"
            className="cerca"
            placeholder={T.cercaTipus}
            aria-label={T.cercaTipus}
            value={cerca}
            autoFocus
            onChange={(e) => setCerca(e.target.value)}
          />
          {grups.length === 0 && <p className="camp-ajuda">{T.capTipus}</p>}
          {grups.map((g) => (
            <div key={g.nombre} className="grup-tipus">
              <p className="grup-tipus-nom">{g.nombre}</p>
              <ul className="tipus-marcats">
                {g.tipos.map((t) => (
                  <li key={t}>
                    <span className="tipus-nom">{nombreTipo(t)}</span>
                    <button type="button" className="boto-petit boto-secundari" onClick={() => exemple(t)}>
                      {T.exemple}
                    </button>
                    <button
                      type="button"
                      className="boto-petit"
                      aria-label={T.afegeixTipus(nombreTipo(t))}
                      onClick={() => onCanvi(ambTipus(nivell, t, true))}
                    >
                      +
                    </button>
                    {textExemple(t)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <button type="button" className="boto-petit boto-secundari" onClick={() => setAfegint(false)}>
            {T.tanca}
          </button>
        </div>
      ) : (
        <button type="button" className="boto-petit boto-secundari" onClick={() => setAfegint(true)}>
          {T.afegeixUnTipus}
        </button>
      )}

      {/* form-pregunta: el mismo estilo de campos que el resto de formularios */}
      <div className="form-pregunta params-nivell">
        <CampsParams specs={specsSenseTemes} tipos={nivell.tipus} valores={nivell.params} onCanvi={(params) => onCanvi({ ...nivell, params })} />
      </div>
    </fieldset>
  )
}
