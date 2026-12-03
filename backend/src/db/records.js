import { pool } from './cliente.js'

// Un bloque "cuenta" para el ranking y para los blocs fets si acierta al menos
// la mitad de las preguntas (así responder al azar no sirve para subir).
export const BLOC_VALID = 'b.aciertos * 2 >= b.preguntas'

// Clave de un modo y nivel: "asignatura/modo" para el nivel 1 y
// "asignatura/modo/2" (o /3) para los otros.
const CLAU = `a.slug || '/' || m.slug || CASE WHEN b.nivell > 1 THEN '/' || b.nivell ELSE '' END`

// Solo cuentan los modos activos de asignaturas activas del curso.
const BLOCS_CURS = `
    FROM blocs b
    JOIN modos m ON m.id = b.modo_id AND m.activo
    JOIN asignaturas a ON a.id = m.asignatura_id AND a.activo
   WHERE a.curso_id = $1`

// Récord personal: el mejor bloque de cada alumno en cada modo y nivel (más
// puntos; si empatan, más aciertos; si no, el más antiguo), válido o no.
const MILLORS = `
  SELECT DISTINCT ON (b.alumne_id, b.modo_id, b.nivell)
         b.alumne_id, b.modo_id, b.nivell, b.puntos, b.aciertos, b.preguntas, ${CLAU} AS clau
  ${BLOCS_CURS}
   ORDER BY b.alumne_id, b.modo_id, b.nivell, b.puntos DESC, b.aciertos DESC, b.creat_en ASC`

// Puntuación del curso: por alumno, modo y nivel, la suma de sus 3 mejores
// bloques válidos (suma), cuántos bloques válidos lleva (blocs) y su mejor
// bloque válido (millor, aciertos, preguntas); "fins" es cuándo llegó a esa suma.
const CONSTANCIA = `
  SELECT alumne_id, modo_id, nivell, clau,
         sum(puntos) FILTER (WHERE ordre <= 3)::int AS suma,
         count(*)::int AS blocs,
         sum(aciertos) FILTER (WHERE ordre <= 3)::int AS aciertos_suma,
         max(puntos) FILTER (WHERE ordre = 1)::int AS millor,
         max(aciertos) FILTER (WHERE ordre = 1)::int AS aciertos,
         max(preguntas) FILTER (WHERE ordre = 1)::int AS preguntas,
         max(creat_en) FILTER (WHERE ordre <= 3) AS fins
    FROM (
      SELECT b.alumne_id, b.modo_id, b.nivell, b.puntos, b.aciertos, b.preguntas, b.creat_en, ${CLAU} AS clau,
             row_number() OVER (PARTITION BY b.alumne_id, b.modo_id, b.nivell
                                ORDER BY b.puntos DESC, b.aciertos DESC, b.creat_en ASC) AS ordre
      ${BLOCS_CURS} AND ${BLOC_VALID}
    ) v
   GROUP BY alumne_id, modo_id, nivell, clau`

// Récords de un alumno: { "asignatura/modo": { puntos, aciertos, preguntas, blocs, suma } }
// (puntos/aciertos/preguntas: su mejor bloque; blocs y suma: solo los válidos).
export async function recordsAlumne(cursoId, alumneId) {
  const { rows } = await pool.query(
    `SELECT m.clau, m.puntos, m.aciertos, m.preguntas, COALESCE(c.blocs, 0) AS blocs, COALESCE(c.suma, 0) AS suma
       FROM (${MILLORS}) m
       LEFT JOIN (${CONSTANCIA}) c USING (alumne_id, modo_id, nivell)
      WHERE m.alumne_id = $2`,
    [cursoId, alumneId],
  )
  return Object.fromEntries(rows.map(({ clau, ...r }) => [clau, r]))
}

// Los "limite" mejores àlies de cada modo del curso, por la suma de sus 3
// mejores bloques válidos:
// { "asignatura/modo": [{ posicio, alies, puntos (suma), millor, aciertos, preguntas, blocs }] }.
export async function recordsCurs(cursoId, limite = 10) {
  const { rows } = await pool.query(
    `SELECT clau, posicio::int, alies, puntos, millor, aciertos, preguntas, blocs FROM (
       SELECT c.clau, c.suma AS puntos, c.millor, c.aciertos, c.preguntas, c.blocs, al.alies,
              row_number() OVER (PARTITION BY c.modo_id, c.nivell
                                 ORDER BY c.suma DESC, c.millor DESC, c.aciertos_suma DESC, c.fins ASC) AS posicio
         FROM (${CONSTANCIA}) c JOIN alumnes al ON al.id = c.alumne_id
     ) r
     WHERE posicio <= $2
     ORDER BY clau, posicio`,
    [cursoId, limite],
  )
  const resultado = {}
  for (const { clau, ...fila } of rows) (resultado[clau] ??= []).push(fila)
  return resultado
}

// ¿Tiene el curso activos los récords del curso? (Por defecto, sí.)
export async function recordsCursActius(cursoId) {
  const { rows } = await pool.query("SELECT COALESCE((config->>'recordsCurs')::boolean, true) AS actius FROM cursos WHERE id = $1", [
    cursoId,
  ])
  return rows[0]?.actius ?? false
}
