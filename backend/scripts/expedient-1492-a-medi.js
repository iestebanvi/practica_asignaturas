// Cambio de una vez (docs/planes/plan-medi-expedient-1492.md §9): el modo
// "Expedient 1492" de 6è pasa de Reptes a Medi, sin perder sus bloques jugados
// (cuelgan del modo). Además: Reptes se desactiva, el tipo "reptes-pregunta"
// pasa a "medi-test" (operaciones, params, niveles y "Per repassar") y el
// banco se renombra. Todo en una transacción. Sin argumentos no guarda nada
// (hace ROLLBACK); con "--aplica" hace COMMIT.
//   node scripts/expedient-1492-a-medi.js [--aplica]
import 'dotenv/config'
import { pool, ESQUEMA } from '../src/db/cliente.js'

const aplica = process.argv.includes('--aplica')
const VELL = 'reptes-pregunta'
const NOU = 'medi-test'

// Cambia el nombre del tipo en todo un valor JSON (lista de operaciones,
// claves de params, niveles con sus operaciones y params).
const renombra = (v) => JSON.parse(JSON.stringify(v).replaceAll(`"${VELL}"`, `"${NOU}"`))

const client = await pool.connect()
try {
  await client.query('BEGIN')
  const { rows: asigs } = await client.query(
    `SELECT a.id::int, a.slug FROM asignaturas a JOIN cursos c ON c.id = a.curso_id
      WHERE c.slug = '6-primaria' AND a.slug IN ('reptes', 'medi')`,
  )
  const id = Object.fromEntries(asigs.map((a) => [a.slug, a.id]))
  if (!id.reptes || !id.medi) throw new Error('faltan Reptes o Medi en 6è')

  const { rows: modos } = await client.query(
    `SELECT id::int, asignatura_id::int, operaciones, params, nivells,
            (SELECT count(*)::int FROM blocs b WHERE b.modo_id = m.id) AS blocs
       FROM modos m WHERE slug = 'expedient-1492' AND asignatura_id = ANY($1)`,
    [[id.reptes, id.medi]],
  )
  if (modos.length !== 1) throw new Error(`se esperaba 1 modo expedient-1492, hay ${modos.length}`)
  const modo = modos[0]
  const { rows: altres } = await client.query('SELECT count(*)::int AS n FROM modos WHERE asignatura_id = $1 AND id <> $2', [
    id.reptes,
    modo.id,
  ])

  const { rows: ordre } = await client.query('SELECT coalesce(max(orden), 0) + 1 AS o FROM modos WHERE asignatura_id = $1', [id.medi])
  await client.query(
    `UPDATE modos SET asignatura_id = $1, orden = $2, operaciones = $3, params = $4, nivells = $5, actualizado_en = now()
      WHERE id = $6`,
    [id.medi, ordre[0].o, renombra(modo.operaciones), JSON.stringify(renombra(modo.params)), JSON.stringify(renombra(modo.nivells)), modo.id],
  )
  console.log(`Modo ${modo.id} → Medi (orden ${ordre[0].o}); ${modo.blocs} bloques jugados se quedan con él.`)
  console.log('  operaciones:', JSON.stringify(renombra(modo.operaciones)))

  if (altres[0].n === 0) {
    await client.query('UPDATE asignaturas SET activo = false WHERE id = $1', [id.reptes])
    console.log('Reptes queda vacía: desactivada.')
  } else {
    console.log(`Reptes aún tiene ${altres[0].n} modos: no se desactiva.`)
  }

  const banc = await client.query(
    `UPDATE bancos SET slug = 'medi-expedient-1492-6', nombre = 'Medi: Expedient 1492 (6è)', actualizado_en = now()
      WHERE slug = 'reptes-expedient-1492-6'`,
  )
  console.log(`Banco renombrado: ${banc.rowCount}.`)

  // "Per repassar": si ya existe el mismo fallo con el tipo nuevo, se suman.
  const fusio = await client.query(
    `UPDATE fallos_alumnes n SET veces = n.veces + v.veces, ultima = greatest(n.ultima, v.ultima)
       FROM fallos_alumnes v
      WHERE v.tipo = $1 AND n.tipo = $2 AND n.alumne_id = v.alumne_id AND n.enunciado = v.enunciado`,
    [VELL, NOU],
  )
  await client.query(
    `DELETE FROM fallos_alumnes v USING fallos_alumnes n
      WHERE v.tipo = $1 AND n.tipo = $2 AND n.alumne_id = v.alumne_id AND n.enunciado = v.enunciado`,
    [VELL, NOU],
  )
  const fallos = await client.query('UPDATE fallos_alumnes SET tipo = $2 WHERE tipo = $1', [VELL, NOU])
  console.log(`"Per repassar": ${fallos.rowCount} fallos renombrados, ${fusio.rowCount} fusionados.`)

  const { rows: queden } = await client.query(
    `SELECT (SELECT count(*)::int FROM modos WHERE operaciones::text LIKE $1 OR params::text LIKE $1 OR nivells::text LIKE $1) AS modos,
            (SELECT count(*)::int FROM fallos_alumnes WHERE tipo = $2) AS fallos`,
    [`%${VELL}%`, VELL],
  )
  if (queden[0].modos || queden[0].fallos) throw new Error(`quedan restos de ${VELL}: ${JSON.stringify(queden[0])}`)

  await client.query(aplica ? 'COMMIT' : 'ROLLBACK')
  console.log(`\nEsquema "${ESQUEMA}". ${aplica ? 'Guardado.' : 'Prueba: no se ha guardado nada (usa --aplica).'}`)
} catch (e) {
  await client.query('ROLLBACK')
  throw e
} finally {
  client.release()
  await pool.end()
}
