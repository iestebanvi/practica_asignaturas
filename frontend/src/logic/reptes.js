import { randomInt, mezclar } from './common.js'

const PUNTOS_REPTES = 10

// Preguntas del banco que entran en un nivel: si el nivel pide unos temas
// ("temes": [1, 2, 3]), solo las de esos temas; si no, todas. Si ninguna
// pregunta es de esos temas, todas (mejor eso que una pantalla vacía).
export function preguntesDelsTemes(banco, temes) {
  if (!temes?.length) return banco
  const filtrades = banco.filter((p) => temes.includes(p.tema))
  return filtrades.length ? filtrades : banco
}

// Pregunta tipo test del banco del modo (Reptes): las opciones (con la
// correcta) vienen escritas en el banco y se barajan.
export function generarReptesPregunta(banco, params = {}) {
  const candidates = preguntesDelsTemes(banco, params.temes)
  const item = candidates[randomInt(0, candidates.length - 1)]
  return {
    tipo: 'reptes-pregunta',
    enunciado: item.enunciado,
    respuesta: item.respuesta,
    opciones: mezclar(item.opciones),
    puntos: PUNTOS_REPTES,
  }
}
