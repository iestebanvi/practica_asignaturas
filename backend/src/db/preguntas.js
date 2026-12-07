import { pool } from './cliente.js'
import { validarPregunta } from '../validacion/preguntas.js'
import { registrarCanvi } from './canvis.js'

const COLUMNAS = 'id::int, orden, enunciado, respuesta, opciones, alternativas, tema, activo'
const COLUMNAS_CANVI = `${COLUMNAS}, banco_id::int AS "bancoId"`

async function formatoDeBanco(bancoId) {
  const { rows } = await pool.query('SELECT formato FROM bancos WHERE id = $1', [bancoId])
  return rows[0]?.formato ?? null
}

// Las tres devuelven { pregunta } | { errores } | null (si no existe), y
// apuntan el cambio en el historial con su autor.

export async function crearPregunta(bancoId, datos, { autor } = {}) {
  const formato = await formatoDeBanco(bancoId)
  if (!formato) return null
  const { valores, errores } = validarPregunta(formato, datos)
  if (errores) return { errores }
  const { rows } = await pool.query(
    `INSERT INTO preguntas (banco_id, enunciado, respuesta, opciones, activo, tema, orden)
     VALUES ($1, $2, $3, $4, $5, $6, (SELECT COALESCE(max(orden), 0) + 1 FROM preguntas WHERE banco_id = $1))
     RETURNING ${COLUMNAS}`,
    [bancoId, valores.enunciado, valores.respuesta, valores.opciones && JSON.stringify(valores.opciones), valores.activo, valores.tema ?? null],
  )
  await registrarCanvi({ autor, entitat: 'pregunta', entitatId: rows[0].id, bancoId, accio: 'crea', despres: rows[0] })
  return { pregunta: rows[0] }
}

// Cambio parcial: se combina con lo guardado y se valida la pregunta entera.
export async function actualizarPregunta(id, cambios, { autor } = {}) {
  const { rows: actuales } = await pool.query(
    `SELECT p.enunciado, p.respuesta, p.opciones, p.activo, p.tema, b.formato
       FROM preguntas p JOIN bancos b ON b.id = p.banco_id WHERE p.id = $1`,
    [id],
  )
  if (!actuales.length) return null
  const { formato, ...actual } = actuales[0]
  const permitidos = Object.fromEntries(
    Object.entries(cambios ?? {}).filter(([k]) => ['enunciado', 'respuesta', 'opciones', 'activo', 'tema'].includes(k)),
  )
  const { valores, errores } = validarPregunta(formato, { ...actual, ...permitidos })
  if (errores) return { errores }
  const { rows: abans } = await pool.query(`SELECT ${COLUMNAS_CANVI} FROM preguntas WHERE id = $1`, [id])
  const { rows } = await pool.query(
    `UPDATE preguntas SET enunciado = $2, respuesta = $3, opciones = $4, activo = $5, tema = $6, actualizado_en = now()
      WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, valores.enunciado, valores.respuesta, valores.opciones && JSON.stringify(valores.opciones), valores.activo, valores.tema ?? null],
  )
  const { bancoId, ...filaAbans } = abans[0]
  await registrarCanvi({ autor, entitat: 'pregunta', entitatId: id, bancoId, accio: 'edita', abans: filaAbans, despres: rows[0] })
  return { pregunta: rows[0] }
}

export async function borrarPregunta(id, { autor } = {}) {
  const { rows } = await pool.query(`DELETE FROM preguntas WHERE id = $1 RETURNING ${COLUMNAS_CANVI}`, [id])
  if (!rows.length) return false
  const { bancoId, ...abans } = rows[0]
  await registrarCanvi({ autor, entitat: 'pregunta', entitatId: id, bancoId, accio: 'borra', abans })
  return true
}
