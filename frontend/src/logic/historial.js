// Historial de un tema en catalán, para la pestaña Historial de la consola:
// qué se hizo en cada cambio y qué campos cambiaron (antes → después).

const curt = (text, max = 60) => (text && text.length > max ? `${text.slice(0, max - 1)}…` : text ?? '')

// "consola" | "agent (Ismael)" | lo que sea (p. ej. "script").
export function nomAutor(autor) {
  if (autor?.startsWith('token:')) return `agent (${autor.slice(6)})`
  return autor ?? ''
}

const CAMPS_PREGUNTA = { enunciado: "l'enunciat", respuesta: 'la resposta', opciones: 'les opcions', tema: "l'apartat" }
const CAMPS_TEMA = {
  nombre: 'el nom',
  descripcio: 'la descripció',
  operaciones: 'els tipus del nivell 1',
  params: 'la dificultat',
  nivells: 'els nivells',
  bloc: 'les preguntes per bloc',
  color: 'el color',
  bancoId: 'el banc',
}

const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

// Campos que cambian entre abans y despres (solo los de la lista).
export function campsCanviats(abans, despres, camps) {
  if (!abans || !despres) return []
  return Object.keys(camps).filter((c) => !igual(abans[c], despres[c]))
}

const llista = (noms) => (noms.length <= 1 ? noms.join('') : `${noms.slice(0, -1).join(', ')} i ${noms.at(-1)}`)

// Frase de un cambio. "perId": los demás cambios de la lista, para describir
// qué deshace un "desfés".
export function descriuCanvi(c, perId = new Map()) {
  const p = c.despres ?? c.abans
  const cita = p?.enunciado ? ` «${curt(p.enunciado)}»` : ''
  if (c.accio === 'desfa') {
    const original = perId.get(c.desfa)
    return original ? `ha desfet: ${descriuCanvi(original, perId)}` : 'ha desfet un canvi'
  }
  if (c.entitat === 'pregunta') {
    if (c.accio === 'crea') return `ha afegit la pregunta${cita}${c.despres?.esborrany ? ' (esborrany)' : ''}`
    if (c.accio === 'borra') return `ha esborrat la pregunta${cita}`
    const { abans: a, despres: d } = c
    if (a && d && a.activo !== d.activo) {
      if (d.activo) return `${a.esborrany ? 'ha publicat' : 'ha activat'} la pregunta${cita}`
      return `ha desactivat la pregunta${cita}`
    }
    const camps = campsCanviats(a, d, CAMPS_PREGUNTA).map((k) => CAMPS_PREGUNTA[k])
    return camps.length ? `ha canviat ${llista(camps)} de la pregunta${cita}` : `ha desat la pregunta${cita} sense canvis`
  }
  if (c.entitat === 'banco') {
    if (c.accio === 'importa') {
      const n = c.despres?.importadas ?? c.despres?.preguntes?.length ?? 0
      return `ha importat ${n === 1 ? '1 pregunta' : `${n} preguntes`}${c.despres?.esborrany ? ' (esborrany)' : c.despres?.inactivas ? ' (inactives)' : ''}`
    }
    if (c.accio === 'crea') return 'ha creat el banc de preguntes'
    if (c.accio === 'borra') {
      const n = c.abans?.preguntes?.length ?? 0
      return `ha esborrat el banc de preguntes${n ? ` «${c.abans.nombre}» i ${n === 1 ? 'la seva pregunta' : `les seves ${n} preguntes`}` : ''}`
    }
    const camps = [
      ...(!igual(c.abans?.apartats, c.despres?.apartats) ? ['els noms dels apartats'] : []),
      ...(c.abans?.nombre !== c.despres?.nombre ? ['el nom del banc'] : []),
    ]
    return camps.length ? `ha canviat ${llista(camps)}` : 'ha desat el banc sense canvis'
  }
  if (c.entitat === 'modo') {
    if (c.accio === 'crea') return `ha creat el tema${c.despres?.activo ? '' : ' (sense publicar)'}`
    if (c.accio === 'borra') return 'ha esborrat el tema'
    const { abans: a, despres: d } = c
    if (a && d && a.activo !== d.activo) return d.activo ? 'ha publicat el tema' : 'ha despublicat el tema'
    const camps = campsCanviats(a, d, CAMPS_TEMA).map((k) => CAMPS_TEMA[k])
    return camps.length ? `ha canviat ${llista(camps)} del tema` : 'ha desat el tema sense canvis'
  }
  if (c.entitat === 'curso' || c.entitat === 'asignatura') {
    const nom = `«${(c.despres ?? c.abans)?.nombre ?? ''}»`
    const [que, deQue] = c.entitat === 'curso' ? [`el curs ${nom}`, `del curs ${nom}`] : [`l'assignatura ${nom}`, `de l'assignatura ${nom}`]
    if (c.accio === 'crea') return `ha creat ${que}`
    if (c.accio === 'borra') return `ha esborrat ${que}`
    const { abans: a, despres: d } = c
    if (a && d && a.activo !== d.activo) return `ha ${d.activo ? 'activat' : 'desactivat'} ${que}`
    const camps = campsCanviats(a, d, CAMPS_ESTRUCTURA).map((k) => CAMPS_ESTRUCTURA[k])
    return camps.length ? `ha canviat ${llista(camps)} ${deQue}` : `ha desat ${que} sense canvis`
  }
  return `${c.accio} ${c.entitat}`
}

const CAMPS_ESTRUCTURA = { nombre: 'el nom', icono: "l'icona", color: 'el color', nivel: 'la dificultat', config: 'les opcions' }

// Historial de todo (Administració): a qué se refiere cada cambio, para
// enlazarlo. [{ nom, to? }]: los temas que toca (con su pestaña Historial), el
// curso (su Contingut) o, si ya no existe, solo el nombre.
export function llocDelCanvi(c) {
  const base = '/profesorat/c/curs'
  if (c.temes?.length) {
    return c.temes.map((t) => ({ nom: `${t.curs} › ${t.assignatura} › ${t.nom}`, to: `${base}/${t.cursId}/tema/${t.id}/historial` }))
  }
  const fila = c.despres ?? c.abans
  if (c.cursId) return [{ nom: fila?.nombre ?? '', to: `${base}/${c.cursId}` }]
  // (los cursos y asignaturas ya llevan el nombre en la frase)
  const prefix = { modo: 'tema', banco: 'banc' }[c.entitat]
  return prefix && fila?.nombre ? [{ nom: `${prefix} «${fila.nombre}»` }] : []
}

// Detalle de un cambio: [{ camp, abans, despres }] en texto, para desplegarlo.
export function detallCanvi(c) {
  if (!c.abans || !c.despres) return []
  const text = (v) => (Array.isArray(v) ? v.join(' · ') : v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v))
  if (c.entitat === 'pregunta') {
    return campsCanviats(c.abans, c.despres, CAMPS_PREGUNTA).map((k) => ({ camp: CAMPS_PREGUNTA[k], abans: text(c.abans[k]), despres: text(c.despres[k]) }))
  }
  if (c.entitat === 'modo') {
    return campsCanviats(c.abans, c.despres, { nombre: 1, descripcio: 1, bloc: 1 }).map((k) => ({
      camp: CAMPS_TEMA[k],
      abans: text(c.abans[k]),
      despres: text(c.despres[k]),
    }))
  }
  if (c.entitat === 'banco' && !igual(c.abans.apartats, c.despres.apartats)) {
    const ap = (l) => (l ?? []).map((a) => `${a.num} ${a.nom}`).join(' · ') || '—'
    return [{ camp: 'els apartats', abans: ap(c.abans.apartats), despres: ap(c.despres.apartats) }]
  }
  return []
}
