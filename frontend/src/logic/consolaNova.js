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
