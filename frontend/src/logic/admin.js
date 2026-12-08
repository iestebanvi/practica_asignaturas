// Acceso a la API de la consola del profesorado. A diferencia de api.js no
// hay caché: el estado de la sesión siempre se pregunta al servidor. La
// sesión va en una cookie HttpOnly que gestiona el navegador.

export class ErrorAdmin extends Error {
  constructor(codigo, datos = {}) {
    super(codigo)
    this.codigo = codigo // 'contrasenya_incorrecta' | 'massa_intents' | 'consola_desactivada' | 'xarxa'...
    this.datos = datos
  }
}

async function peticion(url, opciones = {}) {
  let res
  try {
    res = await fetch(url, opciones)
  } catch {
    throw new ErrorAdmin('xarxa')
  }
  if (res.status === 204) return null
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ErrorAdmin(body.error ?? `http_${res.status}`, body)
  return body
}

export function iniciarSesion(password) {
  return peticion('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })
}

export function cerrarSesion() {
  return peticion('/api/admin/logout', { method: 'POST' })
}

// { caducaEn } si hay sesión válida; null si no la hay (o ha caducado).
export async function comprobarSesion() {
  try {
    return await peticion('/api/admin/sessio')
  } catch (err) {
    if (err.codigo === 'sessio_requerida') return null
    throw err
  }
}

// Todo el contenido para la consola (también lo inactivo).
export function obtenerContenidoAdmin() {
  return peticion('/api/admin/contingut')
}

// Consola nueva: cursos (con sus asignaturas) y el contenido de un curso por temas.
export function obtenerCursosTemes() {
  return peticion('/api/admin/temes/cursos')
}

export function obtenerTemesCurs(cursId) {
  return peticion(`/api/admin/temes?curs=${encodeURIComponent(cursId)}`)
}

// Asistente "Nou tema": crear un tema (en borrador) o copiar uno.
export function crearTema(datos) {
  return peticion('/api/admin/temes', json('POST', datos))
}

export function copiarTema(id, datos) {
  return peticion(`/api/admin/temes/${encodeURIComponent(id)}/copia`, json('POST', datos))
}

// Ficha de un tema (niveles, banco con apartados, bloques jugados, último cambio).
export function obtenerTema(id) {
  return peticion(`/api/admin/temes/${encodeURIComponent(id)}`)
}

// Publica el tema y sus borradores; con "preguntes" (ids), solo esas preguntas.
export function publicarTema(id, preguntes) {
  return peticion(`/api/admin/temes/${encodeURIComponent(id)}/publica`, json('POST', preguntes ? { preguntes } : {}))
}

// Historial del tema, con "potDesfer" en cada cambio, y deshacer uno.
export function obtenerHistorialTema(id) {
  return peticion(`/api/admin/temes/${encodeURIComponent(id)}/historial`)
}

export function desferCanvi(id) {
  return peticion(`/api/admin/canvis/${encodeURIComponent(id)}/desfes`, json('POST', {}))
}

export function despublicarTema(id) {
  return peticion(`/api/admin/temes/${encodeURIComponent(id)}/despublica`, json('POST', {}))
}

export function obtenerBancoAdmin(id) {
  return peticion(`/api/admin/bancs/${encodeURIComponent(id)}`)
}

const json = (metodo, datos) => ({
  method: metodo,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(datos),
})

// Si los datos no son válidos, lanzan ErrorAdmin('validacio') con
// err.datos.camps = { campo: mensaje }.
export function crearPregunta(bancoId, datos) {
  return peticion(`/api/admin/bancs/${encodeURIComponent(bancoId)}/preguntes`, json('POST', datos))
}

export function actualizarPregunta(id, cambios) {
  return peticion(`/api/admin/preguntes/${encodeURIComponent(id)}`, json('PATCH', cambios))
}

export function borrarPregunta(id) {
  return peticion(`/api/admin/preguntes/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// Importar preguntas pegadas o de un fichero. Sin "importar" solo devuelve la
// vista previa: { lineas: [{ numero, texto, estado, datos, errores }], resumen }.
export function revisarImportacion(bancoId, texto) {
  return peticion(`/api/admin/bancs/${encodeURIComponent(bancoId)}/importa`, json('POST', { texto }))
}

export function importarPreguntas(bancoId, texto, { inactivas = false } = {}) {
  return peticion(
    `/api/admin/bancs/${encodeURIComponent(bancoId)}/importa`,
    json('POST', { texto, importar: true, inactivas }),
  )
}

// Descargas (enlaces normales: la cookie de sesión viaja sola).
export const urlCsvBanco = (bancoId) => `/api/admin/bancs/${encodeURIComponent(bancoId)}/csv`
export const URL_COPIA_COMPLETA = '/api/admin/export'

// Cursos ("cursos") y asignaturas ("assignatures"): crear, editar, mover
// ('amunt' | 'avall') y borrar (solo si están vacíos: si no, ErrorAdmin('no_buit')).
const RUTA_ESTRUCTURA = { curso: 'cursos', asignatura: 'assignatures', modo: 'modes', banco: 'bancs' }

export function crearCurso(datos) {
  return peticion('/api/admin/cursos', json('POST', datos))
}

export function crearAsignatura(cursoId, datos) {
  return peticion(`/api/admin/cursos/${encodeURIComponent(cursoId)}/assignatures`, json('POST', datos))
}

export function actualizarEstructura(tipo, id, cambios) {
  return peticion(`/api/admin/${RUTA_ESTRUCTURA[tipo]}/${encodeURIComponent(id)}`, json('PATCH', cambios))
}

export function moverEstructura(tipo, id, direccio) {
  return peticion(`/api/admin/${RUTA_ESTRUCTURA[tipo]}/${encodeURIComponent(id)}/mou`, json('POST', { direccio }))
}

export function borrarEstructura(tipo, id) {
  return peticion(`/api/admin/${RUTA_ESTRUCTURA[tipo]}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// Propuesta de slug a partir del nombre: "2n de primària" -> "2n-de-primaria".
export function proponerSlug(nombre) {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/·/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function crearModo(asignaturaId, datos) {
  return peticion(`/api/admin/assignatures/${encodeURIComponent(asignaturaId)}/modes`, json('POST', datos))
}

// Administració › Bancs: todos, con sus preguntas y los temas que los usan.
export function obtenerBancs() {
  return peticion('/api/admin/bancs')
}

// Borra un banco que ya no usa ningún tema, con sus preguntas.
export function borrarBancAmbPreguntes(id) {
  return peticion(`/api/admin/bancs/${encodeURIComponent(id)}?ambPreguntes=1`, { method: 'DELETE' })
}

// Administració › Historial: los últimos cambios de todo ("abans": id del
// último que ya se tiene, para pedir los anteriores).
export function obtenerHistorial({ abans, limit = 50 } = {}) {
  const q = new URLSearchParams({ limit: String(limit), ...(abans ? { abans: String(abans) } : {}) })
  return peticion(`/api/admin/historial?${q}`)
}

export function crearBanco(datos) {
  return peticion('/api/admin/bancs', json('POST', datos))
}

// Àlies de los alumnos de un curso (moderación desde la consola).
export function obtenerAlumnes(cursoId) {
  return peticion(`/api/admin/cursos/${encodeURIComponent(cursoId)}/alumnes`)
}

export function renombrarAlumne(id, alies) {
  return peticion(`/api/admin/alumnes/${encodeURIComponent(id)}`, json('PATCH', { alies }))
}

// Devuelve { pin }: el nuevo PIN, que solo se ve esta vez.
export function nuevoPinAlumne(id) {
  return peticion(`/api/admin/alumnes/${encodeURIComponent(id)}/pin`, { method: 'POST' })
}

export function borrarAlumne(id) {
  return peticion(`/api/admin/alumnes/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// Tokens de los agentes (MCP). crearToken devuelve { token, fila }: el token
// en claro solo llega esta vez.
export function obtenerTokens() {
  return peticion('/api/admin/tokens')
}

export function crearToken(datos) {
  return peticion('/api/admin/tokens', json('POST', datos))
}

export function revocarToken(id) {
  return peticion(`/api/admin/tokens/${encodeURIComponent(id)}/revoca`, { method: 'POST' })
}

// Parámetros de dificultad de cada tipo de ejercicio (definidos en el
// servidor). No cambian mientras dura la visita: se piden una sola vez.
let parametres = null
export function obtenerParametres() {
  parametres ??= peticion('/api/admin/parametres').catch((err) => {
    parametres = null
    throw err
  })
  return parametres
}
