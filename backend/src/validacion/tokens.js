// Token de agente (MCP): nombre, clase ("admin" = todo; "professor" = solo
// las asignaturas que se le den, al menos una).
export const ROLS = ['admin', 'professor']

export function validarToken(datos = {}) {
  const errores = {}
  const nom = typeof datos.nom === 'string' ? datos.nom.trim() : ''
  if (!nom) errores.nom = 'Posa-hi un nom (de qui és el token).'
  else if (nom.length > 60) errores.nom = 'Màxim 60 caràcters.'
  if (!ROLS.includes(datos.rol)) errores.rol = 'Tria si és d’administrador o de professor.'
  const assignatures = Array.isArray(datos.assignatures) ? [...new Set(datos.assignatures.map(Number))] : []
  if (assignatures.some((id) => !Number.isInteger(id) || id < 1)) errores.assignatures = 'Assignatures no vàlides.'
  else if (datos.rol === 'professor' && !assignatures.length) errores.assignatures = 'Tria almenys una assignatura.'
  if (Object.keys(errores).length) return { errores }
  return { valores: { nom, rol: datos.rol, assignatures: datos.rol === 'admin' ? [] : assignatures } }
}
