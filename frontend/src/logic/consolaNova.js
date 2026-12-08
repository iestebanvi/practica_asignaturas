import { normalizarTexto } from './common.js'

// Consola nueva (por temas): lo que se enseña de cada tema en la lista
// "Contingut" y qué curso se abre. Ver docs/planes/plan-consola-i-mcp.md §8.

export const CLAU_CURS = 'consola-curs'

// Resumen de una línea de un tema (de GET /api/admin/temes?curs=):
// estat 'publicat' | 'no-publicat', borradores pendientes, qué es y niveles.
export function resumTema(tema) {
  const esborranys = tema.banc?.esborranys ?? 0
  return {
    estat: tema.actiu ? 'publicat' : 'no-publicat',
    esborranys,
    preguntes: tema.banc ? tema.banc.actives : null, // null = se generan solas
    nivells: tema.nivells > 1 ? { total: tema.nivells, tancats: tema.nivellsTancats ?? [] } : null,
  }
}

// "nivells 1·2 (3 tancat)" / "nivells 1·2·3" / "nivells 1 (2 i 3 tancats)"
export function textNivells({ total, tancats }) {
  const nums = Array.from({ length: total }, (_, i) => i + 1)
  const oberts = nums.filter((n) => !tancats.includes(n))
  const base = `nivells ${oberts.join('·')}`
  if (!tancats.length) return base
  const llista = tancats.length === 1 ? `${tancats[0]}` : `${tancats.slice(0, -1).join(', ')} i ${tancats.at(-1)}`
  return `${base} (${llista} ${tancats.length === 1 ? 'tancat' : 'tancats'})`
}

// Curso que se abre al entrar: el último elegido si existe; si no, el primer
// curso activo con asignaturas; si no, el primero.
export function cursPerDefecte(cursos, desat) {
  if (cursos.some((c) => c.id === desat)) return desat
  return (cursos.find((c) => c.actiu && c.assignatures.length) ?? cursos[0])?.id ?? null
}

export function llegirCurs(storage = globalThis.localStorage) {
  try {
    const n = Number(storage?.getItem(CLAU_CURS))
    return Number.isInteger(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

export function desarCurs(id, storage = globalThis.localStorage) {
  try {
    storage?.setItem(CLAU_CURS, String(id))
  } catch {
    // Sin localStorage: se elige el de por defecto la próxima vez.
  }
}

// Estado de una pregunta: 'activa' | 'esborrany' (de un agente, sin publicar) | 'inactiva'.
export const estatPregunta = (p) => (p.activo ? 'activa' : p.esborrany ? 'esborrany' : 'inactiva')

// Preguntas agrupadas por apartado (en orden, las sin apartado al final), con
// los filtros de la pestaña Preguntes: texto (sin acentos ni mayúsculas),
// apartado (número, 0 = sin apartado) y estado (totes | actives | inactives |
// esborranys). Los grupos que se quedan vacíos con el filtro no salen.
export function agruparPreguntes(preguntes, apartats, { text = '', apartat = null, estat = 'totes' } = {}) {
  const net = normalizarTexto(text)
  const noms = new Map(apartats.map((a) => [a.num, a.nom]))
  const passa = (p) => {
    const e = estatPregunta(p)
    if (estat === 'actives' && e !== 'activa') return false
    if (estat === 'inactives' && e === 'activa') return false
    if (estat === 'esborranys' && e !== 'esborrany') return false
    if (apartat !== null && (p.tema ?? 0) !== apartat) return false
    if (net && !normalizarTexto([p.enunciado, p.respuesta, ...(p.opciones ?? [])].join(' ')).includes(net)) return false
    return true
  }
  const grups = new Map()
  for (const p of preguntes) {
    const num = p.tema ?? 0
    if (!grups.has(num)) grups.set(num, { num, nom: num ? noms.get(num) ?? null : null, total: 0, preguntes: [] })
    const g = grups.get(num)
    g.total++
    if (passa(p)) g.preguntes.push(p)
  }
  return [...grups.values()]
    .filter((g) => g.preguntes.length)
    .sort((a, b) => (a.num || 1e9) - (b.num || 1e9))
}
