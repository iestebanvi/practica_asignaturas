import { mezclar, randomInt } from './common.js'

// Castellà 6è — "El nombre y el adjetivo" (dossier de clase, fichas 1–5):
// nombre/verbo/adjetivo de una familia, clases de nombres, género y número,
// grados del adjetivo, formar adjetivos (-ble, -oso, -al, -ivo, gentilicios),
// intensivos (super-, archi-, hiper-, ultra-; -ísimo, -érrimo) y encontrar
// sustantivos y adjetivos en una frase. Las listas están hechas a mano;
// castellaNom.test.js comprueba que no se contradicen.

const PUNTS = 10
export const triar = (llista) => llista[randomInt(0, llista.length - 1)]
// "palabra" destacada en el enunciado
export const destacar = (t) => `«${t}»`

// ---- Nombre, verbo o adjetivo (familias de palabras) ----
// [nombre, verbo, adjetivo]; sin palabras que también sean otra cosa
// ("sueño" = yo sueño, "dulce" = un dulce…).
export const FAMILIES = [
  ['orden', 'ordenar', 'ordenado'],
  ['riqueza', 'enriquecer', 'rico'],
  ['alegría', 'alegrar', 'alegre'],
  ['tristeza', 'entristecer', 'triste'],
  ['belleza', 'embellecer', 'bello'],
  ['oscuridad', 'oscurecer', 'oscuro'],
  ['tranquilidad', 'tranquilizar', 'tranquilo'],
  ['libertad', 'liberar', 'libre'],
  ['suciedad', 'ensuciar', 'sucio'],
  ['nieve', 'nevar', 'nevado'],
  ['lluvia', 'llover', 'lluvioso'],
  ['flor', 'florecer', 'florido'],
  ['valor', 'valorar', 'valioso'],
  ['calor', 'calentar', 'caliente'],
  ['amor', 'amar', 'amoroso'],
  ['dolor', 'doler', 'doloroso'],
  ['grandeza', 'agrandar', 'grande'],
  ['cansancio', 'cansar', 'cansado'],
  ['lectura', 'leer', 'legible'],
  ['nube', 'nublar', 'nublado'],
  ['suavidad', 'suavizar', 'suave'],
  ['ternura', 'enternecer', 'tierno'],
]
export const CATEGORIES = ['nombre', 'verbo', 'adjetivo']

export function generarCasCategoria() {
  const familia = triar(FAMILIES)
  const i = randomInt(0, 2)
  if (Math.random() < 0.6) {
    return { tipo: 'cas-categoria', enunciado: `¿Qué es ${destacar(familia[i])}?`, respuesta: CATEGORIES[i], opciones: [...CATEGORIES], puntos: PUNTS }
  }
  // "¿Cuál es el adjetivo de la familia de «orden»?"
  const base = familia[(i + 1) % 3]
  return {
    tipo: 'cas-categoria',
    enunciado: `¿Cuál es el ${CATEGORIES[i]} de la familia de ${destacar(base)}?`,
    respuesta: familia[i],
    opciones: mezclar([...familia]),
    puntos: PUNTS,
  }
}

// ---- Clases de nombres ----
export const PROPIS = ['Antonio', 'Zaragoza', 'Sergio', 'Badalona', 'Ebro', 'Ana', 'Madrid', 'Europa', 'Marte', 'Lucía', 'Barcelona', 'Atlántico', 'Pirineos', 'Javier']
export const COLECTIUS = ['ejército', 'rebaño', 'enjambre', 'jauría', 'manada', 'orquesta', 'flota', 'alumnado', 'profesorado', 'archipiélago', 'coro', 'multitud', 'arboleda', 'pinar', 'vecindario', 'constelación', 'vajilla', 'tripulación', 'público', 'familia']
export const INDIVIDUALS = ['oveja', 'abeja', 'perro', 'soldado', 'isla', 'músico', 'barco', 'árbol', 'pino', 'estrella', 'vecino', 'pianista', 'nido', 'mesa', 'lápiz', 'tomatera', 'herida', 'cuchara', 'vaca', 'marinero', 'alumno', 'plato']
export const ABSTRACTES = ['esperanza', 'alegría', 'generosidad', 'miedo', 'amistad', 'libertad', 'tristeza', 'paciencia', 'valentía', 'belleza', 'justicia', 'sabiduría', 'felicidad', 'bondad', 'idea', 'pensamiento', 'cariño', 'verdad', 'envidia', 'odio']

export function generarCasNombreClase() {
  const ex = (paraula, respuesta, parella) => ({
    tipo: 'cas-nombre-clase',
    enunciado: `El nombre ${destacar(paraula)} es…`,
    respuesta,
    opciones: [...parella],
    puntos: PUNTS,
  })
  const eix = randomInt(0, 2)
  if (eix === 0) {
    const propi = Math.random() < 0.5
    return ex(propi ? triar(PROPIS) : triar([...INDIVIDUALS, ...COLECTIUS]), propi ? 'propio' : 'común', ['común', 'propio'])
  }
  if (eix === 1) {
    const col = Math.random() < 0.5
    return ex(triar(col ? COLECTIUS : INDIVIDUALS), col ? 'colectivo' : 'individual', ['individual', 'colectivo'])
  }
  const abs = Math.random() < 0.5
  return ex(triar(abs ? ABSTRACTES : [...INDIVIDUALS, ...COLECTIUS]), abs ? 'abstracto' : 'concreto', ['concreto', 'abstracto'])
}

// ---- Género y número ----
export const FORMES_FEMENI = {
  'cambia -o por -a': [['gato', 'gata'], ['niño', 'niña'], ['abuelo', 'abuela'], ['maestro', 'maestra'], ['cocinero', 'cocinera'], ['perro', 'perra'], ['vecino', 'vecina']],
  'añade -a': [['león', 'leona'], ['profesor', 'profesora'], ['señor', 'señora'], ['director', 'directora'], ['pintor', 'pintora'], ['campeón', 'campeona'], ['bailarín', 'bailarina']],
  'terminación especial': [['conde', 'condesa'], ['actor', 'actriz'], ['alcalde', 'alcaldesa'], ['príncipe', 'princesa'], ['emperador', 'emperatriz'], ['duque', 'duquesa'], ['gallo', 'gallina'], ['héroe', 'heroína'], ['rey', 'reina']],
  'cambia el artículo (el / la)': [['artista', 'artista'], ['pianista', 'pianista'], ['dentista', 'dentista'], ['estudiante', 'estudiante'], ['cantante', 'cantante'], ['periodista', 'periodista'], ['joven', 'joven'], ['taxista', 'taxista']],
  'palabra diferente': [['toro', 'vaca'], ['caballo', 'yegua'], ['padre', 'madre'], ['hombre', 'mujer'], ['carnero', 'oveja'], ['yerno', 'nuera'], ['papá', 'mamá']],
}
export const FORMES_PLURAL = {
  'añade -s': ['casa', 'mesa', 'libro', 'coche', 'calle', 'montaña', 'nube', 'café', 'sofá', 'pie', 'silla'],
  'añade -es': ['camión', 'árbol', 'flor', 'reloj', 'papel', 'ratón', 'color', 'ciudad', 'canción', 'pared', 'balón', 'tren'],
  'no cambia (invariable)': ['jueves', 'lunes', 'martes', 'miércoles', 'viernes', 'paraguas', 'cumpleaños', 'crisis', 'lavavajillas', 'abrelatas', 'sacapuntas', 'análisis'],
}

export function generarCasGeneroNumero() {
  if (Math.random() < 0.6) {
    const forma = triar(Object.keys(FORMES_FEMENI))
    const [m, f] = triar(FORMES_FEMENI[forma])
    const altres = mezclar(Object.keys(FORMES_FEMENI).filter((x) => x !== forma)).slice(0, 2)
    const art = forma.startsWith('cambia el artículo') ? 'el ' : ''
    return {
      tipo: 'cas-genero-numero',
      enunciado: `${art}${destacar(m)} → ${art ? 'la ' : ''}${destacar(f)}. ¿Cómo se forma el femenino?`,
      respuesta: forma,
      opciones: mezclar([forma, ...altres]),
      puntos: PUNTS,
    }
  }
  const forma = triar(Object.keys(FORMES_PLURAL))
  return {
    tipo: 'cas-genero-numero',
    enunciado: `¿Cómo se forma el plural de ${destacar(triar(FORMES_PLURAL[forma]))}?`,
    respuesta: forma,
    opciones: Object.keys(FORMES_PLURAL),
    puntos: PUNTS,
  }
}

// ---- Grados del adjetivo ----
// [positivo, superlativo en -ísimo]
export const SUPERLATIUS = [
  ['alto', 'altísimo'],
  ['rápido', 'rapidísimo'],
  ['divertido', 'divertidísimo'],
  ['contento', 'contentísimo'],
  ['guapo', 'guapísimo'],
  ['lento', 'lentísimo'],
  ['fácil', 'facilísimo'],
  ['largo', 'larguísimo'],
  ['cansado', 'cansadísimo'],
  ['pesado', 'pesadísimo'],
  ['animado', 'animadísimo'],
  ['amable', 'amabilísimo'],
  ['grande', 'grandísimo'],
  ['caro', 'carísimo'],
  ['rico', 'riquísimo'],
  ['blanco', 'blanquísimo'],
  ['feliz', 'felicísimo'],
  ['simpático', 'simpatiquísimo'],
  ['mucho', 'muchísimo'],
  ['poco', 'poquísimo'],
]
export const GRAUS = ['positivo', 'comparativo de superioridad', 'comparativo de igualdad', 'comparativo de inferioridad', 'superlativo']

export function generarCasGrado() {
  const [adj, sup] = triar(SUPERLATIUS.filter(([a]) => !['mucho', 'poco'].includes(a)))
  const formes = [
    [adj, 'positivo'],
    [`más ${adj} que`, 'comparativo de superioridad'],
    [`tan ${adj} como`, 'comparativo de igualdad'],
    [`menos ${adj} que`, 'comparativo de inferioridad'],
    [`muy ${adj}`, 'superlativo'],
    [sup, 'superlativo'],
    // (super- + r… dobla la r: superrápido)
    ...(adj.startsWith('r') ? [] : [[`super${adj}`, 'superlativo']]),
  ]
  const [expr, grau] = triar(formes)
  const altres = mezclar(GRAUS.filter((g) => g !== grau)).slice(0, 3)
  return { tipo: 'cas-grado', enunciado: `¿En qué grado está ${destacar(expr)}?`, respuesta: grau, opciones: mezclar([grau, ...altres]), puntos: PUNTS }
}

// ---- Formar adjetivos ----
// [de qué palabra, adjetivo, [dos formas que no son el adjetivo]]
export const ADJECTIUS_FORMATS = {
  '-ble': [
    ['tolerar', 'tolerable', ['toleroso', 'tolerativo']],
    ['demostrar', 'demostrable', ['demostroso', 'demostral']],
    ['negociar', 'negociable', ['negocioso', 'negociento']],
    ['ampliar', 'ampliable', ['amplioso', 'ampliento']],
    ['navegar', 'navegable', ['navegoso', 'navegal']],
    ['aplicar', 'aplicable', ['aplicoso', 'aplical']],
    ['lavar', 'lavable', ['lavoso', 'laval']],
    ['masticar', 'masticable', ['masticoso', 'mastical']],
    ['beber', 'bebible', ['beboso', 'bebal']],
  ],
  '-oso': [
    ['ruido', 'ruidoso', ['ruidable', 'ruidal']],
    ['envidia', 'envidioso', ['envidial', 'envidiativo']],
    ['orgullo', 'orgulloso', ['orgullable', 'orgullal']],
    ['calor', 'caluroso', ['calorable', 'calorivo']],
    ['lluvia', 'lluvioso', ['lluviable', 'lluvial']],
    ['viento', 'ventoso', ['vientoso', 'ventable']],
    ['cariño', 'cariñoso', ['cariñable', 'cariñal']],
    ['peligro', 'peligroso', ['peligrable', 'peligral']],
    ['miedo', 'miedoso', ['miedable', 'miedal']],
    ['montaña', 'montañoso', ['montañable', 'montañal']],
    ['fama', 'famoso', ['famable', 'famal']],
    ['maravilla', 'maravilloso', ['maravillable', 'maravillal']],
  ],
  '-al': [
    ['invierno', 'invernal', ['inviernoso', 'invernable']],
    ['primavera', 'primaveral', ['primaveroso', 'primaverable']],
    ['semana', 'semanal', ['semanoso', 'semanable']],
    ['teatro', 'teatral', ['teatroso', 'teatrable']],
    ['otoño', 'otoñal', ['otoñoso', 'otoñable']],
    ['mundo', 'mundial', ['mundoso', 'mundable']],
  ],
  '-ivo': [
    ['impulsar', 'impulsivo', ['impulsoso', 'impulsal']],
    ['crear', 'creativo', ['creoso', 'creal']],
    ['educar', 'educativo', ['educoso', 'educal']],
    ['exclamar', 'exclamativo', ['exclamoso', 'exclamal']],
    ['curar', 'curativo', ['curoso', 'curento']],
    ['imaginar', 'imaginativo', ['imaginoso', 'imaginento']],
  ],
  gentilicio: [
    ['León', 'leonés', ['leonense', 'leonero']],
    ['Asturias', 'asturiano', ['asturiense', 'asturino']],
    ['Alicante', 'alicantino', ['alicantés', 'alicantense']],
    ['Bilbao', 'bilbaíno', ['bilbaés', 'bilbaense']],
    ['Barcelona', 'barcelonés', ['barcelonino', 'barcelonense']],
    ['Cáceres', 'cacereño', ['caceresano', 'cacerino']],
    ['Murcia', 'murciano', ['murcino', 'murciés']],
    ['Málaga', 'malagueño', ['malagués', 'malaguino']],
    ['Madrid', 'madrileño', ['madridés', 'madridano']],
    ['Sevilla', 'sevillano', ['sevillés', 'sevillense']],
    ['Zaragoza', 'zaragozano', ['zaragocés', 'zaragocino']],
    ['Valencia', 'valenciano', ['valenciés', 'valencino']],
  ],
}
const TOTS_FORMATS = Object.entries(ADJECTIUS_FORMATS).flatMap(([sufix, ll]) => ll.map((x) => [sufix, ...x]))

function formaAdjectiu(escrit) {
  const [sufix, base, adj, dolents] = triar(TOTS_FORMATS)
  const enunciado =
    sufix === 'gentilicio' ? `Escribe el gentilicio de ${destacar(base)} (masculino).` : `Forma un adjetivo en ${sufix} a partir de ${destacar(base)}.`
  return escrit
    ? { tipo: 'cas-forma-adjetivo-escrit', enunciado, respuesta: adj, instruccion: 'Escribe el adjetivo:', puntos: 15 }
    : { tipo: 'cas-forma-adjetivo', enunciado: enunciado.replace(/^Escribe/, 'Elige'), respuesta: adj, opciones: mezclar([adj, ...dolents]), puntos: PUNTS }
}
export const generarCasFormaAdjetivo = () => formaAdjectiu(false)
export const generarCasFormaAdjetivoEscrit = () => formaAdjectiu(true)

// ---- Prefijos y sufijos intensivos ----
export const PREFIXOS_INTENSIUS = ['super-', 'archi-', 'hiper-', 'ultra-']
export const AMB_PREFIX = [
  ['ultramoderno', 'ultra-'],
  ['superdotado', 'super-'],
  ['hipertenso', 'hiper-'],
  ['archiconocido', 'archi-'],
  ['archimillonario', 'archi-'],
  ['hipermercado', 'hiper-'],
  ['supermercado', 'super-'],
  ['ultrarrápido', 'ultra-'],
  ['superfácil', 'super-'],
  ['hipersensible', 'hiper-'],
  ['ultraligero', 'ultra-'],
  ['archienemigo', 'archi-'],
  ['hiperactivo', 'hiper-'],
  ['ultracongelado', 'ultra-'],
]
// [adjetivo, superlativo, [formas mal escritas]]
export const SUPERLATIUS_DIFICILS = [
  ['animado', 'animadísimo', ['animadoísimo', 'animadérrimo']],
  ['pesado', 'pesadísimo', ['pesadoísimo', 'pesadérrimo']],
  ['cansado', 'cansadísimo', ['cansadoísimo', 'cansadérrimo']],
  ['mucho', 'muchísimo', ['muchoísimo', 'mucherrimo']],
  ['rico', 'riquísimo', ['ricísimo', 'ricoísimo']],
  ['largo', 'larguísimo', ['largísimo', 'largoísimo']],
  ['blanco', 'blanquísimo', ['blancísimo', 'blancoísimo']],
  ['feliz', 'felicísimo', ['felizísimo', 'felizérrimo']],
  ['amable', 'amabilísimo', ['amableísimo', 'amablísimo']],
  ['simpático', 'simpatiquísimo', ['simpaticísimo', 'simpaticoísimo']],
  ['poco', 'poquísimo', ['pocoísimo', 'pocísimo']],
  ['fácil', 'facilísimo', ['fácilísimo', 'facilérrimo']],
  ['célebre', 'celebérrimo', ['celebrísimo', 'celebreísimo']],
  ['mísero', 'misérrimo', ['miserísimo', 'miseroísimo']],
]

function intensiu(escrit) {
  if (!escrit && Math.random() < 0.45) {
    const [paraula, prefix] = triar(AMB_PREFIX)
    return { tipo: 'cas-intensivo', enunciado: `¿Cuál es el prefijo intensivo de ${destacar(paraula)}?`, respuesta: prefix, opciones: [...PREFIXOS_INTENSIUS], puntos: PUNTS }
  }
  const [adj, sup, dolents] = triar(SUPERLATIUS_DIFICILS)
  const enunciado = `Superlativo de ${destacar(adj)} con -ísimo o -érrimo:`
  return escrit
    ? { tipo: 'cas-intensivo-escrit', enunciado, respuesta: sup, instruccion: 'Escribe el superlativo:', puntos: 15 }
    : { tipo: 'cas-intensivo', enunciado, respuesta: sup, opciones: mezclar([sup, ...dolents]), puntos: PUNTS }
}
export const generarCasIntensivo = () => intensiu(false)
export const generarCasIntensivoEscrit = () => intensiu(true)

// ---- Sustantivos y adjetivos en una frase ----
// [palabra|N] sustantivo, [palabra|A] adjetivo, [palabra|V] verbo. Todos los
// sustantivos y adjetivos de cada frase están marcados.
export const FRASES_SUBRAYA = [
  'Las [olas|N] de la [playa|N] [alcanzaban|V] una [gran|A] [altura|N].',
  'El [profesor|N] [programó|V] una [visita|N] a esa [excavación|N] [arqueológica|A].',
  'Mi [hermana|N] [mayor|A] [tiene|V] un [gato|N] [blanco|A].',
  'Los [niños|N] [juegan|V] en el [parque|N] [nuevo|A].',
  'La [abuela|N] [prepara|V] una [sopa|N] [caliente|A].',
  'Aquel [chico|N] [lleva|V] una [camiseta|N] [azul|A].',
  'El [perro|N] [juguetón|A] [corre|V] por el [jardín|N].',
  'Las [montañas|N] [nevadas|A] [parecen|V] [enormes|A].',
  'Mi [amiga|N] [Marta|N] [lee|V] un [libro|N] [interesante|A].',
  'El [tren|N] [rápido|A] [llegó|V] a la [estación|N].',
  'Esa [película|N] [fue|V] muy [divertida|A].',
  'Los [pájaros|N] [cantan|V] en las [ramas|N] [altas|A].',
  'Un [viento|N] [frío|A] [movía|V] las [hojas|N] [secas|A].',
  'El [chico|N] [parece|V] [enfermo|A].',
  'Las [casas|N] [altas|A] [tapan|V] el [sol|N].',
  'Un [hombre|N] [pobre|A] [pidió|V] [ayuda|N].',
  'Nuestra [maestra|N] [explicó|V] una [lección|N] [difícil|A].',
  'Las [flores|N] [amarillas|A] [crecen|V] junto al [río|N].',
  'Mi [padre|N] [compró|V] una [mesa|N] [redonda|A].',
  'Aquella [noche|N] [oscura|A] [vimos|V] muchas [estrellas|N].',
  'Las [nevadas|A] [montañas|N] [rodean|V] el [pueblo|N].',
  'Un [cocinero|N] [famoso|A] [abrió|V] un [restaurante|N] [italiano|A].',
]

// { text, paraules: [{ p, cat }] }
export function llegirFraseSubraya(f) {
  const paraules = [...f.matchAll(/\[([^\]|]+)\|([NAV])\]/g)].map(([, p, cat]) => ({ p, cat }))
  return { text: f.replace(/\[([^\]|]+)\|[NAV]\]/g, '$1'), paraules }
}
const NOM_CAT = { N: 'un sustantivo', A: 'un adjetivo' }

export function generarCasSubraya() {
  for (;;) {
    const { text, paraules } = llegirFraseSubraya(triar(FRASES_SUBRAYA))
    const cat = Math.random() < 0.5 ? 'N' : 'A'
    const bones = paraules.filter((x) => x.cat === cat).map((x) => x.p)
    const dolentes = [...new Set(paraules.filter((x) => x.cat !== cat).map((x) => x.p))].filter((p) => !bones.includes(p))
    if (!bones.length || dolentes.length < 2) continue
    const correcta = triar(bones)
    return {
      tipo: 'cas-subraya',
      enunciado: `${text} ¿Qué palabra es ${NOM_CAT[cat]}?`,
      respuesta: correcta,
      opciones: mezclar([correcta, ...mezclar(dolentes).slice(0, 2)]),
      puntos: PUNTS,
    }
  }
}
