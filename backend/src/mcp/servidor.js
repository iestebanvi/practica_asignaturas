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

// Servidor MCP para agentes de IA (Claude Code con un token de la consola).
// Se crea uno por petición (sin estado) con el token ya comprobado: cada
// herramienta solo ve las asignaturas del token. M1: solo lectura.
// Ver docs/planes/plan-consola-i-mcp.md §4 y §7.2.

const INSTRUCCIONS = `Web de pràctica per a alumnes de primària (Catalunya). Interfície en català.
Estructura: curs (1r–6è) → assignatura (Mates, Català, Medi…) → tema (el que practica l'alumne, p. ex. "Expedient 1492").
Un tema té:
- tipus d'exercici: alguns es generen sols (sumes, fraccions…), altres treuen les preguntes d'un banc;
- fins a 3 nivells (cadascun amb els seus tipus, paràmetres de dificultat i descripció; el 2 i el 3 poden estar tancats);
- un banc de preguntes (si en fa servir), amb apartats numerats i amb nom. Un banc es pot compartir entre temes.
Ara mateix l'accés és només de lectura. Comença per llista_cursos o llista_temes; els ids serveixen per a les altres eines.`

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
        estat: z.enum(['totes', 'actives', 'inactives']).optional().describe('Per defecte, totes'),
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

  return servidor
}
