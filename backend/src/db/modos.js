import { pool } from './cliente.js'
import { validarModo, validarBanco } from '../validacion/modos.js'
import { registrarCanvi } from './canvis.js'

const COLUMNAS_MODO =
  'id::int, asignatura_id::int AS "asignaturaId", slug, nombre, color, sombra, operaciones, banco_id::int AS "bancoId", bloc, params, nivells, descripcio, activo'
const COLUMNAS_BANCO = 'id::int, slug, nombre, formato, apartats'
const CAMPOS_MODO = ['slug', 'nombre', 'color', 'sombra', 'operaciones', 'banco_id', 'bloc', 'params', 'nivells', 'descripcio', 'activo']

const repetido = (err, campo, mensaje) => (err.code === '23505' ? { errores: { [campo]: mensaje } } : null)

// Comprueba que el banco elegido existe y tiene el formato que piden los
// tipos de ejercicio del modo.
async function comprobarBanco(valores, formatoBanco) {
  if (!formatoBanco) return null
  const { rows } = await pool.query('SELECT formato FROM bancos WHERE id = $1', [valores.bancoId])
  if (!rows.length) return { bancoId: 'Aquest banc no existeix.' }
  if (rows[0].formato !== formatoBanco) return { bancoId: "El banc no és del format que necessiten els tipus d'exercici triats." }
  return null
}

function aColumnas(valores) {
  const { bancoId, params, nivells, ...resto } = valores
  return {
    ...resto,
    banco_id: bancoId,
    ...(params ? { params: JSON.stringify(params) } : {}),
    ...(nivells ? { nivells: JSON.stringify(nivells) } : {}),
  }
}

// Todas devuelven { fila } | { errores } | null (si no existe), y apuntan el
// cambio en el historial con su autor.

export async function crearModo(asignaturaId, datos, { autor } = {}) {
  const { valores, formatoBanco, errores } = validarModo(datos, { creando: true })
  if (errores) return { errores }
  const erroresBanco = await comprobarBanco(valores, formatoBanco)
  if (erroresBanco) return { errores: erroresBanco }
  const { rowCount } = await pool.query('SELECT 1 FROM asignaturas WHERE id = $1', [asignaturaId])
  if (!rowCount) return null

  const columnas = aColumnas(valores)
  const campos = CAMPOS_MODO.filter((c) => c in columnas)
  try {
    const { rows } = await pool.query(
      `INSERT INTO modos (asignatura_id, ${campos.join(', ')}, orden)
       VALUES ($1, ${campos.map((_, i) => `$${i + 2}`).join(', ')},
               (SELECT COALESCE(max(orden), -1) + 1 FROM modos WHERE asignatura_id = $1))
       RETURNING ${COLUMNAS_MODO}`,
      [asignaturaId, ...campos.map((c) => columnas[c])],
    )
    await registrarCanvi({ autor, entitat: 'modo', entitatId: rows[0].id, accio: 'crea', despres: rows[0] })
    return { fila: rows[0] }
  } catch (err) {
    const r = repetido(err, 'slug', 'Ja hi ha un mode amb aquesta adreça en aquesta assignatura.')
    if (r) return r
    throw err
  }
}

// Cambio parcial: se combina con lo guardado y se valida el modo entero (los
// tipos y el banco dependen el uno del otro). El slug no cambia.
export async function actualizarModo(id, cambios = {}, { autor } = {}) {
  const { rows } = await pool.query(`SELECT ${COLUMNAS_MODO} FROM modos WHERE id = $1`, [id])
  if (!rows.length) return null
  const actual = rows[0]
  const permitidos = Object.fromEntries(
    Object.entries(cambios).filter(([k]) => ['nombre', 'color', 'operaciones', 'bancoId', 'bloc', 'params', 'nivells', 'descripcio', 'activo'].includes(k)),
  )
  const { valores, formatoBanco, errores } = validarModo({ ...actual, ...permitidos })
  if (errores) return { errores }
  const erroresBanco = await comprobarBanco(valores, formatoBanco)
  if (erroresBanco) return { errores: erroresBanco }

  const columnas = aColumnas(valores)
  const campos = CAMPOS_MODO.filter((c) => c !== 'slug' && c in columnas)
  const { rows: guardado } = await pool.query(
    `UPDATE modos SET ${campos.map((c, i) => `${c} = $${i + 2}`).join(', ')}, actualizado_en = now()
      WHERE id = $1 RETURNING ${COLUMNAS_MODO}`,
    [id, ...campos.map((c) => columnas[c])],
  )
  await registrarCanvi({ autor, entitat: 'modo', entitatId: id, accio: 'edita', abans: actual, despres: guardado[0] })
  return { fila: guardado[0] }
}

// Borrar un modo no toca su banco (las preguntas son del banco).
export async function borrarModo(id, { autor } = {}) {
  const { rows } = await pool.query(`DELETE FROM modos WHERE id = $1 RETURNING ${COLUMNAS_MODO}`, [id])
  if (!rows.length) return null
  await registrarCanvi({ autor, entitat: 'modo', entitatId: id, accio: 'borra', abans: rows[0] })
  return { fila: { id } }
}

export async function crearBanco(datos, { autor } = {}) {
  const { valores, errores } = validarBanco(datos, { creando: true })
  if (errores) return { errores }
  try {
    const { rows } = await pool.query(
      `INSERT INTO bancos (slug, nombre, formato, apartats) VALUES ($1, $2, $3, $4) RETURNING ${COLUMNAS_BANCO}`,
      [valores.slug, valores.nombre, valores.formato, JSON.stringify(valores.apartats ?? [])],
    )
    await registrarCanvi({ autor, entitat: 'banco', entitatId: rows[0].id, bancoId: rows[0].id, accio: 'crea', despres: rows[0] })
    return { fila: rows[0] }
  } catch (err) {
    const r = repetido(err, 'slug', 'Ja hi ha un banc amb aquest identificador.')
    if (r) return r
    throw err
  }
}

// El nombre y los apartados (cambio parcial): el slug y el formato quedan fijos.
export async function actualizarBanco(id, cambios = {}, { autor } = {}) {
  const { valores, errores } = validarBanco({ nombre: cambios.nombre, apartats: cambios.apartats })
  if (errores) return { errores }
  const { rows: abans } = await pool.query(`SELECT ${COLUMNAS_BANCO} FROM bancos WHERE id = $1`, [id])
  if (!abans.length) return null
  const { rows } = await pool.query(
    `UPDATE bancos SET nombre = COALESCE($2, nombre), apartats = COALESCE($3, apartats), actualizado_en = now()
      WHERE id = $1 RETURNING ${COLUMNAS_BANCO}`,
    [id, valores.nombre ?? null, valores.apartats ? JSON.stringify(valores.apartats) : null],
  )
  await registrarCanvi({ autor, entitat: 'banco', entitatId: id, bancoId: id, accio: 'edita', abans: abans[0], despres: rows[0] })
  return { fila: rows[0] }
}

// Solo si ningún modo lo usa y, salvo con "ambPreguntes", si no tiene
// preguntas. Con "ambPreguntes" (consola nueva, Administració › Bancs) se
// borran también sus preguntas: quedan copiadas en el historial ("abans").
export async function borrarBanco(id, { autor, ambPreguntes = false } = {}) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows } = await cliente.query(
      `SELECT (SELECT count(*)::int FROM preguntas WHERE banco_id = $1) AS preguntas,
              (SELECT count(*)::int FROM modos WHERE banco_id = $1) AS modos
         FROM bancos WHERE id = $1 FOR UPDATE`,
      [id],
    )
    if (!rows.length) {
      await cliente.query('ROLLBACK')
      return null
    }
    if (rows[0].modos > 0 || (rows[0].preguntas > 0 && !ambPreguntes)) {
      await cliente.query('ROLLBACK')
      return { error: 'no_buit' }
    }
    const { rows: preguntes } = await cliente.query('SELECT * FROM preguntas WHERE banco_id = $1 ORDER BY id', [id])
    const { rows: borrat } = await cliente.query(`DELETE FROM bancos WHERE id = $1 RETURNING ${COLUMNAS_BANCO}`, [id])
    const abans = preguntes.length ? { ...borrat[0], preguntes } : borrat[0]
    await registrarCanvi({ autor, entitat: 'banco', entitatId: id, bancoId: id, accio: 'borra', abans }, cliente)
    await cliente.query('COMMIT')
    return { fila: { id, preguntes: preguntes.length } }
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    cliente.release()
  }
}
