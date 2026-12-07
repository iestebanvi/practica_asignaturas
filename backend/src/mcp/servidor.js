import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import {
  abastDe,
  llistarCursos,
  llistarTemes,
  veureTema,
  llistarPreguntes,
  historial,
  catalegTipus,
  ErrorTema,
  MAX_PREGUNTES,
} from '../temes/consulta.js'
import {
  creaAssignatura,
  creaTema,
  editaTema,
  configuraNivells,
  creaPreguntes,
  editaPregunta,
  desactivaPreguntes,
  importaCsv,
  publica,
} from '../temes/escriptura.js'

// Servidor MCP para agentes de IA (Claude Code con un token de la consola).
// Se crea uno por petición (sin estado) con el token ya comprobado: cada
// herramienta solo ve (y cambia) las asignaturas del token. Lectura (M1) y
// escritura (M2). Ver docs/planes/plan-consola-i-mcp.md §4, §7.2 y §7.4.

const INSTRUCCIONS = `Web de pràctica per a alumnes de primària (Catalunya). Interfície en català.
Estructura: curs (1r–6è) → assignatura (Mates, Català, Medi…) → tema (el que practica l'alumne, p. ex. "Expedient 1492").
Un tema té:
- tipus d'exercici: alguns es generen sols (sumes, fraccions…), altres treuen les preguntes d'un banc;
- fins a 3 nivells (cadascun amb els seus tipus, paràmetres de dificultat i descripció; el 2 i el 3 poden estar tancats);
- un banc de preguntes (si en fa servir), amb apartats numerats i amb nom. Un banc es pot compartir entre temes.
Comença per llista_cursos o llista_temes; els ids serveixen per a les altres eines. Abans de crear un tema, mira cataleg_tipus.

Regles per escriure:
- Tot el que crees (assignatures, temes, preguntes) neix en ESBORRANY: els alumnes no ho veuen.
- Només fes servir l'eina publica quan el professor t'ho hagi demanat explícitament en aquesta conversa. Si no ho ha dit, pregunta-li.
- Les correccions d'allò que ja està publicat (edita_tema, configura_nivells, edita_pregunta) s'apliquen al moment i els alumnes les veuen; queden a l'historial i es poden desfer.
- No es pot esborrar res: desactiva_preguntes amaga preguntes.
- Les preguntes, en català (o en la llengua de l'assignatura), adequades al curs. En opció múltiple, la resposta ha de ser exactament una de les opcions.
- Els tipus d'exercici nous no es poden crear: s'han de programar.`

const resposta = (dades) => ({ content: [{ type: 'text', text: JSON.stringify(dades) }] })
const error = (missatge) => ({ content: [{ type: 'text', text: missatge }], isError: true })

// Los errores esperados (no existe, falta un dato) vuelven al agente con su
// mensaje; los demás, sin detalles internos.
function eina(fn) {
  return async (args) => {
    try {
      return resposta(await fn(args))
    } catch (err) {
      if (err instanceof ErrorTema) return error(err.message)
      console.error('Error en una eina MCP:', err.message)
      return error('Error intern. Torna-ho a provar més tard.')
    }
  }
}

const LECTURA = { readOnlyHint: true, openWorldHint: false }

export function crearServidorMcp(token) {
  const abast = abastDe(token)
  const servidor = new McpServer({ name: 'practica', version: '1.0.0' }, { instructions: INSTRUCCIONS })

  servidor.registerTool(
    'llista_cursos',
    {
      title: 'Cursos i assignatures',
      description: 'Llista els cursos amb les seves assignatures (id, nom, si està activa i quants temes té). Només les que pot veure aquest token.',
      annotations: LECTURA,
    },
    eina(() => llistarCursos(abast)),
  )

  servidor.registerTool(
    'llista_temes',
    {
      title: 'Temes',
      description:
        "Llista els temes d'un curs i/o d'una assignatura (o tots): id, nom, si està actiu, ruta a la web, tipus d'exercici, quants nivells té i el seu banc de preguntes amb quantes en té.",
      inputSchema: {
        curs_id: z.number().int().optional().describe('Id del curs (de llista_cursos)'),
        assignatura_id: z.number().int().optional().describe("Id de l'assignatura (de llista_cursos)"),
      },
      annotations: LECTURA,
    },
    eina(({ curs_id, assignatura_id }) => llistarTemes(abast, { cursId: curs_id, assignaturaId: assignatura_id })),
  )

  servidor.registerTool(
    'veure_tema',
    {
      title: 'Fitxa d’un tema',
      description:
        "Tot d'un tema: nivells (tipus, paràmetres, descripció, obert o tancat), mida del bloc, i el banc de preguntes amb el format, els apartats (número, nom, quantes preguntes) i quins altres temes el comparteixen.",
      inputSchema: { tema_id: z.number().int().describe('Id del tema (de llista_temes)') },
      annotations: LECTURA,
    },
    eina(({ tema_id }) => veureTema(abast, tema_id)),
  )

  servidor.registerTool(
    'llista_preguntes',
    {
      title: 'Preguntes d’un tema',
      description: `Preguntes del banc d'un tema (també les desactivades), amb filtres. Retorna el total i una pàgina (màxim ${MAX_PREGUNTES}).`,
      inputSchema: {
        tema_id: z.number().int().describe('Id del tema'),
        apartat: z.number().int().min(1).max(99).optional().describe("Només les d'aquest apartat"),
        text: z.string().max(200).optional().describe("Només les que continguin aquest text (a l'enunciat, la resposta o les opcions)"),
        estat: z.enum(['totes', 'actives', 'inactives', 'esborranys']).optional().describe('Per defecte, totes. Inactives inclou els esborranys'),
        limit: z.number().int().min(1).max(MAX_PREGUNTES).optional().describe('Per defecte, 50'),
        offset: z.number().int().min(0).optional(),
      },
      annotations: LECTURA,
    },
    eina(({ tema_id, ...filtres }) => llistarPreguntes(abast, { temaId: tema_id, ...filtres })),
  )

  servidor.registerTool(
    'cataleg_tipus',
    {
      title: "Catàleg de tipus d'exercici",
      description:
        "Tipus d'exercici que existeixen, per grups: si es generen sols o treuen les preguntes d'un banc (i de quin format), i els seus paràmetres de dificultat. Els tipus nous s'han de programar: no es poden crear des d'aquí.",
      inputSchema: { cerca: z.string().max(60).optional().describe('Filtra per grup, id o nom (p. ex. "fracc", "accents", "banc")') },
      annotations: LECTURA,
    },
    eina(({ cerca }) => catalegTipus({ cerca })),
  )

  servidor.registerTool(
    'historial',
    {
      title: 'Historial de canvis',
      description:
        "Últims canvis d'un tema (el tema, el seu banc i les seves preguntes): quan, qui (consola o token:<nom>), què i com estava abans i després. Sense tema_id, els de tot (només amb token d'administrador).",
      inputSchema: {
        tema_id: z.number().int().optional(),
        limit: z.number().int().min(1).max(100).optional().describe('Per defecte, 20'),
      },
      annotations: LECTURA,
    },
    eina(({ tema_id, limit }) => historial(abast, { temaId: tema_id, limit })),
  )

  // ——— Escritura (M2) ———
  const ESCRIPTURA = { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  const EDICIO = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false }
  const nivellSchema = z.object({
    tipus: z.array(z.string()).min(1).describe("Ids de cataleg_tipus"),
    params: z.record(z.string(), z.record(z.string(), z.unknown())).optional().describe('Per tipus: { "fraccio-suma": { "denominadorMax": 10 } }'),
    descripcio: z.string().max(200).optional().describe("Què inclou el nivell (la veu l'alumne)"),
    obert: z.boolean().optional().describe("Si l'alumne hi pot entrar (per defecte, sí)"),
  })
  const apartatsSchema = z
    .array(z.object({ num: z.number().int().min(1).max(99), nom: z.string().min(1).max(60) }))
    .describe('Llista sencera dels apartats amb nom (substitueix la que hi hagi)')
  const preguntaSchema = z.object({
    enunciat: z.string().min(1).max(1000),
    resposta: z.union([z.string(), z.number()]).describe("En opció múltiple, el text exacte d'una de les opcions"),
    opcions: z.array(z.string()).min(2).max(6).optional().describe('Només en opció múltiple: totes les opcions, també la correcta'),
    apartat: z.number().int().min(1).max(99).optional(),
  })

  servidor.registerTool(
    'crea_assignatura',
    {
      title: 'Crear una assignatura',
      description: "Crea una assignatura en un curs, en esborrany. Només amb token d'administrador. Després s'hi poden crear temes.",
      inputSchema: {
        curs_id: z.number().int(),
        nom: z.string().min(1).max(60),
        slug: z.string().describe("Adreça a la web: minúscules sense accents, números i guions (p. ex. 'musica')"),
        icona: z.string().max(8).optional().describe('Un emoji'),
        color: z.string().optional().describe('Color dels botons, #rrggbb'),
      },
      annotations: ESCRIPTURA,
    },
    eina((args) => creaAssignatura(token, args)),
  )

  servidor.registerTool(
    'crea_tema',
    {
      title: 'Crear un tema',
      description:
        "Crea un tema en una assignatura, en esborrany. Els tipus i paràmetres surten de cataleg_tipus. Si els tipus fan servir banc, se'n crea un de nou (amb els apartats que diguis) o se'n reutilitza un (banc_id). Després: crea_preguntes.",
      inputSchema: {
        assignatura_id: z.number().int(),
        nom: z.string().min(1).max(60),
        slug: z.string().describe("Adreça a la web dins l'assignatura: minúscules sense accents, números i guions"),
        tipus: z.array(z.string()).min(1).describe('Tipus del nivell 1 (ids de cataleg_tipus)'),
        params: nivellSchema.shape.params,
        descripcio: z.string().max(200).optional().describe('Descripció del nivell 1'),
        bloc: z.number().int().min(5).max(100).optional().describe('Preguntes per bloc (si no, les del curs)'),
        nivells: z.array(nivellSchema).max(2).optional().describe('Nivells 2 i 3'),
        banc: z
          .object({
            banc_id: z.number().int().optional().describe("Reutilitzar el banc d'un altre tema"),
            nou: z.object({ nom: z.string().max(80).optional(), apartats: apartatsSchema.optional() }).optional(),
          })
          .optional(),
      },
      annotations: ESCRIPTURA,
    },
    eina((args) => creaTema(token, args)),
  )

  servidor.registerTool(
    'edita_tema',
    {
      title: 'Editar un tema',
      description:
        "Canvia el nom, la descripció del nivell 1, les preguntes per bloc o els noms dels apartats del banc. S'aplica al moment (si el tema està publicat, els alumnes ho veuen).",
      inputSchema: {
        tema_id: z.number().int(),
        nom: z.string().min(1).max(60).optional(),
        descripcio: z.string().max(200).nullable().optional(),
        bloc: z.number().int().min(5).max(100).nullable().optional().describe('null = les del curs'),
        apartats: apartatsSchema.optional(),
      },
      annotations: EDICIO,
    },
    eina((args) => editaTema(token, args)),
  )

  servidor.registerTool(
    'configura_nivells',
    {
      title: 'Configurar els nivells',
      description:
        "Canvia els tipus, paràmetres i descripció del nivell 1 i/o els nivells 2 i 3 (la llista sencera: els que no hi siguin desapareixen). Si canvies els tipus, envia també els params que vulguis mantenir. S'aplica al moment.",
      inputSchema: {
        tema_id: z.number().int(),
        tipus: z.array(z.string()).min(1).optional(),
        params: nivellSchema.shape.params,
        descripcio: z.string().max(200).nullable().optional(),
        nivells: z.array(nivellSchema).max(2).optional(),
      },
      annotations: EDICIO,
    },
    eina((args) => configuraNivells(token, args)),
  )

  servidor.registerTool(
    'crea_preguntes',
    {
      title: 'Crear preguntes',
      description: `Afegeix preguntes al banc d'un tema (màxim ${MAX_PREGUNTES} per crida), en esborrany. Es validen totes: si alguna falla, no se'n crea cap. El format (veure_tema → banc.format) decideix els camps: opció múltiple amb "opcions"; numèrica amb una resposta numèrica; traducció amb la paraula en anglès i la resposta en català.`,
      inputSchema: { tema_id: z.number().int(), preguntes: z.array(preguntaSchema).min(1).max(MAX_PREGUNTES) },
      annotations: ESCRIPTURA,
    },
    eina((args) => creaPreguntes(token, args)),
  )

  servidor.registerTool(
    'edita_pregunta',
    {
      title: 'Corregir una pregunta',
      description: "Corregeix una pregunta (només els camps que s'envien). S'aplica al moment, també si està publicada.",
      inputSchema: { pregunta_id: z.number().int(), ...preguntaSchema.partial().shape },
      annotations: EDICIO,
    },
    eina((args) => editaPregunta(token, args)),
  )

  servidor.registerTool(
    'desactiva_preguntes',
    {
      title: 'Desactivar preguntes',
      description: 'Amaga preguntes als alumnes (no les esborra; es poden tornar a activar des de la consola).',
      inputSchema: { preguntes: z.array(z.number().int()).min(1).max(MAX_PREGUNTES).describe('Ids de les preguntes') },
      annotations: EDICIO,
    },
    eina((args) => desactivaPreguntes(token, args)),
  )

  servidor.registerTool(
    'importa_csv',
    {
      title: 'Importar preguntes (text)',
      description: `Importa preguntes en el format de la consola: una per línia, camps separats per ";" (opció múltiple: [apartat;]enunciat;correcta;incorrecta;…; numèrica i traducció: enunciat;resposta). Sense importa: true, només en fa la vista prèvia. Les repetides es descarten. Màxim ${MAX_PREGUNTES} línies; entren en esborrany.`,
      inputSchema: { tema_id: z.number().int(), text: z.string().min(1).max(200000), importa: z.boolean().optional() },
      annotations: ESCRIPTURA,
    },
    eina((args) => importaCsv(token, args)),
  )

  servidor.registerTool(
    'publica',
    {
      title: 'Publicar (els alumnes ho veuran)',
      description:
        "Fa visible als alumnes un tema (el tema i totes les seves preguntes en esborrany), només unes preguntes en esborrany (preguntes) o una assignatura. UTILITZA-LA NOMÉS SI EL PROFESSOR HO HA DEMANAT EXPLÍCITAMENT en aquesta conversa; si no, pregunta-li abans.",
      inputSchema: {
        tema_id: z.number().int().optional(),
        preguntes: z.array(z.number().int()).min(1).max(MAX_PREGUNTES).optional().describe('Només aquestes preguntes (del tema)'),
        assignatura_id: z.number().int().optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    eina((args) => publica(token, args)),
  )

  return servidor
}
