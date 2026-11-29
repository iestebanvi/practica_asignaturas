import { useState } from 'react'
import MapaCiutat from './MapaCiutat.jsx'
import { FRASE_INICI, estatRuta, passosPossibles, rutaAmbDesambiguacio, seguirIndicacions } from '../logic/direccions.js'
import { T } from '../textos.js'

// Routes and directions, fase B: la ruta se hace frase a frase con botones.
//   - dir-construeix: los botones son lo que se puede hacer en el cruce al que
//     llegas; la ruta se dibuja en el mapa a medida que crece.
//   - dir-ordena: la ruta está dibujada y los botones son sus frases, desordenadas.
// Con la ruta acabada, "Comprova" pasa el texto a onRespon; con el resultado
// ("feedback"), se enseña la ruta buena y el botón "Següent".
export default function ConstruirRuta({ ejercicio, feedback, onRespon, onSeguent }) {
  const ordena = ejercicio.tipo === 'dir-ordena'
  const { desti, model } = ejercicio.ruta
  // Construir: las frases elegidas. Ordenar: los índices de ejercicio.frases, en orden.
  const [triades, setTriades] = useState(ordena ? [] : [FRASE_INICI])
  const frases = ordena ? triades.map((i) => ejercicio.frases[i]) : triades
  const textRuta = frases.join(' ')

  const botons = ordena
    ? ejercicio.frases.map((f, i) => ({ text: f, valor: i })).filter(({ valor }) => !triades.includes(valor))
    : passosPossibles(frases, desti).map((f) => ({ text: f, valor: f }))
  const acabada = ordena ? botons.length === 0 : /is on your (left|right)\.$/.test(textRuta)
  const minim = ordena ? 0 : 1

  // El mapa: ordenar, la ruta dada; construir, la del alumno (o la buena si ha fallado)
  let mapa
  if (ordena || feedback === 'incorrecto') mapa = { recorregut: model, desti }
  else if (acabada) mapa = { recorregut: seguirIndicacions(textRuta)?.recorregut ?? [], desti, fins: feedback ? desti : null }
  else mapa = { ...estatRuta(frases), desti, fins: null }

  return (
    <div className="construir-ruta">
      <MapaCiutat {...mapa} />
      <p className="enunciado enunciado-texto enunciado-indicacions" data-enunciat={ejercicio.enunciado}>
        {ejercicio.enunciado}
      </p>
      <ol className="ruta-frases" aria-label={T.rutaTeva}>
        {frases.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ol>

      {feedback === null ? (
        <>
          {!acabada && (
            <div className="opciones opciones-llargues ruta-botons">
              {botons.map(({ text, valor }) => (
                <button key={valor} onClick={() => setTriades((t) => [...t, valor])}>
                  {text}
                </button>
              ))}
            </div>
          )}
          <div className="ruta-accions">
            <button className="boto-secundari" disabled={triades.length <= minim} onClick={() => setTriades((t) => t.slice(0, -1))}>
              {T.esborraUltima}
            </button>
            {acabada && <button onClick={() => onRespon(textRuta)}>{T.comprova}</button>}
          </div>
        </>
      ) : (
        <div className="ruta-resultat">
          {feedback === 'correcto' ? (
            <>
              <p className="feedback correcto">{T.correcte}</p>
              {!ordena && <p className="ruta-model">{rutaAmbDesambiguacio(textRuta, desti)}</p>}
            </>
          ) : (
            <>
              <p className="feedback incorrecto">{ordena ? T.ordreNoBo : T.rutaNoArriba(desti)}</p>
              <p className="ruta-model-titol">{T.rutaBona}</p>
              <p className="ruta-model">{ejercicio.respuesta}</p>
            </>
          )}
          <button onClick={onSeguent} autoFocus>
            {T.seguent}
          </button>
        </div>
      )}
    </div>
  )
}
