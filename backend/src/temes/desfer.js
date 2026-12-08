import { pool } from '../db/cliente.js'
import { registrarCanvi } from '../db/canvis.js'
import { ErrorTema, NoTrobat } from './consulta.js'

// "Desfés" de un cambio del historial (consola, fase C2c). Solo el último
// cambio de cada cosa (si después se ha vuelto a cambiar, no se pisa lo nuevo)
// y solo una vez. Qué hace:
// - pregunta editada → vuelve a como estaba (también el borrador);
// - pregunta creada → se desactiva (no se borra: decisión de C2);
// - pregunta borrada → se vuelve a crear (con otro id);
// - importación → se desactivan las preguntas importadas;
// - banco o tema editado → vuelven a como estaban.
// El propio "desfés" queda en el historial (accio 'desfa', desfa = id).
// Ver docs/planes/plan-consola-i-mcp.md §8 (C2c).

const COLS_PREGUNTA = 'id::int, orden, enunciado, respuesta, opciones, alternativas, tema, activo, esborrany'
const COLS_MODO =
  'id::int, asignatura_id::int AS "asignaturaId", slug, nombre, color, sombra, operaciones, banco_id::int AS "bancoId", bloc, params, nivells, descripcio, activo'
const COLS_BANCO = 'id::int, slug, nombre, formato, apartats'

const json = (v) => (v === null || v === undefined ? null : JSON.stringify(v))

// Si se puede deshacer: null; si no, el motivo (en catalán).
export function motiuNoDesfer(canvi) {
  if (canvi.accio === 'desfa') return 'Un «desfés» no es pot desfer.'
  if (canvi.desfetPer) return 'Aquest canvi ja està desfet.'
  const { entitat, accio } = canvi
  if (entitat === 'pregunta' && ['crea', 'edita', 'borra'].includes(accio)) return null
  if (entitat === 'banco' && ['edita', 'importa'].includes(accio)) return null
  if (entitat === 'modo' && accio === 'edita') return null
  return 'Aquest canvi no es pot desfer des d’aquí.'
}

// Un cambio posterior "vivo" bloquea el desfés; los que ya se han deshecho (y
// los propios desfés) no: así se puede ir deshaciendo de más nuevo a más viejo.
const VIU = "l.accio <> 'desfa' AND NOT EXISTS (SELECT 1 FROM canvis d WHERE d.desfa = l.id)"

async function comprovarQueEsElDarrer(cliente, canvi) {
  const ids = canvi.accio === 'importa' ? canvi.despres?.preguntes ?? [] : [canvi.entitatId]
  const entitat = canvi.accio === 'importa' ? 'pregunta' : canvi.entitat
  const { rows } = await cliente.query(
    `SELECT 1 FROM canvis l WHERE l.entitat = $1 AND l.entitat_id = ANY($2) AND l.id > $3 AND ${VIU} LIMIT 1`,
    [entitat, ids, canvi.id],
  )
  if (rows.length) {
    throw new ErrorTema("Després d'aquest canvi s'hi n'han fet d'altres: per no perdre'ls, no es desfà. Desfés primer els més nous.")
  }
}

export async function desferCanvi(canviId, { autor = 'consola' } = {}) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows } = await cliente.query(
      `SELECT c.id::int, c.entitat, c.entitat_id::int AS "entitatId", c.banco_id::int AS "bancoId", c.accio, c.abans, c.despres,
              (SELECT d.id::int FROM canvis d WHERE d.desfa = c.id) AS "desfetPer"
         FROM canvis c WHERE c.id = $1 FOR UPDATE`,
      [canviId],
    )
    if (!rows.length) throw new NoTrobat('canvi')
    const canvi = rows[0]
    const motiu = motiuNoDesfer(canvi)
    if (motiu) throw new ErrorTema(motiu)
    await comprovarQueEsElDarrer(cliente, canvi)

    const desfet = await DESFER[`${canvi.entitat}:${canvi.accio}`](cliente, canvi)
    await registrarCanvi(
      { autor, entitat: canvi.entitat, entitatId: desfet.entitatId ?? canvi.entitatId, bancoId: canvi.bancoId, accio: 'desfa', abans: desfet.abans, despres: desfet.despres, desfa: canvi.id },
      cliente,
    )
    await cliente.query('COMMIT')
    return { desfet: canvi.id, ...desfet }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}

async function preguntaActual(cliente, id) {
  const { rows } = await cliente.query(`SELECT ${COLS_PREGUNTA} FROM preguntas WHERE id = $1`, [id])
  if (!rows.length) throw new ErrorTema('Aquesta pregunta ja no existeix.')
  return rows[0]
}

const DESFER = {
  async 'pregunta:edita'(cliente, { entitatId, abans }) {
    const actual = await preguntaActual(cliente, entitatId)
    const { rows } = await cliente.query(
      `UPDATE preguntas SET enunciado = $2, respuesta = $3, opciones = $4, tema = $5, activo = $6, esborrany = $7, actualizado_en = now()
        WHERE id = $1 RETURNING ${COLS_PREGUNTA}`,
      [entitatId, abans.enunciado, abans.respuesta, json(abans.opciones), abans.tema ?? null, abans.activo, abans.esborrany ?? false],
    )
    return { abans: actual, despres: rows[0] }
  },

  async 'pregunta:crea'(cliente, { entitatId }) {
    const actual = await preguntaActual(cliente, entitatId)
    const { rows } = await cliente.query(
      `UPDATE preguntas SET activo = false, actualizado_en = now() WHERE id = $1 RETURNING ${COLS_PREGUNTA}`,
      [entitatId],
    )
    return { abans: actual, despres: rows[0] }
  },

  async 'pregunta:borra'(cliente, { bancoId, abans }) {
    const { rows: banc } = await cliente.query('SELECT 1 FROM bancos WHERE id = $1', [bancoId])
    if (!banc.length) throw new ErrorTema('El banc d’aquesta pregunta ja no existeix.')
    const { rows } = await cliente.query(
      `INSERT INTO preguntas (banco_id, enunciado, respuesta, opciones, alternativas, tema, activo, esborrany, orden)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING ${COLS_PREGUNTA}`,
      [bancoId, abans.enunciado, abans.respuesta, json(abans.opciones), json(abans.alternativas), abans.tema ?? null, abans.activo, abans.esborrany ?? false, abans.orden],
    )
    return { entitatId: rows[0].id, abans: null, despres: rows[0] }
  },

  async 'banco:importa'(cliente, { despres }) {
    const { rows } = await cliente.query(
      `UPDATE preguntas SET activo = false, actualizado_en = now() WHERE id = ANY($1) AND activo RETURNING id::int`,
      [despres?.preguntes ?? []],
    )
    return { abans: null, despres: { desactivades: rows.map((r) => r.id) } }
  },

  async 'banco:edita'(cliente, { entitatId, abans }) {
    const { rows: actual } = await cliente.query(`SELECT ${COLS_BANCO} FROM bancos WHERE id = $1`, [entitatId])
    if (!actual.length) throw new ErrorTema('Aquest banc ja no existeix.')
    const { rows } = await cliente.query(
      `UPDATE bancos SET nombre = $2, apartats = $3, actualizado_en = now() WHERE id = $1 RETURNING ${COLS_BANCO}`,
      [entitatId, abans.nombre, json(abans.apartats ?? [])],
    )
    return { abans: actual[0], despres: rows[0] }
  },

  async 'modo:edita'(cliente, { entitatId, abans }) {
    const { rows: actual } = await cliente.query(`SELECT ${COLS_MODO} FROM modos WHERE id = $1`, [entitatId])
    if (!actual.length) throw new ErrorTema('Aquest tema ja no existeix.')
    const { rows } = await cliente.query(
      `UPDATE modos SET nombre = $2, color = $3, sombra = $4, operaciones = $5, banco_id = $6, bloc = $7, params = $8,
              nivells = $9, descripcio = $10, activo = $11, actualizado_en = now()
        WHERE id = $1 RETURNING ${COLS_MODO}`,
      [
        entitatId,
        abans.nombre,
        abans.color,
        abans.sombra,
        abans.operaciones,
        abans.bancoId ?? null,
        abans.bloc ?? null,
        json(abans.params ?? {}),
        json(abans.nivells ?? []),
        abans.descripcio ?? null,
        abans.activo,
      ],
    )
    return { abans: actual[0], despres: rows[0] }
  },
}

// Historial de un tema para la consola: cada cambio con "potDesfer" (si el
// botón "Desfés" tiene sentido: se puede deshacer y nada lo ha cambiado después).
export async function historialAmbDesfer(canvis) {
  const candidats = canvis.filter((c) => !motiuNoDesfer(c)).map((c) => c.id)
  const { rows } = await pool.query(
    `SELECT c.id::int FROM canvis c
      WHERE c.id = ANY($1) AND EXISTS (
        SELECT 1 FROM canvis l
         WHERE l.id > c.id AND ${VIU} AND (
           (c.accio <> 'importa' AND l.entitat = c.entitat AND l.entitat_id = c.entitat_id)
           OR (c.accio = 'importa' AND l.entitat = 'pregunta'
               AND l.entitat_id IN (SELECT jsonb_array_elements_text(c.despres->'preguntes')::bigint))))`,
    [candidats],
  )
  const tapats = new Set(rows.map((r) => r.id))
  return canvis.map((c) => ({ ...c, potDesfer: candidats.includes(c.id) && !tapats.has(c.id) }))
}
