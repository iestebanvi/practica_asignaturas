import { nomAutor } from './historial.js'

// Asistente "Nou tema" (C4) y lo que lo rodea: qué crea cada opción, la orden
// para un agente y la lista "Pendent de revisar". Ver docs/planes/plan-consola-i-mcp.md §10.

// Qué se practica → tipos del tema (y niveles). "generats" los elige el
// profesor en el catálogo; "copia" copia otro tema.
export const OPCIONS_TEMA = {
  test: { tipus: ['medi-test'], ambApartats: true },
  vocabulari: { tipus: ['vocabulario'], nivells: [{ tipus: ['vocabulario-escrito'], obert: true }] },
  problemes: { tipus: ['problema'] },
  generats: {},
  copia: {},
}

// "Ossos\nMúsculs" → [{ num: 1, nom: 'Ossos' }, { num: 2, nom: 'Músculs' }]
export const apartatsDeText = (text) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((nom, i) => ({ num: i + 1, nom }))

// Cuerpo de POST /api/admin/temes (todas las opciones menos "copia").
export function dadesNouTema({ opcio, assignaturaId, nom, slug, color, tipusGenerats = [], apartatsText = '' }) {
  const def = OPCIONS_TEMA[opcio]
  const apartats = def.ambApartats ? apartatsDeText(apartatsText) : []
  return {
    assignatura_id: assignaturaId,
    nom,
    slug,
    ...(color ? { color } : {}),
    tipus: opcio === 'generats' ? tipusGenerats : def.tipus,
    ...(def.nivells ? { nivells: def.nivells } : {}),
    ...(apartats.length ? { apartats } : {}),
  }
}

const QUE_PREGUNTES = {
  opcio_multiple: 'preguntes tipus test (enunciat i 4 o 5 opcions, només una de correcta)',
  traduccio: 'paraules de vocabulari (la paraula en anglès i la traducció al català)',
  numerica: 'problemes amb resposta numèrica',
}

// Orden para Claude Code con el MCP: crear las preguntas del tema en borrador.
export function ordreAgent(tema) {
  const apartats = (tema.banc?.apartats ?? []).filter((a) => a.num !== null && a.nom)
  const repartiment = apartats.length
    ? ` Reparteix-les pels apartats: ${apartats.map((a) => `${a.num} ${a.nom}`).join(', ')}.`
    : ''
  return (
    `Amb el servidor MCP «practica», al tema ${tema.id} («${tema.nom}», ${tema.assignatura.nom} de ${tema.curs.nom}) ` +
    `crea ${QUE_PREGUNTES[tema.banc?.format] ?? 'preguntes'} a partir dels apunts que t'enganxo a sota.${repartiment} ` +
    `Deixa-les en esborrany, que les revisaré abans de publicar-les.\n\nEls apunts:\n[Enganxa'ls aquí]`
  )
}

// Pasos de un tema sin publicar: [{ pas, fet }]. "provat": si ya se ha probado.
export function seguentsPassos(tema, { provat = false } = {}) {
  return [
    ...(tema.banc ? [{ pas: 'preguntes', fet: tema.banc.preguntes > 0 }] : []),
    { pas: 'nivells', fet: Boolean(tema.nivells[0]?.descripcio) },
    { pas: 'prova', fet: provat },
    { pas: 'publica', fet: tema.actiu },
  ]
}

// Temas de un curso por revisar: sin publicar, o con borradores de un agente.
export function pendentsDeRevisar(curs) {
  return curs.assignatures.flatMap((a) =>
    a.temes
      .filter((t) => !t.actiu || t.banc?.esborranys > 0)
      .map((t) => ({
        id: t.id,
        assignatura: a.nom,
        tema: t.nom,
        noPublicat: !t.actiu,
        esborranys: t.banc?.esborranys ?? 0,
        autors: (t.banc?.esborranysDe ?? []).map(nomAutor),
      })),
  )
}
