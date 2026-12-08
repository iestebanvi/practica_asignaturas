import { generarEjercicio, PARAMETRES_ACCEPTATS } from './ejercicios.js'
import { esTipoDeBanco, FORMATO_BANCO_TIPO } from './tiposEjercicio.js'
import { preguntesDelsTemes } from './mediTest.js'

// Pestaña Nivells de la consola nueva (C3a): los niveles de un tema como se
// editan (borrador local hasta "Desa"), los apartados de cada nivel y un
// ejemplo de ejercicio. Ver docs/planes/plan-consola-i-mcp.md §9.

export const MAX_NIVELLS = 3

// De la ficha del tema (GET /api/admin/temes/:id) al borrador editable.
export function nivellsEditables(tema) {
  return tema.nivells.map((n) => ({
    tipus: n.tipus.map((t) => t.id),
    params: n.params ?? {},
    descripcio: n.descripcio ?? '',
    obert: n.num === 1 ? true : n.obert,
  }))
}

// Del borrador al cambio del modo (PATCH /api/admin/modes/:id).
export function aCanvisModo(nivells) {
  const [primer, ...resta] = nivells
  return {
    operaciones: primer.tipus,
    params: primer.params,
    descripcio: primer.descripcio.trim() || null,
    nivells: resta.map((n) => ({ operaciones: n.tipus, params: n.params, obert: n.obert, descripcio: n.descripcio.trim() || null })),
  }
}

// Tipos del nivel que se pueden quedar con algunos apartados (parámetro "temes").
export const tipusAmbApartats = (nivell) => nivell.tipus.filter((t) => PARAMETRES_ACCEPTATS[t]?.includes('temes'))

// Apartados del nivel ([] = todos): los del primer tipo que los acepta.
export function apartatsDelNivell(nivell) {
  const [t] = tipusAmbApartats(nivell)
  return t ? nivell.params[t]?.temes ?? [] : []
}

// El nivel con esos apartados en todos sus tipos que los aceptan ([] = todos:
// se quita el parámetro, y el tipo si se queda sin ninguno).
export function ambApartats(nivell, apartats) {
  const params = { ...nivell.params }
  for (const t of tipusAmbApartats(nivell)) {
    const { temes, ...resta } = params[t] ?? {}
    const nous = apartats.length ? { ...resta, temes: [...apartats].sort((a, b) => a - b) } : resta
    if (Object.keys(nous).length) params[t] = nous
    else delete params[t]
  }
  return { ...nivell, params }
}

// Marca o desmarca un tipo en el nivel. Un tipo que se añade y acepta
// apartados recibe los que ya tiene el nivel; uno que se quita pierde su
// dificultad. No deja el nivel sin ningún tipo.
export function ambTipus(nivell, tipus, marcat) {
  if (!marcat) {
    if (nivell.tipus.length <= 1 || !nivell.tipus.includes(tipus)) return nivell
    const { [tipus]: _fora, ...params } = nivell.params
    return { ...nivell, tipus: nivell.tipus.filter((t) => t !== tipus), params }
  }
  if (nivell.tipus.includes(tipus)) return nivell
  const apartats = apartatsDelNivell(nivell)
  const nou = { ...nivell, tipus: [...nivell.tipus, tipus] }
  return apartats.length ? ambApartats(nou, apartats) : nou
}

// Si un tipo se puede usar en este tema: los generados, siempre; los de banco,
// solo si el tema tiene banco y es de su formato (un tema, un solo banco).
export const tipusPermes = (tipus, formatBanc) => !esTipoDeBanco(tipus) || FORMATO_BANCO_TIPO[tipus] === formatBanc

// Un nivel más (copia del último, cerrado, sin descripción) o uno menos (el último).
export function afegeixNivell(nivells) {
  if (nivells.length >= MAX_NIVELLS) return nivells
  const darrer = nivells.at(-1)
  return [...nivells, { ...darrer, params: structuredClone(darrer.params), descripcio: '', obert: false }]
}

export const treuNivell = (nivells) => (nivells.length > 1 ? nivells.slice(0, -1) : nivells)

const textResposta = (r) => (typeof r === 'number' ? String(r).replace('.', ',') : String(r))

// Un ejercicio de ejemplo del nivel: { tipus, enunciado, respuesta } o null.
// Los tipos de banco sacan una pregunta activa del banco (de los apartados del
// nivel); el resto se generan con la dificultad del curso y los parámetros.
export function exempleDelNivell(nivell, { nivelCurs = 'medio', banco = null, aleatori = Math.random } = {}) {
  const tipus = nivell.tipus[Math.floor(aleatori() * nivell.tipus.length)]
  if (!tipus) return null
  if (esTipoDeBanco(tipus)) {
    const actives = (banco?.preguntas ?? []).filter((p) => p.activo)
    const candidates = preguntesDelsTemes(actives, nivell.params[tipus]?.temes)
    const p = candidates[Math.floor(aleatori() * candidates.length)]
    return p ? { tipus, enunciado: p.enunciado, respuesta: textResposta(p.respuesta) } : null
  }
  try {
    const e = generarEjercicio(tipus, nivelCurs, nivell.params[tipus] ?? {})
    return { tipus, enunciado: e.enunciado, respuesta: textResposta(e.respuesta) }
  } catch {
    return null
  }
}
