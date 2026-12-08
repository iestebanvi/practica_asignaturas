import { pool } from '../db/cliente.js'
import { llistarCanvis } from '../db/canvis.js'
import { TIPOS_EJERCICIO } from '../catalogo/tiposEjercicio.js'
import { PARAMETRES } from '../catalogo/parametres.js'
import { NOMS_TIPUS, GRUPS_TIPUS, NOMS_FORMATS } from '../catalogo/nomsTipus.js'

// Capa de temas: lo que ven los agentes (MCP) y, más adelante, la consola
// nueva. Un "tema" es un modo (lo que practica el alumno) con su banco de
// preguntas, sus apartados y sus niveles. Todo se filtra por el alcance del
// token: null = todo (administrador) o la lista de asignaturas del profesor.
// Ver docs/planes/plan-consola-i-mcp.md §7.2.

export const MAX_PREGUNTES = 200

// Errores que se cuentan tal cual a quien llama (en catalán).
export class ErrorTema extends Error {}

// Lo que no existe y lo que no se puede ver responden igual.
export class NoTrobat extends ErrorTema {
  constructor(que = 'tema') {
    super(`Aquest ${que} no existeix o no hi tens accés.`)
  }
}

export const abastDe = (token) => (token.rol === 'admin' ? null : token.assignatures)

const nomTipus = (op) => ({ id: op, nom: NOMS_TIPUS[op] ?? op })

// Cursos con sus asignaturas. El administrador ve también los cursos vacíos;
// un profesor, solo los cursos donde tiene alguna asignatura.
export async function llistarCursos(abast) {
  const { rows } = await pool.query(
    `SELECT c.id::int, c.slug, c.nombre AS nom, c.icono AS icona, c.activo AS actiu,
            COALESCE(json_agg(json_build_object(
              'id', a.id::int, 'slug', a.slug, 'nom', a.nombre, 'activa', a.activo,
              'temes', (SELECT count(*)::int FROM modos m WHERE m.asignatura_id = a.id)
            ) ORDER BY a.orden, a.id) FILTER (WHERE a.id IS NOT NULL), '[]') AS assignatures
       FROM cursos c LEFT JOIN asignaturas a ON a.curso_id = c.id AND ($1::bigint[] IS NULL OR a.id = ANY($1))
      GROUP BY c.id
     HAVING $1::bigint[] IS NULL OR count(a.id) > 0
      ORDER BY c.orden, c.id`,
    [abast],
  )
  return rows
}

// Un curso con todas sus asignaturas (también las vacías) y los temas de
// cada una: la pantalla "Contingut" de la consola. null si no existe.
export async function temesDelCurs(abast, cursId) {
  const { rows: cursos } = await pool.query('SELECT id::int, slug, nombre AS nom, icono AS icona, activo AS actiu, nivel AS nivell FROM cursos WHERE id = $1', [cursId])
  if (!cursos.length) return null
  const [{ rows: assignatures }, temes] = await Promise.all([
    pool.query(
      `SELECT id::int, slug, nombre AS nom, icono AS icona, color, activo AS activa FROM asignaturas
        WHERE curso_id = $1 AND ($2::bigint[] IS NULL OR id = ANY($2)) ORDER BY orden, id`,
      [cursId, abast],
    ),
    llistarTemes(abast, { cursId }),
  ])
  return {
    ...cursos[0],
    assignatures: assignatures.map((a) => ({ ...a, temes: temes.filter((t) => t.assignaturaId === a.id) })),
  }
}

// Temas de un curso y/o una asignatura (o todos los que se ven).
export async function llistarTemes(abast, { cursId, assignaturaId } = {}) {
  const { rows } = await pool.query(
    `SELECT m.id::int, m.slug, m.nombre AS nom, m.activo AS actiu,
            c.nombre AS curs, a.id::int AS "assignaturaId", a.nombre AS assignatura,
            '/' || c.slug || '/' || a.slug || '/' || m.slug AS ruta,
            m.operaciones AS tipus, 1 + jsonb_array_length(m.nivells) AS nivells,
            ARRAY(SELECT (n.i + 1)::int FROM jsonb_array_elements(m.nivells) WITH ORDINALITY AS n(v, i)
                   WHERE NOT COALESCE((n.v->>'obert')::boolean, true) ORDER BY n.i) AS "nivellsTancats",
            CASE WHEN b.id IS NULL THEN NULL ELSE json_build_object(
              'id', b.id::int, 'nom', b.nombre,
              'preguntes', (SELECT count(*)::int FROM preguntas p WHERE p.banco_id = b.id),
              'actives', (SELECT count(*)::int FROM preguntas p WHERE p.banco_id = b.id AND p.activo),
              'esborranys', (SELECT count(*)::int FROM preguntas p WHERE p.banco_id = b.id AND p.esborrany),
              -- Quién dejó los borradores (de crear o importar preguntas en borrador)
              'esborranysDe', (SELECT COALESCE(array_agg(DISTINCT c.autor), '{}') FROM canvis c
                                WHERE c.banco_id = b.id AND (
                                  (c.entitat = 'pregunta' AND c.accio = 'crea'
                                   AND c.entitat_id IN (SELECT p.id FROM preguntas p WHERE p.banco_id = b.id AND p.esborrany))
                                  OR (c.accio = 'importa' AND (c.despres->>'esborrany')::boolean)))
            ) END AS banc
       FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
       LEFT JOIN bancos b ON b.id = m.banco_id
      WHERE ($1::bigint[] IS NULL OR a.id = ANY($1))
        AND ($2::bigint IS NULL OR c.id = $2)
        AND ($3::bigint IS NULL OR a.id = $3)
      ORDER BY c.orden, a.orden, m.orden, m.id`,
    [abast, cursId ?? null, assignaturaId ?? null],
  )
  return rows
}

// Fila del modo con su curso y asignatura; NoTrobat si no se ve.
export async function modoVisible(abast, temaId) {
  const { rows } = await pool.query(
    `SELECT m.*, m.id::int AS id, m.banco_id::int AS banco_id,
            a.id::int AS asig_id, a.nombre AS asig_nom, a.slug AS asig_slug, a.activo AS asig_activa,
            c.id::int AS curs_id, c.nombre AS curs_nom, c.slug AS curs_slug, c.activo AS curs_actiu, c.nivel AS curs_nivell, c.config AS curs_config
       FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
      WHERE m.id = $1 AND ($2::bigint[] IS NULL OR a.id = ANY($2))`,
    [temaId, abast],
  )
  if (!rows.length) throw new NoTrobat()
  return rows[0]
}

const nivell = (num, { operaciones, params, descripcio, obert }) => ({
  num,
  obert,
  descripcio: descripcio ?? null,
  tipus: operaciones.map(nomTipus),
  params: params ?? {},
})

export async function veureTema(abast, temaId) {
  const m = await modoVisible(abast, temaId)
  const tema = {
    id: m.id,
    slug: m.slug,
    nom: m.nombre,
    actiu: m.activo,
    curs: { id: m.curs_id, nom: m.curs_nom, actiu: m.curs_actiu, nivell: m.curs_nivell, bloc: m.curs_config?.bloc ?? null },
    assignatura: { id: m.asig_id, nom: m.asig_nom, activa: m.asig_activa },
    ruta: `/${m.curs_slug}/${m.asig_slug}/${m.slug}`,
    color: m.color,
    preguntesPerBloc: m.bloc,
    nivells: [
      nivell(1, { ...m, obert: true }),
      ...m.nivells.map((n, i) => nivell(i + 2, n)),
    ],
    banc: null,
  }
  if (m.banco_id) {
    const [{ rows: bancs }, { rows: perApartat }, { rows: altres }] = await Promise.all([
      pool.query('SELECT id::int, slug, nombre, formato, apartats FROM bancos WHERE id = $1', [m.banco_id]),
      pool.query(
        `SELECT tema, count(*)::int AS preguntes, (count(*) FILTER (WHERE activo))::int AS actives,
                (count(*) FILTER (WHERE esborrany))::int AS esborranys
           FROM preguntas WHERE banco_id = $1 GROUP BY tema ORDER BY tema NULLS LAST`,
        [m.banco_id],
      ),
      pool.query(
        `SELECT m.id::int, m.nombre AS nom, a.nombre AS assignatura, c.nombre AS curs
           FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
          WHERE m.banco_id = $1 AND m.id <> $2 ORDER BY c.orden, a.orden, m.orden`,
        [m.banco_id, m.id],
      ),
    ])
    const b = bancs[0]
    const noms = new Map(b.apartats.map((ap) => [ap.num, ap.nom]))
    tema.banc = {
      id: b.id,
      slug: b.slug,
      nom: b.nombre,
      format: b.formato,
      preguntes: perApartat.reduce((s, r) => s + r.preguntes, 0),
      actives: perApartat.reduce((s, r) => s + r.actives, 0),
      esborranys: perApartat.reduce((s, r) => s + r.esborranys, 0),
      apartats: [
        // Los que tienen nombre (aunque no tengan preguntas) y los que tienen preguntas.
        ...new Set([...b.apartats.map((ap) => ap.num), ...perApartat.map((r) => r.tema)]),
      ]
        .sort((x, y) => (x ?? 1e9) - (y ?? 1e9))
        .map((num) => {
          const r = perApartat.find((p) => p.tema === num)
          return {
            num,
            nom: num === null ? '(sense apartat)' : noms.get(num) ?? null,
            preguntes: r?.preguntes ?? 0,
            actives: r?.actives ?? 0,
            esborranys: r?.esborranys ?? 0,
          }
        }),
      altresTemes: altres,
    }
  }
  return tema
}

// Ficha del tema para la consola: veureTema + bloques jugados (solo el número)
// y el último cambio (del tema, su banco o sus preguntas).
export async function fitxaTema(abast, temaId) {
  const tema = await veureTema(abast, temaId)
  const [{ rows }, [ultim]] = await Promise.all([
    pool.query('SELECT count(*)::int AS n FROM blocs WHERE modo_id = $1', [tema.id]),
    llistarCanvis({ entitat: 'modo', entitatId: tema.id, bancoId: tema.banc?.id, limit: 1 }),
  ])
  return {
    ...tema,
    blocsJugats: rows[0].n,
    ultimCanvi: ultim ? { quan: ultim.quan, autor: ultim.autor, entitat: ultim.entitat, accio: ultim.accio } : null,
  }
}

// Preguntas del banco de un tema, con filtros y paginación.
export async function llistarPreguntes(abast, { temaId, apartat, text, estat = 'totes', limit = 50, offset = 0 }) {
  const m = await modoVisible(abast, temaId)
  if (!m.banco_id) return { total: 0, preguntes: [], avís: 'Aquest tema no fa servir banc: les preguntes es generen soles.' }
  const limite = Math.min(Math.max(Number(limit) || 50, 1), MAX_PREGUNTES)
  // estat: totes | actives | inactives (también los borradores) | esborranys
  const params = [m.banco_id, apartat ?? null, text ? `%${text}%` : null, estat === 'totes' ? null : estat]
  const filtro = `banco_id = $1 AND ($2::int IS NULL OR tema = $2)
      AND ($3::text IS NULL OR enunciado ILIKE $3 OR respuesta ILIKE $3 OR opciones::text ILIKE $3)
      AND ($4::text IS NULL OR ($4 = 'actives' AND activo) OR ($4 = 'inactives' AND NOT activo) OR ($4 = 'esborranys' AND esborrany))`
  const [{ rows: total }, { rows }] = await Promise.all([
    pool.query(`SELECT count(*)::int AS n FROM preguntas WHERE ${filtro}`, params),
    pool.query(
      `SELECT id::int, orden AS ordre, enunciado AS enunciat, respuesta AS resposta, opciones AS opcions,
              alternativas AS alternatives, tema AS apartat, activo AS activa, esborrany
         FROM preguntas WHERE ${filtro} ORDER BY orden, id LIMIT $5 OFFSET $6`,
      [...params, limite, Math.max(Number(offset) || 0, 0)],
    ),
  ])
  return { total: total[0].n, preguntes: rows }
}

// Últimos cambios de un tema (el modo, su banco y sus preguntas); sin tema,
// los de todo (solo administrador).
export async function historial(abast, { temaId, limit = 20 } = {}) {
  const limite = Math.min(Math.max(Number(limit) || 20, 1), 100)
  if (!temaId) {
    if (abast) throw new ErrorTema('Indica de quin tema vols veure l’historial.')
    return llistarCanvis({ limit: limite })
  }
  const m = await modoVisible(abast, temaId)
  return llistarCanvis({ entitat: 'modo', entitatId: m.id, bancoId: m.banco_id, limit: limite })
}

// Historial de todo (Administració › Historial): los últimos cambios, de
// página en página ("abans" = id del último que ya se tiene), y a qué temas
// tocan (el propio tema, o los que usan el banco del cambio) o a qué curso
// (cambios de cursos y asignaturas), para enlazarlos.
export async function historialGlobal({ limit = 50, abans } = {}) {
  const canvis = await llistarCanvis({ limit: Math.min(Math.max(Number(limit) || 50, 1), 200), abans })
  const ids = (entitat) => canvis.filter((c) => c.entitat === entitat).map((c) => c.entitatId)
  const [{ rows: temes }, { rows: assignatures }, { rows: cursos }] = await Promise.all([
    pool.query(
      `SELECT m.id::int, m.nombre AS nom, m.banco_id::int AS "bancId", c.id::int AS "cursId", c.nombre AS curs, a.nombre AS assignatura
         FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
        WHERE m.id = ANY($1) OR m.banco_id = ANY($2)
        ORDER BY c.orden, a.orden, m.orden, m.id`,
      [ids('modo'), canvis.map((c) => c.bancoId).filter(Boolean)],
    ),
    pool.query('SELECT id::int, curso_id::int AS "cursId" FROM asignaturas WHERE id = ANY($1)', [ids('asignatura')]),
    pool.query('SELECT id::int FROM cursos WHERE id = ANY($1)', [ids('curso')]),
  ])
  const cursDe = (c) => {
    if (c.entitat === 'curso') return cursos.some((x) => x.id === c.entitatId) ? c.entitatId : null
    if (c.entitat === 'asignatura') return assignatures.find((x) => x.id === c.entitatId)?.cursId ?? null
    return null
  }
  return canvis.map((c) => ({
    ...c,
    temes: (c.entitat === 'modo'
      ? temes.filter((t) => t.id === c.entitatId)
      : c.bancoId
        ? temes.filter((t) => t.bancId === c.bancoId)
        : []
    ).map(({ bancId, ...t }) => t),
    cursId: cursDe(c),
  }))
}

// Bancos con cuántas preguntas tienen y qué temas los usan (Administració ›
// Bancs): los compartidos y los que ya no usa ningún tema.
export async function llistarBancs() {
  const { rows } = await pool.query(
    `SELECT b.id::int, b.nombre AS nom, b.formato AS format,
            (SELECT count(*)::int FROM preguntas p WHERE p.banco_id = b.id) AS preguntes,
            COALESCE((
              SELECT json_agg(json_build_object('id', m.id::int, 'nom', m.nombre, 'cursId', c.id::int,
                                                'curs', c.nombre, 'assignatura', a.nombre)
                              ORDER BY c.orden, a.orden, m.orden, m.id)
                FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
               WHERE m.banco_id = b.id
            ), '[]') AS temes
       FROM bancos b ORDER BY b.nombre, b.id`,
  )
  return rows
}

// Catálogo de tipos de ejercicio: por grupos, con el formato de banco que
// necesitan (null = se generan solos) y sus parámetros de dificultad. Se puede
// filtrar por grupo o por tipo (texto que contenga).
export function catalegTipus({ cerca } = {}) {
  const c = cerca?.trim().toLowerCase()
  const grups = GRUPS_TIPUS.map((g) => ({
    grup: g.nom,
    tipus: g.tipus
      .filter((t) => !c || g.nom.toLowerCase().includes(c) || t.includes(c) || NOMS_TIPUS[t].toLowerCase().includes(c))
      .map((t) => ({
        id: t,
        nom: NOMS_TIPUS[t],
        banc: TIPOS_EJERCICIO[t] ? { format: TIPOS_EJERCICIO[t], nom: NOMS_FORMATS[TIPOS_EJERCICIO[t]] } : null,
        ...(PARAMETRES[t] ? { params: PARAMETRES[t] } : {}),
      })),
  })).filter((g) => g.tipus.length)
  return {
    formats: {
      numerica: `${NOMS_FORMATS.numerica}: enunciat (un problema) i resposta, un número (coma o punt decimal).`,
      traduccio: `${NOMS_FORMATS.traduccio}: enunciat (paraula en anglès) i resposta (en català); "alternatives" = altres respostes acceptades.`,
      opcio_multiple: `${NOMS_FORMATS.opcio_multiple}: enunciat, entre 2 i 6 opcions sense repetir, i la resposta ha de ser una de les opcions.`,
    },
    params:
      'Paràmetres de dificultat per tipus. tipus "enter": un nombre entre min i max; "llista": llista de nombres entre min i max; "opcio": un dels "valors". "temes" = només aquests apartats del banc.',
    grups,
  }
}
