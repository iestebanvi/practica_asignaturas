import { createHash, randomBytes } from 'node:crypto'
import { pool } from './cliente.js'
import { validarToken } from '../validacion/tokens.js'

// Tokens de los agentes de IA (MCP): uno por persona, "admin" (todo) o
// "professor" (solo sus asignaturas). El token solo se ve al crearlo; en la BD
// queda su hash. Ver docs/planes/plan-consola-i-mcp.md §7.3.

const PREFIX = 'pa_'

const hashDe = (token) => createHash('sha256').update(token).digest('hex')

const COLUMNAS = `t.id::int, t.nom, t.rol, t.creat_en AS "creatEn", t.ultim_us AS "ultimUs", t.revocat_en AS "revocatEn",
  COALESCE((SELECT array_agg(ta.asignatura_id::int ORDER BY ta.asignatura_id) FROM tokens_assignatures ta WHERE ta.token_id = t.id), '{}') AS assignatures`

export async function llistarTokens() {
  const { rows } = await pool.query(`SELECT ${COLUMNAS} FROM tokens_agent t ORDER BY t.revocat_en IS NOT NULL, t.creat_en DESC`)
  return rows
}

// Devuelve { token, fila } (el token en claro, solo esta vez) o { errores }.
export async function crearToken(datos) {
  const { valores, errores } = validarToken(datos)
  if (errores) return { errores }
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    if (valores.assignatures.length) {
      const { rows } = await cliente.query('SELECT count(*)::int AS n FROM asignaturas WHERE id = ANY($1)', [valores.assignatures])
      if (rows[0].n !== valores.assignatures.length) {
        await cliente.query('ROLLBACK')
        return { errores: { assignatures: 'Alguna assignatura no existeix.' } }
      }
    }
    const token = PREFIX + randomBytes(32).toString('base64url')
    const { rows } = await cliente.query('INSERT INTO tokens_agent (nom, rol, hash) VALUES ($1, $2, $3) RETURNING id', [
      valores.nom,
      valores.rol,
      hashDe(token),
    ])
    const id = rows[0].id
    for (const a of valores.assignatures) {
      await cliente.query('INSERT INTO tokens_assignatures (token_id, asignatura_id) VALUES ($1, $2)', [id, a])
    }
    const { rows: fila } = await cliente.query(`SELECT ${COLUMNAS} FROM tokens_agent t WHERE t.id = $1`, [id])
    await cliente.query('COMMIT')
    return { token, fila: fila[0] }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

// Revocar no borra: el historial sigue diciendo de quién era. null si no existe.
export async function revocarToken(id) {
  const { rows } = await pool.query(
    `UPDATE tokens_agent SET revocat_en = COALESCE(revocat_en, now()) WHERE id = $1 RETURNING id`,
    [id],
  )
  if (!rows.length) return null
  const { rows: fila } = await pool.query(`SELECT ${COLUMNAS} FROM tokens_agent t WHERE t.id = $1`, [id])
  return { fila: fila[0] }
}

// Token en claro → { id, nom, rol, assignatures } si es válido y no está
// revocado (y apunta el último uso); si no, null.
export async function comprovarToken(token) {
  if (typeof token !== 'string' || !token.startsWith(PREFIX) || token.length > 100) return null
  const { rows } = await pool.query(
    `UPDATE tokens_agent t SET ultim_us = now() WHERE hash = $1 AND revocat_en IS NULL
     RETURNING t.id::int, t.nom, t.rol,
       COALESCE((SELECT array_agg(ta.asignatura_id::int) FROM tokens_assignatures ta WHERE ta.token_id = t.id), '{}') AS assignatures`,
    [hashDe(token)],
  )
  return rows[0] ?? null
}
