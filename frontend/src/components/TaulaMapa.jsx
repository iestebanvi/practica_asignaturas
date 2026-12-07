import { useState } from 'react'
import MapaMon from './MapaMon.jsx'
import { T } from '../textos.js'

// Reptes, "completa la taula" (como la actividad de localización del examen):
// el mapa con los puntos numerados y, para cada lugar de la lista, botones con
// los números. Con todos elegidos, "Comprova" pasa "3,1,6,…" a onRespon; con
// el resultado ("feedback"), cada fila dice si estaba bien y el número bueno.
export default function TaulaMapa({ ejercicio, feedback, onRespon, onSeguent }) {
  const numeros = ejercicio.mapaMon.punts.map((p) => p.numero)
  const bons = ejercicio.respuesta.split(',').map(Number)
  const [triats, setTriats] = useState(() => ejercicio.files.map(() => null))
  const complet = triats.every((n) => n !== null)

  function triar(fila, numero) {
    setTriats((t) => t.map((n, i) => (i === fila ? numero : n)))
  }

  return (
    <div className="taula-mapa">
      <MapaMon {...ejercicio.mapaMon} />
      <p className="enunciado enunciado-texto enunciado-indicacions" data-enunciat={ejercicio.enunciado}>
        {ejercicio.enunciado}
      </p>
      <table className="taula-mapa-files">
        <tbody>
          {ejercicio.files.map((nom, fila) => {
            const estat = feedback === null ? '' : triats[fila] === bons[fila] ? 'correcta' : 'incorrecta'
            return (
              <tr key={nom} className={estat}>
                <th scope="row">{nom}</th>
                <td>
                  <div className="taula-mapa-botons" role="group" aria-label={nom}>
                    {numeros.map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={triats[fila] === n}
                        disabled={feedback !== null}
                        onClick={() => triar(fila, n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </td>
                {feedback !== null && <td className="taula-mapa-resultat">{estat === 'correcta' ? '✓' : T.eraElNumero(bons[fila])}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>

      {feedback === null ? (
        <div className="ruta-accions">
          <button disabled={!complet} onClick={() => onRespon(triats.join(','))}>
            {T.comprova}
          </button>
        </div>
      ) : (
        <div className="ruta-resultat">
          <p className={`feedback ${feedback}`}>{feedback === 'correcto' ? T.correcte : T.taulaNoBona}</p>
          <button onClick={onSeguent} autoFocus>
            {T.seguent}
          </button>
        </div>
      )}
    </div>
  )
}
