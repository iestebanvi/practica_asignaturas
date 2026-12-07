import { pool } from './cliente.js'
import { validarPregunta } from '../validacion/preguntas.js'
import { registrarCanvi } from './canvis.js'

const COLUMNAS = 'id::int, orden, enunciado, respuesta, opciones, alternativas, tema, activo, esborrany'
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
    // Activar un borrador lo publica.
    `UPDATE preguntas SET enunciado = $2, respuesta = $3, opciones = $4, activo = $5, tema = $6,
            esborrany = esborrany AND NOT $5, actualizado_en = now()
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

// Varias preguntas de golpe (agentes): se validan todas y se guardan todas o
// ninguna. Con "esborrany", inactivas hasta que se publiquen. Devuelve
// { preguntes } | { errores: [{ index, errores }] } | null (sin banco).
export async function crearPreguntes(bancoId, llista, { autor, esborrany = false } = {}) {
  const formato = await formatoDeBanco(bancoId)
  if (!formato) return null
  const validades = llista.map((datos) => validarPregunta(formato, { ...datos, activo: !esborrany }))
  const errores = validades.flatMap((v, index) => (v.errores ? [{ index, errores: v.errores }] : []))
  if (errores.length) return { errores }
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows: max } = await cliente.query('SELECT COALESCE(max(orden), 0)::int AS n FROM preguntas WHERE banco_id = $1', [bancoId])
    const preguntes = []
    for (const [i, { valores }] of validades.entries()) {
      const { rows } = await cliente.query(
        `INSERT INTO preguntas (banco_id, enunciado, respuesta, opciones, activo, tema, orden, esborrany)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${COLUMNAS}`,
        [bancoId, valores.enunciado, valores.respuesta, valores.opciones && JSON.stringify(valores.opciones), valores.activo, valores.tema ?? null, max[0].n + i + 1, esborrany],
      )
      await registrarCanvi({ autor, entitat: 'pregunta', entitatId: rows[0].id, bancoId, accio: 'crea', despres: rows[0] }, cliente)
      preguntes.push(rows[0])
    }
    await cliente.query('COMMIT')
    return { preguntes }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

// Publica (activa) borradores de un banco: los indicados o, sin ids, todos.
// Solo toca los que son borrador. Devuelve las preguntas publicadas.
export async function publicarPreguntes(bancoId, ids = null, { autor } = {}) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows } = await cliente.query(
      `UPDATE preguntas SET activo = true, esborrany = false, actualizado_en = now()
        WHERE banco_id = $1 AND esborrany AND ($2::bigint[] IS NULL OR id = ANY($2))
        RETURNING ${COLUMNAS}`,
      [bancoId, ids],
    )
    for (const p of rows) {
      await registrarCanvi(
        { autor, entitat: 'pregunta', entitatId: p.id, bancoId, accio: 'edita', abans: { ...p, activo: false, esborrany: true }, despres: p },
        cliente,
      )
    }
    await cliente.query('COMMIT')
    return rows
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}
