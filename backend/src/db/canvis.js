import { pool } from './cliente.js'

// Historial de cambios del contenido (tabla canvis). Cada escritura de la
// consola o de un agente (MCP) apunta quién, qué y la fila antes y después.
// "autor": 'consola' o 'token:<nom>'.

export const AUTOR_CONSOLA = 'consola'

export async function registrarCanvi(
  { autor = AUTOR_CONSOLA, entitat, entitatId, bancoId = null, accio, abans = null, despres = null },
  cliente = pool,
) {
  await cliente.query(
    `INSERT INTO canvis (autor, entitat, entitat_id, banco_id, accio, abans, despres)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [autor, entitat, entitatId, bancoId, accio, abans && JSON.stringify(abans), despres && JSON.stringify(despres)],
  )
}

// Últimos cambios: de una entidad, de un banco (sus preguntas y él mismo), o
// de todo si no se filtra. Más recientes primero.
export async function llistarCanvis({ entitat, entitatId, bancoId, limit = 50 } = {}) {
  const condiciones = []
  const params = []
  if (entitat && entitatId) {
    params.push(entitat, entitatId)
    condiciones.push(`(entitat = $${params.length - 1} AND entitat_id = $${params.length})`)
  }
  if (bancoId) {
    params.push(bancoId)
    condiciones.push(`banco_id = $${params.length}`)
  }
  params.push(Math.min(Math.max(Number(limit) || 50, 1), 500))
  const { rows } = await pool.query(
    `SELECT id::int, quan, autor, entitat, entitat_id::int AS "entitatId", banco_id::int AS "bancoId", accio, abans, despres
       FROM canvis ${condiciones.length ? `WHERE ${condiciones.join(' OR ')}` : ''}
      ORDER BY quan DESC, id DESC LIMIT $${params.length}`,
    params,
  )
  return rows
}
