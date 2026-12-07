// Qué está desplegado en el árbol de la consola. Claves: "c<id>" (curso) y
// "a<id>" (asignatura). Por defecto, los cursos activos abiertos y las
// asignaturas plegadas; lo que el profesor abre o cierra se recuerda en el
// navegador, y lo que se está viendo (y sus padres) se abre solo.

export const CLAU_DESAT = 'consola-arbre'

export const obertPerDefecte = (clau, curso) => (clau.startsWith('c') ? Boolean(curso?.activo) : false)

// Claves que hay que abrir para que se vea lo de la ruta actual
// (/profesorat/consola/curs/3, /assignatura/7, /mode/12).
export function clausDeRuta(contenido, pathname) {
  const m = /\/(curs|assignatura|mode)\/(\d+)/.exec(pathname)
  if (!m) return []
  const id = Number(m[2])
  for (const curso of contenido.cursos) {
    if (m[1] === 'curs' && curso.id === id) return [`c${curso.id}`]
    for (const asig of curso.asignaturas) {
      if (m[1] === 'assignatura' && asig.id === id) return [`c${curso.id}`, `a${asig.id}`]
      if (m[1] === 'mode' && asig.modos.some((modo) => modo.id === id)) return [`c${curso.id}`, `a${asig.id}`]
    }
  }
  return []
}

export function llegirEstat(storage = globalThis.localStorage) {
  try {
    const estat = JSON.parse(storage?.getItem(CLAU_DESAT) ?? '{}')
    return estat && typeof estat === 'object' && !Array.isArray(estat) ? estat : {}
  } catch {
    return {}
  }
}

export function desarEstat(estat, storage = globalThis.localStorage) {
  try {
    storage?.setItem(CLAU_DESAT, JSON.stringify(estat))
  } catch {
    // Sin localStorage (modo privado): se pierde al recargar, sin más.
  }
}

// Todas las claves (para "desplega-ho tot" / "plega-ho tot").
export function totesLesClaus(contenido) {
  return contenido.cursos.flatMap((curso) => [`c${curso.id}`, ...curso.asignaturas.map((a) => `a${a.id}`)])
}
