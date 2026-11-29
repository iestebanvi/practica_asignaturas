import { randomInt, mezclar } from './common.js'

// Accents diacrítics (Català, 6è), como en el dossier (pág. 24–28): las 15
// parejas oficiales del IEC (2016) con su significado, frases con huecos
// (muchas del dossier), encontrar la palabra que lleva acento, y las reglas y
// excepciones (plurales, compuestos, lo que ya no lleva acento desde 2016).
// diacritics.test.js comprueba que cada frase marca todas sus palabras
// diacríticas y que todas son de la lista.

const PUNTS = 10

// [amb accent, sense accent, què vol dir amb accent, què vol dir sense]
export const PARELLES = [
  ['bé', 'be', 'el que és bo, o les possessions', 'el xai, o el nom de la lletra b'],
  ['déu', 'deu', 'una divinitat', 'el número 10, o el verb deure'],
  ['és', 'es', 'el verb ser (ell és)', 'el pronom (es renta)'],
  ['mà', 'ma', 'la part del cos', 'la meva (ma mare)'],
  ['més', 'mes', 'una quantitat més gran (+)', 'un mes del calendari'],
  ['món', 'mon', 'el planeta', 'el meu (mon pare)'],
  ['pèl', 'pel', 'un pèl de la pell', 'per + el (passa pel carrer)'],
  ['què', 'que', 'una pregunta (què vols?) o darrere de preposició (de què)', 'la conjunció o el relatiu (diu que vindrà)'],
  ['sé', 'se', 'el verb saber (jo sé)', "el pronom (se'n va)"],
  ['sí', 'si', 'una afirmació (sí, vull)', 'condicional (si plou…) o la nota musical'],
  ['sòl', 'sol', 'el terra', "l'astre del cel, o el verb soler"],
  ['són', 'son', 'el verb ser (ells són)', 'les ganes de dormir, o el seu (son pare)'],
  ['té', 'te', 'el verb tenir (ella té)', 'la infusió, o el pronom (te l’emportes)'],
  ['ús', 'us', "l'acció de fer servir", 'el pronom (us espero)'],
  ['vós', 'vos', 'tractament de respecte (vós sou)', 'el pronom (veure-vos)'],
]
// Los plurales conservan el acento: béns, déus, pèls, sís, sòls
const PLURALS = [
  ['béns', 'bens'],
  ['déus', 'deus'],
  ['pèls', 'pels'],
  ['sís', 'sis'],
  ['sòls', 'sols'],
]

const PARELLA = new Map()
for (const [amb, sense] of [...PARELLES, ...PLURALS]) {
  PARELLA.set(amb, sense)
  PARELLA.set(sense, amb)
}
export const FORMES_DIACRITIQUES = new Set(PARELLA.keys())
export const AMB_ACCENT = new Set([...PARELLES, ...PLURALS].map(([amb]) => amb))

const majuscula = (t) => t[0].toUpperCase() + t.slice(1)
const comLa = (model, t) => (model[0] === model[0].toUpperCase() ? majuscula(t) : t)
// La otra palabra de la pareja, con la misma mayúscula (Té → Te)
export const contraria = (paraula) => comLa(paraula, PARELLA.get(paraula.toLowerCase()))
export const portaAccent = (paraula) => AMB_ACCENT.has(paraula.toLowerCase())
const senseAccent = (paraula) => (portaAccent(paraula) ? contraria(paraula) : paraula)

// Las palabras diacríticas entre corchetes, escritas como tocan.
export const FRASES = [
  // Dossier, exercici 1
  'Dona la [mà] a la teva germana.',
  "El [Déu] d'Israel va donar a Moisès els [deu] manaments.",
  'Aquest [és] el meu gat; [es] diu Xip.',
  '[Us] haig de dir [que] feu un bon [ús] de les vostres capacitats.',
  "En passar [pel] filferro, el gos s'ha enganxat el [pèl].",
  'I [què] vols [que] et digui [si] mai no em fas cas?',
  "[Si] [té] una mica de [te], prengui-se'l.",
  'No [sé] [si] la festa [se] celebrarà avui o demà.',
  'Pensa [que] [si] dius [que] [sí], tots [es] posaran molt contents.',
  "El [mes] d'agost [és] quan fa [més] calor.",
  "Quan [són] les dotze, m'agafa una [son]!",
  'Aquest terreny [és] [sòl] edificable, però no hi toca mai el [sol].',
  // Dossier, exercici 3
  'Tinc molta [son].',
  'Els mitjons [són] al calaix.',
  "En Joan no [es] renta les dents ni s'afaita els [pèls] del bigoti.",
  "L'herbolari [té] moltes herbes remeieres.",
  'Li va dir [que] [sí] mentre caminaven [pel] carrer.',
  "No [sé] per [què] li diu [que] se'n vagi.",
  // Dossier, exercici 4
  'El pastor porta el [be] al corral.',
  'Les persones [més] valentes estan aquí.',
  'Ahir sabies [bé] la cançó.',
  "[Té] tot l'abric mullat.",
  'A les [deu] sortirà el correu.',
  'En resar a [Déu], repiquen les campanes.',
  'Ell em [deu] [deu] euros.',
  '[Què] volies tu? Una barra de pa?',
  'Al [mes] de juliol [sol] fer molta calor.',
  'Aquest jove no [té] [pèl] a la barba.',
  "Volem saber [què] has fet amb els diners [que] t'hem deixat.",
  'No digueu [sí] ni no fins a saber la veritat.',
  // Dossier, exercici 5 i 6
  'Aquella noia [que] [és] tan esportista [es] posa el xandall de bon matí.',
  '[Si] vinc, portaré un pastís de xocolata.',
  'Només [són] les vuit del vespre i ja caic de [son].',
  '[És] [ma] mare la [que] [es] mira la [mà].',
  '[Té] els cabells blancs i el [pèl] de la barba negre.',
  'La Maria [és] [més] alta [que] en Carles.',
  'Aquesta no [és] la Carme.',
  'Ves [pel] camí [més] curt.',
  'Cal fer un bon [ús] dels ordinadors.',
  "No m'agrada gens el [te], així [que] [te] l'emportes ara mateix.",
  '[Què] vols fer aquesta nit?',
  'No [sé] on viu en Joan.',
  'Comprarem un pastís [si] et ve de gust.',
  'Cada dia [és] una nova oportunitat per aprendre.',
  'Nosaltres som quatre i ells [són] [sis].',
  'El [te] vermell no em fa gràcia.',
  'En aquesta habitació no hi toca mai el [sol].',
  'Quan marxi de vacances [us] deixaré unes claus de casa meva.',
  // Per a les formes que surten poc (ma, mon, vos, plurals)
  '[Ma] germana i [mon] cosí viuen a Girona.',
  'Vull fer la volta al [món] en bicicleta.',
  '[Mon] pare diu [que] el [món] [és] molt gran.',
  'Senyor alcalde, [vós] sou molt amable.',
  'Vull veure-[vos] demà a la plaça.',
  'Els antics grecs creien en molts [déus].',
  'Amb els seus [béns] va comprar una casa al poble.',
  'Els [sòls] d’aquesta casa [són] de fusta.',
  'Ha dit dos [sís] ben clars.',
  'El gat [té] molts [pèls] blancs.',
  '[Sé] [que] avui [és] el teu aniversari.',
  'La [son] em fa badallar.',
  'La lletra [be] va després de la a.',
  '[Si] fa [sol], anirem a la platja.',
  'Fa un [mes] [que] no plou.',
  'Ella [té] [més] llibres [que] jo.',
  "El [sol] surt per l'est.",
]

// "[mes] … [més]" → { text, forats: [{ correcta, inici, fi }] }
export function llegirFrase(frase) {
  const forats = []
  let text = ''
  let i = 0
  for (const m of frase.matchAll(/\[([^\]]+)\]/g)) {
    text += frase.slice(i, m.index)
    forats.push({ correcta: m[1], inici: text.length, fi: text.length + m[1].length })
    text += m[1]
    i = m.index + m[0].length
  }
  return { text: text + frase.slice(i), forats }
}

// La frase con unos huecos "___" (los índices de "buits") y el resto tal cual
// o sin acento.
export function ambBuits({ text, forats }, buits, { treureAccents = false } = {}) {
  let r = ''
  let i = 0
  forats.forEach((f, k) => {
    r += text.slice(i, f.inici) + (buits.includes(k) ? '___' : treureAccents ? senseAccent(f.correcta) : f.correcta)
    i = f.fi
  })
  return r + text.slice(i)
}

const FRASES_LLEGIDES = FRASES.map(llegirFrase)
const triar = (llista) => llista[randomInt(0, llista.length - 1)]

// ---- Un forat: "Tinc molta ___." → son / són ----
export function generarCatDiacriticFrase() {
  const f = triar(FRASES_LLEGIDES)
  const k = randomInt(0, f.forats.length - 1)
  const correcta = f.forats[k].correcta
  return {
    tipo: 'cat-diacritic-frase',
    enunciado: ambBuits(f, [k]),
    respuesta: correcta,
    opciones: mezclar([correcta, contraria(correcta)]),
    puntos: PUNTS,
  }
}

// ---- El significat (el quadre del dossier) ----
export function generarCatDiacriticSignificat() {
  const [amb, sense, volAmb, volSense] = triar(PARELLES)
  const altra = triar(PARELLES.filter((p) => p[0] !== amb))
  const ex = (enunciado, respuesta, opciones) => ({ tipo: 'cat-diacritic-significat', enunciado, respuesta, opciones, puntos: PUNTS })
  const variant = randomInt(0, 2)
  if (variant === 0) return ex(`«${amb}», amb accent, vol dir…`, volAmb, mezclar([volAmb, volSense, triar(altra.slice(2))]))
  if (variant === 1) return ex(`«${sense}», sense accent, vol dir…`, volSense, mezclar([volSense, volAmb, triar(altra.slice(2))]))
  const ambAccent = Math.random() < 0.5
  return ex(`Quina paraula vol dir «${ambAccent ? volAmb : volSense}»?`, ambAccent ? amb : sense, mezclar([amb, sense]))
}

// ---- Dos forats de la mateixa parella: "El ___ d'agost és quan fa ___ calor." ----
const AMB_DOS = FRASES_LLEGIDES.flatMap((f) => {
  const per = new Map()
  f.forats.forEach((x, k) => {
    const clau = senseAccent(x.correcta).toLowerCase()
    per.set(clau, [...(per.get(clau) ?? []), k])
  })
  return [...per.values()].filter((ks) => ks.length === 2).map((ks) => ({ f, ks }))
})

export function generarCatDiacriticDos() {
  const { f, ks } = triar(AMB_DOS)
  const [a, b] = ks.map((k) => f.forats[k].correcta)
  const combo = (x, y) => `${x} … ${y}`
  const totes = [combo(a, b), combo(contraria(a), contraria(b)), combo(a, contraria(b)), combo(contraria(a), b)]
  const correcta = totes[0]
  const altres = mezclar([...new Set(totes.slice(1))].filter((c) => c !== correcta)).slice(0, 2)
  return {
    tipo: 'cat-diacritic-dos',
    enunciado: ambBuits(f, ks),
    respuesta: correcta,
    opciones: mezclar([correcta, ...altres]),
    puntos: PUNTS,
  }
}

// ---- Troba la paraula: "Quina paraula ha de portar accent? «Te tot l'abric mullat.»" ----
// Frases con como mucho una palabra con acento (o ninguna: "cap"), sin que su
// forma sin acento se repita en otro hueco.
export const CAP = 'cap'
const PER_TROBAR = FRASES_LLEGIDES.filter(({ forats }) => {
  const amb = forats.filter((x) => portaAccent(x.correcta))
  if (amb.length > 1) return false
  if (amb.length === 0) return true
  const forma = senseAccent(amb[0].correcta).toLowerCase()
  return forats.filter((x) => senseAccent(x.correcta).toLowerCase() === forma).length === 1
})

export function generarCatDiacriticTroba() {
  const f = triar(PER_TROBAR)
  const amb = f.forats.find((x) => portaAccent(x.correcta))
  const formes = [...new Set(f.forats.map((x) => senseAccent(x.correcta).toLowerCase()))]
  const respuesta = amb ? senseAccent(amb.correcta).toLowerCase() : CAP
  return {
    tipo: 'cat-diacritic-troba',
    enunciado: `Quina paraula ha de portar accent? «${ambBuits(f, [], { treureAccents: true })}»`,
    respuesta,
    opciones: [...formes, CAP],
    puntos: PUNTS,
  }
}

// ---- Regles i excepcions ----
export const REGLES_DIACRITICS = [
  ['Els accents diacrítics es posen…', 'en monosíl·labs, per distingir dues paraules que s’escriuen igual', ['en monosíl·labs, per distingir dues paraules que s’escriuen igual', 'en totes les paraules curtes', 'en les paraules esdrúixoles']],
  ['El plural de «pèl» és…', 'pèls', ['pèls', 'pels']],
  ['El plural de «bé» (les possessions) és…', 'béns', ['béns', 'bens']],
  ['El plural de «déu» és…', 'déus', ['déus', 'deus']],
  ['Les paraules compostes sense guionet perden l’accent. Tot el dia camina, sembla un…', 'rodamon', ['rodamon', 'rodamón']],
  ['Quan me’n vaig, dic…', 'adeu', ['adeu', 'adéu']],
  ['Amb guionet, l’accent es manté. Com diuen a casa seva:', 'déu-vos-guard', ['déu-vos-guard', 'deu-vos-guard']],
  ['Des del 2016, «En Pau ___ un regal a la seva mare» s’escriu…', 'dona', ['dona', 'dóna']],
  ['Des del 2016, el fill del meu fill és el meu…', 'net', ['net', 'nét']],
  ['Des del 2016, «Anem a jugar ___ de casa» s’escriu…', 'fora', ['fora', 'fóra']],
  ['«què» porta accent quan…', 'és una pregunta o va darrere d’una preposició (de què, per què)', ['és una pregunta o va darrere d’una preposició (de què, per què)', 'sempre', 'mai']],
]

export function generarCatDiacriticRegles() {
  const [enunciado, respuesta, opciones] = triar(REGLES_DIACRITICS)
  return { tipo: 'cat-diacritic-regles', enunciado, respuesta, opciones: [...opciones], puntos: PUNTS }
}
