import { pool } from './cliente.js'

// Historial de cambios del contenido (tabla canvis). Cada escritura de la
// consola o de un agente (MCP) apunta quién, qué y la fila antes y después.
// "autor": 'consola' o 'token:<nom>'.

export const AUTOR_CONSOLA = 'consola'

// "desfa": id del cambio que se deshace (solo con accio = 'desfa').
export async function registrarCanvi(
  { autor = AUTOR_CONSOLA, entitat, entitatId, bancoId = null, accio, abans = null, despres = null, desfa = null },
  cliente = pool,
) {
  await cliente.query(
    `INSERT INTO canvis (autor, entitat, entitat_id, banco_id, accio, abans, despres, desfa)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [autor, entitat, entitatId, bancoId, accio, abans && JSON.stringify(abans), despres && JSON.stringify(despres), desfa],
  )
}

// Últimos cambios: de una entidad, de un banco (sus preguntas y él mismo), o
// de todo si no se filtra. Más recientes primero.
// "abans": solo los anteriores a ese id (para pedir más, de página en página).
export async function llistarCanvis({ entitat, entitatId, bancoId, abans, limit = 50 } = {}) {
  const condiciones = []
  const params = []
  if (entitat && entitatId) {
    params.push(entitat, entitatId)
    condiciones.push(`(c.entitat = $${params.length - 1} AND c.entitat_id = $${params.length})`)
  }
  if (bancoId) {
    params.push(bancoId)
    condiciones.push(`c.banco_id = $${params.length}`)
  }
  const filtres = condiciones.length ? [`(${condiciones.join(' OR ')})`] : []
  if (abans) {
    params.push(abans)
    filtres.push(`c.id < $${params.length}`)
  }
  params.push(Math.min(Math.max(Number(limit) || 50, 1), 500))
  const { rows } = await pool.query(
    `SELECT c.id::int, c.quan, c.autor, c.entitat, c.entitat_id::int AS "entitatId", c.banco_id::int AS "bancoId",
            c.accio, c.abans, c.despres, c.desfa::int AS desfa,
            (SELECT d.id::int FROM canvis d WHERE d.desfa = c.id) AS "desfetPer"
       FROM canvis c ${filtres.length ? `WHERE ${filtres.join(' AND ')}` : ''}
      ORDER BY c.quan DESC, c.id DESC LIMIT $${params.length}`,
    params,
  )
  return rows
}
