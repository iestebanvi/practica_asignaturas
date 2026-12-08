import { pool } from '../db/cliente.js'
import { crear as crearEstructura, actualizar as actualizarEstructura } from '../db/estructura.js'
import { crearModo, actualizarModo, crearBanco, actualizarBanco, borrarBanco } from '../db/modos.js'
import { actualizarPregunta, crearPreguntes, publicarPreguntes } from '../db/preguntas.js'
import { importarPreguntas } from '../db/importar.js'
import { registrarCanvi } from '../db/canvis.js'
import { validarModo } from '../validacion/modos.js'
import { abastDe, modoVisible, veureTema, ErrorTema, NoTrobat, MAX_PREGUNTES } from './consulta.js'

// Escrituras de los agentes (MCP), con las mismas validaciones que la consola
// (se reutilizan las funciones de db/) y cada cambio en el historial con el
// autor "token:<nom>". Lo nuevo nace en borrador (inactivo) y solo "publica"
// lo enseña a los alumnos; corregir lo ya publicado se aplica al momento.
// Nada se borra. Ver docs/planes/plan-consola-i-mcp.md §7.4.

export const AVIS_ESBORRANY =
  'Queda en esborrany: els alumnes encara no ho veuen. Només es publica si el professor ho demana explícitament (eina publica).'

// Quien escribe: un token del MCP ({ rol, nom, assignatures }) o la consola
// (ACTOR_CONSOLA). En el historial, "token:<nom>" o "consola".
const autorDe = (token) => token.autor ?? `token:${token.nom}`

export const ACTOR_CONSOLA = { rol: 'admin', autor: 'consola', assignatures: [] }

// Nombres de los campos internos → los que usa el agente.
const CAMPS = {
  nombre: 'nom',
  operaciones: 'tipus',
  bancoId: 'banc',
  enunciado: 'enunciat',
  respuesta: 'resposta',
  opciones: 'opcions',
  tema: 'apartat',
  icono: 'icona',
}

export class ErrorValidacio extends ErrorTema {
  constructor(errores, prefix = 'No és vàlid') {
    super(`${prefix}: ${Object.entries(errores).map(([camp, msg]) => `${CAMPS[camp] ?? camp}: ${msg}`).join(' ')}`)
    // Por campo, con los nombres del agente (la consola los enseña bajo cada campo).
    this.camps = Object.fromEntries(Object.entries(errores).map(([camp, msg]) => [CAMPS[camp] ?? camp, msg]))
  }
}

// Niveles 2 y 3 en el formato del agente → el de la BD.
const nivellsBd = (nivells) =>
  nivells?.map(({ tipus, params, descripcio, obert }) => ({ operaciones: tipus, params, descripcio, obert }))

// Sin claves undefined: los cambios parciales solo llevan lo que se envía.
const definits = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))

// Un profesor solo cambia un banco si todos los temas que lo usan son de sus
// asignaturas (un banco compartido es de todas). Si no ve ninguno, no existe.
async function comprovarBanc(abast, bancoId, que = 'tema') {
  if (!abast) return
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n, (count(*) FILTER (WHERE asignatura_id = ANY($2)))::int AS seus
       FROM modos WHERE banco_id = $1`,
    [bancoId, abast],
  )
  if (!rows[0].seus) throw new NoTrobat(que)
  if (rows[0].seus < rows[0].n) {
    throw new ErrorTema("Aquest banc el comparteixen temes d'assignatures que no són teves: no el pots canviar.")
  }
}

async function temaAmbBanc(abast, temaId) {
  const m = await modoVisible(abast, temaId)
  if (!m.banco_id) throw new ErrorTema('Aquest tema no fa servir banc de preguntes: les preguntes es generen soles.')
  await comprovarBanc(abast, m.banco_id)
  return m
}

async function assignaturaVisible(abast, id) {
  const { rows } = await pool.query(
    `SELECT a.id::int, a.slug, a.nombre, a.color, a.activo, c.slug AS curs_slug, c.activo AS curs_actiu
       FROM asignaturas a JOIN cursos c ON c.id = a.curso_id
      WHERE a.id = $1 AND ($2::bigint[] IS NULL OR a.id = ANY($2))`,
    [id, abast],
  )
  if (!rows.length) throw new NoTrobat('assignatura')
  return rows[0]
}

// Lo que impide que los alumnos vean un tema aunque esté publicado.
function avisosVisibilitat(tema, assignatura) {
  const avisos = []
  if (!assignatura.activo) avisos.push("L'assignatura encara no està publicada: els alumnes no la veuen.")
  if (!assignatura.curs_actiu) avisos.push('El curs no està actiu: els alumnes no el veuen.')
  if (!tema.actiu) avisos.push('El tema no està publicat.')
  return avisos
}

// Identificador del banco: assignatura-tema-curso ("medi-expedient-1492-6"),
// con un número al final si ya existe.
async function slugBancLliure(assignatura, temaSlug) {
  const base = `${assignatura.slug}-${temaSlug}-${assignatura.curs_slug.split('-')[0]}`
  const { rows } = await pool.query('SELECT slug FROM bancos WHERE slug = $1 OR slug LIKE $2', [base, `${base}-%`])
  const usats = new Set(rows.map((r) => r.slug))
  if (!usats.has(base)) return base
  let n = 2
  while (usats.has(`${base}-${n}`)) n++
  return `${base}-${n}`
}

// ——— Asignaturas (solo administrador) ———

export async function creaAssignatura(token, { curs_id, nom, slug, icona, color }) {
  if (token.rol !== 'admin') throw new ErrorTema("Només un token d'administrador pot crear assignatures.")
  const r = await crearEstructura(
    'asignatura',
    definits({ nombre: nom, slug, icono: icona, color, activo: false }),
    curs_id,
    { autor: autorDe(token) },
  )
  if (!r) throw new NoTrobat('curs')
  if (r.errores) throw new ErrorValidacio(r.errores)
  return { assignatura: r.fila, avís: AVIS_ESBORRANY }
}

// ——— Temas ———

export async function creaTema(token, { assignatura_id, nom, slug, color, tipus, params, descripcio, bloc, nivells, banc }) {
  const abast = abastDe(token)
  const autor = autorDe(token)
  const assignatura = await assignaturaVisible(abast, assignatura_id)
  const datos = definits({
    nombre: nom,
    slug,
    color: color ?? assignatura.color,
    operaciones: tipus,
    params,
    descripcio,
    bloc,
    nivells: nivellsBd(nivells),
    activo: false,
  })

  // Primero se valida el tema (con un banco provisional), para no dejar un
  // banco creado si el tema no es válido.
  const previ = validarModo({ ...datos, bancoId: 0 }, { creando: true })
  if (previ.errores) throw new ErrorValidacio(previ.errores)
  const format = previ.formatoBanco

  let bancoId = null
  let bancNou = null
  if (!format) {
    if (banc) throw new ErrorTema("Aquests tipus d'exercici es generen sols: el tema no necessita banc.")
  } else if (banc?.banc_id) {
    const { rows } = await pool.query('SELECT formato FROM bancos WHERE id = $1', [banc.banc_id])
    if (!rows.length) throw new NoTrobat('banc')
    await comprovarBanc(abast, banc.banc_id, 'banc')
    if (rows[0].formato !== format) throw new ErrorTema(`El banc és de format ${rows[0].formato} i aquests tipus en necessiten un de ${format}.`)
    bancoId = banc.banc_id
  } else {
    const r = await crearBanco(
      definits({
        slug: await slugBancLliure(assignatura, previ.valores.slug),
        nombre: banc?.nou?.nom ?? `${assignatura.nombre}: ${previ.valores.nombre}`,
        formato: format,
        apartats: banc?.nou?.apartats,
      }),
      { autor },
    )
    if (r.errores) throw new ErrorValidacio(r.errores, 'El banc no és vàlid')
    bancNou = r.fila
    bancoId = r.fila.id
  }

  const r = await crearModo(assignatura.id, { ...datos, bancoId }, { autor })
  if (r?.errores) {
    if (bancNou) await borrarBanco(bancNou.id, { autor })
    throw new ErrorValidacio(r.errores)
  }
  return { tema: await veureTema(abast, r.fila.id), avís: AVIS_ESBORRANY }
}

// Copia de un tema (consola, C4): los mismos niveles, tipos, dificultad,
// descripción y bloque, en borrador. Si tiene banco, las preguntas se copian a
// un banco nuevo (con los nombres de los apartados): la copia es independiente.
export async function copiaTema(token, { tema_id, assignatura_id, nom, slug }) {
  const abast = abastDe(token)
  const autor = autorDe(token)
  const origen = await modoVisible(abast, tema_id)
  const assignatura = await assignaturaVisible(abast, assignatura_id)
  const datos = {
    nombre: nom,
    slug,
    color: origen.color,
    operaciones: origen.operaciones,
    params: origen.params,
    descripcio: origen.descripcio,
    bloc: origen.bloc,
    nivells: origen.nivells,
    activo: false,
  }
  const previ = validarModo({ ...datos, bancoId: 0 }, { creando: true })
  if (previ.errores) throw new ErrorValidacio(previ.errores)
  const { rows: repetit } = await pool.query('SELECT 1 FROM modos WHERE asignatura_id = $1 AND slug = $2', [assignatura.id, previ.valores.slug])
  if (repetit.length) throw new ErrorValidacio({ slug: 'Ja hi ha un tema amb aquesta adreça en aquesta assignatura.' })

  let bancoId = null
  if (origen.banco_id) {
    const { rows } = await pool.query('SELECT formato, apartats FROM bancos WHERE id = $1', [origen.banco_id])
    const r = await crearBanco(
      { slug: await slugBancLliure(assignatura, previ.valores.slug), nombre: `${assignatura.nombre}: ${previ.valores.nombre}`, formato: rows[0].formato, apartats: rows[0].apartats },
      { autor },
    )
    if (r.errores) throw new ErrorValidacio(r.errores, 'El banc no és vàlid')
    bancoId = r.fila.id
    const { rows: copiades } = await pool.query(
      `INSERT INTO preguntas (banco_id, enunciado, respuesta, opciones, alternativas, tema, activo, esborrany, orden)
       SELECT $1, enunciado, respuesta, opciones, alternativas, tema, activo, esborrany, orden
         FROM preguntas WHERE banco_id = $2 ORDER BY orden, id
       RETURNING id::int`,
      [bancoId, origen.banco_id],
    )
    if (copiades.length) {
      await registrarCanvi({
        autor,
        entitat: 'banco',
        entitatId: bancoId,
        bancoId,
        accio: 'importa',
        despres: { importadas: copiades.length, copiaDe: origen.banco_id, preguntes: copiades.map((p) => p.id) },
      })
    }
  }

  const r = await crearModo(assignatura.id, { ...datos, bancoId }, { autor })
  if (r?.errores) {
    if (bancoId) {
      await pool.query('DELETE FROM preguntas WHERE banco_id = $1', [bancoId])
      await borrarBanco(bancoId, { autor })
    }
    throw new ErrorValidacio(r.errores)
  }
  return { tema: await veureTema(abast, r.fila.id), avís: AVIS_ESBORRANY }
}

// Nombre, descripción del nivel 1, preguntas por bloque y nombres de los
// apartados del banco. Se aplica al momento.
export async function editaTema(token, { tema_id, nom, descripcio, bloc, apartats }) {
  const abast = abastDe(token)
  const autor = autorDe(token)
  const m = await modoVisible(abast, tema_id)
  if (apartats !== undefined) {
    const amb = await temaAmbBanc(abast, tema_id)
    const r = await actualizarBanco(amb.banco_id, { apartats }, { autor })
    if (r.errores) throw new ErrorValidacio(r.errores)
  }
  const canvis = definits({ nombre: nom, descripcio, bloc })
  if (Object.keys(canvis).length) {
    const r = await actualizarModo(m.id, canvis, { autor })
    if (r.errores) throw new ErrorValidacio(r.errores)
  }
  return { tema: await veureTema(abast, m.id) }
}

// Tipos, parámetros y descripción del nivel 1 y los niveles 2 y 3 (la lista
// entera: los que no se envían desaparecen). Se aplica al momento.
export async function configuraNivells(token, { tema_id, tipus, params, descripcio, nivells }) {
  const abast = abastDe(token)
  const m = await modoVisible(abast, tema_id)
  const r = await actualizarModo(
    m.id,
    definits({ operaciones: tipus, params, descripcio, nivells: nivellsBd(nivells) }),
    { autor: autorDe(token) },
  )
  if (r.errores) throw new ErrorValidacio(r.errores)
  return { tema: await veureTema(abast, m.id) }
}

// ——— Preguntas ———

const preguntaBd = ({ enunciat, resposta, opcions, apartat }) =>
  definits({ enunciado: enunciat, respuesta: resposta, opciones: opcions, tema: apartat })

export async function creaPreguntes(token, { tema_id, preguntes }) {
  const abast = abastDe(token)
  const m = await temaAmbBanc(abast, tema_id)
  if (preguntes.length > MAX_PREGUNTES) throw new ErrorTema(`Com a màxim ${MAX_PREGUNTES} preguntes per crida.`)
  const r = await crearPreguntes(m.banco_id, preguntes.map(preguntaBd), { autor: autorDe(token), esborrany: true })
  if (r.errores) {
    const detall = r.errores
      .slice(0, 20)
      .map(({ index, errores }) => `#${index}: ${Object.entries(errores).map(([c, msg]) => `${CAMPS[c] ?? c}: ${msg}`).join(' ')}`)
    throw new ErrorTema(`No s'ha creat cap pregunta. Errors (${r.errores.length}): ${detall.join(' | ')}`)
  }
  const { rows } = await pool.query('SELECT apartats FROM bancos WHERE id = $1', [m.banco_id])
  const ambNom = new Set(rows[0].apartats.map((a) => a.num))
  const senseNom = [...new Set(r.preguntes.map((p) => p.tema).filter((t) => t !== null && !ambNom.has(t)))]
  return {
    creades: r.preguntes.length,
    ids: r.preguntes.map((p) => p.id),
    ...(senseNom.length ? { apartatsSenseNom: senseNom } : {}),
    avís: AVIS_ESBORRANY,
  }
}

// Pregunta → su banco, comprobando que se puede cambiar.
async function bancDePregunta(abast, preguntaId) {
  const { rows } = await pool.query('SELECT banco_id::int AS b FROM preguntas WHERE id = $1', [preguntaId])
  if (!rows.length) throw new NoTrobat('pregunta')
  await comprovarBanc(abast, rows[0].b, 'pregunta')
  return rows[0].b
}

// Se aplica al momento, también si la pregunta ya está publicada.
export async function editaPregunta(token, { pregunta_id, ...camps }) {
  await bancDePregunta(abastDe(token), pregunta_id)
  const r = await actualizarPregunta(pregunta_id, preguntaBd(camps), { autor: autorDe(token) })
  if (r.errores) throw new ErrorValidacio(r.errores)
  return { pregunta: r.pregunta }
}

export async function desactivaPreguntes(token, { preguntes }) {
  // Primero se comprueban todas: o se desactivan todas o ninguna.
  const abast = abastDe(token)
  for (const id of preguntes) await bancDePregunta(abast, id)
  let desactivades = 0
  for (const id of preguntes) {
    const r = await actualizarPregunta(id, { activo: false }, { autor: autorDe(token) })
    if (r?.pregunta) desactivades++
  }
  return { desactivades }
}

// Mismo formato que la importación de la consola (líneas con ";"). Sin
// "importa", solo la vista previa.
export async function importaCsv(token, { tema_id, text, importa = false }) {
  const m = await temaAmbBanc(abastDe(token), tema_id)
  const linies = text.split(/\r?\n/).filter((l) => l.trim()).length
  if (linies > MAX_PREGUNTES + 1) throw new ErrorTema(`Com a màxim ${MAX_PREGUNTES} línies per crida.`)
  const r = await importarPreguntas(m.banco_id, text, { importar: importa, esborrany: true, autor: autorDe(token) })
  const problemes = r.lineas
    .filter((l) => l.estado !== 'ok')
    .map((l) => ({ linia: l.numero, estat: l.estado, text: l.texto, ...(l.errores ? { errors: l.errores } : {}) }))
  return {
    format: r.formato,
    resum: r.resumen,
    importades: r.importadas,
    problemes,
    ...(importa ? { avís: AVIS_ESBORRANY } : { nota: 'Només vista prèvia: torna a cridar amb importa: true per guardar les línies correctes.' }),
  }
}

// ——— Publicar ———

// Solo cuando el profesor lo pide. Un tema entero (el tema y sus preguntas
// en borrador), unas preguntas concretas, o una asignatura.
export async function publica(token, { tema_id, preguntes, assignatura_id }) {
  const abast = abastDe(token)
  const autor = autorDe(token)
  if (assignatura_id !== undefined) {
    if (tema_id !== undefined) throw new ErrorTema('Publica una assignatura o un tema, no les dues coses alhora.')
    const a = await assignaturaVisible(abast, assignatura_id)
    if (!a.activo) await actualizarEstructura('asignatura', a.id, { activo: true }, { autor })
    return { assignatura: a.nombre, publicada: true, ...(a.curs_actiu ? {} : { avisos: ['El curs no està actiu: els alumnes no el veuen.'] }) }
  }
  if (tema_id === undefined) throw new ErrorTema('Indica el tema (o l’assignatura) que vols publicar.')

  const m = await modoVisible(abast, tema_id)
  let publicades = []
  if (m.banco_id) {
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM preguntas WHERE banco_id = $1 AND esborrany', [m.banco_id])
    if (rows[0].n || preguntes) {
      await comprovarBanc(abast, m.banco_id)
      publicades = await publicarPreguntes(m.banco_id, preguntes ?? null, { autor })
    }
  } else if (preguntes) {
    throw new ErrorTema('Aquest tema no té banc de preguntes.')
  }
  // Con una lista de preguntas, solo esas; sin lista, también el tema.
  if (!preguntes && !m.activo) await actualizarModo(m.id, { activo: true }, { autor })

  const tema = await veureTema(abast, m.id)
  const assignatura = await assignaturaVisible(abast, m.asig_id)
  const avisos = avisosVisibilitat(tema, assignatura)
  if (preguntes && publicades.length < preguntes.length) {
    avisos.push(`${preguntes.length - publicades.length} de les preguntes indicades no eren esborranys d'aquest tema (no s'han tocat).`)
  }
  return { tema: tema.nom, actiu: tema.actiu, preguntesPublicades: publicades.length, ...(avisos.length ? { avisos } : {}) }
}
