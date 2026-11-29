import { mezclar } from './common.js'
import { triar, destacar } from './castellaNom.js'

// Castellà 6è — "Los determinantes" (dossier, fichas 6–7): artículos,
// demostrativos (cercanía / distancia media / lejanía), posesivos,
// numerales (cardinales / ordinales) e indefinidos. La tabla es cerrada y la
// usa también el sintagma nominal (castellaSintagma.test.js comprueba que
// cada determinante de los sintagmas está aquí).
//
// Como en el dossier, "un/una" son artículos (no salen como numerales) y los
// ordinales van detrás del artículo ("el segundo día").

const PUNTS = 10
export const TIPUS = ['artículo', 'demostrativo', 'posesivo', 'numeral', 'indefinido']

// { forma, tipus, gen: m/f/*, num: s/p, extra }
const D = (forma, tipus, gen, num, extra = {}) => ({ forma, tipus, gen, num, ...extra })
export const DETERMINANTS = [
  D('el', 'artículo', 'm', 's'),
  D('la', 'artículo', 'f', 's'),
  D('los', 'artículo', 'm', 'p'),
  D('las', 'artículo', 'f', 'p'),
  D('un', 'artículo', 'm', 's'),
  D('una', 'artículo', 'f', 's'),
  D('unos', 'artículo', 'm', 'p'),
  D('unas', 'artículo', 'f', 'p'),
  ...[
    ['este', 'esta', 'estos', 'estas', 'cercanía'],
    ['ese', 'esa', 'esos', 'esas', 'distancia media'],
    ['aquel', 'aquella', 'aquellos', 'aquellas', 'lejanía'],
  ].flatMap(([ms, fs, mp, fp, distancia]) => [
    D(ms, 'demostrativo', 'm', 's', { distancia }),
    D(fs, 'demostrativo', 'f', 's', { distancia }),
    D(mp, 'demostrativo', 'm', 'p', { distancia }),
    D(fp, 'demostrativo', 'f', 'p', { distancia }),
  ]),
  // Posesivos: de quién (yo, tú, él/ella, nosotros, vosotros) y si es una cosa o varias
  D('mi', 'posesivo', '*', 's', { de: 'yo' }),
  D('mis', 'posesivo', '*', 'p', { de: 'yo' }),
  D('tu', 'posesivo', '*', 's', { de: 'tú' }),
  D('tus', 'posesivo', '*', 'p', { de: 'tú' }),
  D('su', 'posesivo', '*', 's', { de: 'él / ella' }),
  D('sus', 'posesivo', '*', 'p', { de: 'él / ella' }),
  D('nuestro', 'posesivo', 'm', 's', { de: 'nosotros' }),
  D('nuestra', 'posesivo', 'f', 's', { de: 'nosotros' }),
  D('nuestros', 'posesivo', 'm', 'p', { de: 'nosotros' }),
  D('nuestras', 'posesivo', 'f', 'p', { de: 'nosotros' }),
  D('vuestro', 'posesivo', 'm', 's', { de: 'vosotros' }),
  D('vuestra', 'posesivo', 'f', 's', { de: 'vosotros' }),
  D('vuestros', 'posesivo', 'm', 'p', { de: 'vosotros' }),
  D('vuestras', 'posesivo', 'f', 'p', { de: 'vosotros' }),
  ...['dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'veinte', 'cien'].map((f) => D(f, 'numeral', '*', 'p', { ordinal: false })),
  ...[
    ['primer', 'primera'],
    ['segundo', 'segunda'],
    ['tercer', 'tercera'],
    ['cuarto', 'cuarta'],
    ['quinto', 'quinta'],
    ['sexto', 'sexta'],
  ].flatMap(([m, f]) => [D(m, 'numeral', 'm', 's', { ordinal: true }), D(f, 'numeral', 'f', 's', { ordinal: true })]),
  ...[
    ['algún', 'alguna', 'algunos', 'algunas'],
    ['mucho', 'mucha', 'muchos', 'muchas'],
    ['poco', 'poca', 'pocos', 'pocas'],
    ['otro', 'otra', 'otros', 'otras'],
    ['demasiado', 'demasiada', 'demasiados', 'demasiadas'],
  ].flatMap(([ms, fs, mp, fp]) => [D(ms, 'indefinido', 'm', 's'), D(fs, 'indefinido', 'f', 's'), D(mp, 'indefinido', 'm', 'p'), D(fp, 'indefinido', 'f', 'p')]),
  D('ningún', 'indefinido', 'm', 's'),
  D('ninguna', 'indefinido', 'f', 's'),
  D('varios', 'indefinido', 'm', 'p'),
  D('varias', 'indefinido', 'f', 'p'),
  D('bastantes', 'indefinido', '*', 'p'),
  D('cualquier', 'indefinido', '*', 's'),
]
export const PER_FORMA = new Map(DETERMINANTS.map((d) => [d.forma, d]))

// Nombres para formar "determinante + nombre": [singular, plural, género]
export const NOMS = [
  ['libro', 'libros', 'm'],
  ['casa', 'casas', 'f'],
  ['perro', 'perros', 'm'],
  ['montaña', 'montañas', 'f'],
  ['amigo', 'amigos', 'm'],
  ['flor', 'flores', 'f'],
  ['árbol', 'árboles', 'm'],
  ['ventana', 'ventanas', 'f'],
  ['coche', 'coches', 'm'],
  ['mesa', 'mesas', 'f'],
  ['problema', 'problemas', 'm'],
  ['pregunta', 'preguntas', 'f'],
  ['día', 'días', 'm'],
  ['ciudad', 'ciudades', 'f'],
  ['cuaderno', 'cuadernos', 'm'],
  ['escuela', 'escuelas', 'f'],
]
// "mucho/poco/demasiado" en singular solo con nombres que no se cuentan (mucho frío)
export const MASSA = new Set(['mucho', 'mucha', 'poco', 'poca', 'demasiado', 'demasiada'])
const NOMS_MASSA = [
  ['frío', 'm'],
  ['tiempo', 'm'],
  ['dinero', 'm'],
  ['agua', 'f'],
  ['paciencia', 'f'],
  ['suerte', 'f'],
]
const concorda = (d, gen, num) => !MASSA.has(d.forma) && (d.gen === '*' || d.gen === gen) && d.num === num
const articleDe = (gen) => (gen === 'm' ? 'el' : 'la')

// "aquellas montañas", "el segundo día"
function sintagma(d) {
  if (MASSA.has(d.forma)) return `${d.forma} ${triar(NOMS_MASSA.filter(([, g]) => g === d.gen))[0]}`
  const candidats = NOMS.filter(([, , gen]) => d.gen === '*' || d.gen === gen)
  const [s, p, gen] = triar(candidats)
  const nom = d.num === 's' ? s : p
  return d.ordinal ? `${articleDe(gen)} ${d.forma} ${nom}` : `${d.forma} ${nom}`
}

// Frases del dossier con el determinante entre corchetes
export const FRASES_DET = [
  'Solo estaba [aquel] chico con el pelo rojo.',
  'Ella miró a través de la ventana de [su] habitación.',
  'Vinieron a la fiesta [seis] primos.',
  'Le regalaron [varios] libros.',
  'Fue el [primer] día de las vacaciones.',
  '[Ningún] alumno llegó tarde.',
  '[Esta] mañana he visto [muchas] gaviotas.',
  '[Nuestra] escuela tiene [dos] patios.',
  'Todavía tengo [algunos] cromos repetidos.',
  '[Ese] problema es muy difícil.',
  '¿Me prestas [tus] rotuladores?',
  'Vivo en el [tercer] piso.',
  '[Unos] niños jugaban en [la] plaza.',
  '[Vuestros] cuadernos están en [aquella] mesa.',
  'No queda [ninguna] galleta.',
  'Hay [bastantes] sillas para todos.',
]
export const llegirFraseDet = (f) => ({
  text: f.replace(/\[([^\]]+)\]/g, '$1'),
  dets: [...f.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]),
})

export function generarCasDetTipo() {
  let mostra, forma
  if (Math.random() < 0.5) {
    const { dets } = llegirFraseDet(triar(FRASES_DET))
    forma = triar(dets)
    const f = FRASES_DET.find((x) => x.includes(`[${forma}]`))
    // Solo destacado el que se pregunta
    mostra = f.replace(`[${forma}]`, destacar(forma)).replace(/\[([^\]]+)\]/g, '$1')
  } else {
    const d = triar(DETERMINANTS)
    forma = d.forma
    mostra = `En ${destacar(sintagma(d))},`
  }
  const tipus = PER_FORMA.get(forma.toLowerCase()).tipus
  return {
    tipo: 'cas-det-tipo',
    enunciado: `${mostra} ${mostra.startsWith('En «') ? '¿qué' : '¿Qué'} tipo de determinante es ${destacar(forma)}?`,
    respuesta: tipus,
    opciones: [...TIPUS],
    puntos: PUNTS,
  }
}

// ---- Qué indica cada determinante ----
export const SIGNIFICATS = {
  artículo: 'si es algo conocido o desconocido',
  cercanía: 'cercanía',
  'distancia media': 'distancia media',
  lejanía: 'lejanía',
  posesivo: 'quién es el propietario',
  cardinal: 'una cantidad concreta',
  ordinal: 'el orden',
  indefinido: 'una cantidad no concreta',
}
export const significatDe = (d) =>
  SIGNIFICATS[d.tipus === 'demostrativo' ? d.distancia : d.tipus === 'numeral' ? (d.ordinal ? 'ordinal' : 'cardinal') : d.tipus]

export function generarCasDetSignificat() {
  const d = triar(DETERMINANTS)
  const correcta = significatDe(d)
  // Con un demostrativo, las otras distancias; si no, otros significados
  const altres = d.tipus === 'demostrativo' ? ['cercanía', 'distancia media', 'lejanía'].filter((x) => x !== correcta) : mezclar(Object.values(SIGNIFICATS).filter((x) => x !== correcta && !['cercanía', 'distancia media'].includes(x))).slice(0, 2)
  return {
    tipo: 'cas-det-significat',
    enunciado: `En ${destacar(sintagma(d))}, ¿qué indica ${destacar(d.forma)}?`,
    respuesta: correcta,
    opciones: mezclar([correcta, ...altres]),
    puntos: PUNTS,
  }
}

// ---- Completa con un determinante del tipo indicado ----
// [frase con ___, género, número]
export const FRASES_COMPLETA = [
  ['___ perro juega en el jardín.', 'm', 's'],
  ['Tengo ___ preguntas para ti.', 'f', 'p'],
  ['Visitamos ___ ciudad el verano pasado.', 'f', 's'],
  ['___ amigas vendrán mañana.', 'f', 'p'],
  ['He leído ___ libros este mes.', 'm', 'p'],
  ['___ casa tiene un jardín enorme.', 'f', 's'],
  ['Mañana iremos a ver ___ montañas.', 'f', 'p'],
  ['¿Has visto ___ coche rojo?', 'm', 's'],
  ['___ cuadernos están encima de la mesa.', 'm', 'p'],
  ['Ayer compré ___ flores para mi abuela.', 'f', 'p'],
]

export function generarCasDetCompleta() {
  for (;;) {
    const [frase, gen, num] = triar(FRASES_COMPLETA)
    const tipus = triar(TIPUS)
    // (los ordinales necesitan el artículo delante: aquí no)
    const valen = DETERMINANTS.filter((d) => !d.ordinal && concorda(d, gen, num))
    const bons = valen.filter((d) => d.tipus === tipus)
    if (!bons.length) continue
    const correcta = triar(bons).forma
    const altres = mezclar([...new Set(TIPUS.filter((t) => t !== tipus))])
      .slice(0, 2)
      .map((t) => valen.filter((d) => d.tipus === t))
    if (altres.some((ll) => !ll.length)) continue
    const majuscula = frase.startsWith('___')
    const forma = (t) => (majuscula ? t[0].toUpperCase() + t.slice(1) : t)
    return {
      tipo: 'cas-det-completa',
      enunciado: `${frase} (${tipus})`,
      respuesta: forma(correcta),
      opciones: mezclar([correcta, ...altres.map((ll) => triar(ll).forma)].map(forma)),
      puntos: PUNTS,
    }
  }
}

// ---- Las tablas de demostrativos y posesivos ----
const GENERE = { m: 'masculino', f: 'femenino' }
const NOMBRE = { s: 'singular', p: 'plural' }

function taula(escrit) {
  let d, enunciado, veins
  if (Math.random() < 0.5) {
    d = triar(DETERMINANTS.filter((x) => x.tipus === 'demostrativo'))
    enunciado = `Determinante demostrativo, ${GENERE[d.gen]} ${NOMBRE[d.num]}, ${d.distancia}:`
    veins = DETERMINANTS.filter((x) => x.tipus === 'demostrativo' && x !== d && (x.distancia === d.distancia || (x.gen === d.gen && x.num === d.num)))
  } else {
    d = triar(DETERMINANTS.filter((x) => x.tipus === 'posesivo'))
    const cosa = d.num === 's' ? 'una cosa' : 'varias cosas'
    const gen = d.gen === '*' ? '' : ` (${GENERE[d.gen]})`
    enunciado = `Determinante posesivo de «${d.de}», ${cosa}${gen}:`
    veins = DETERMINANTS.filter((x) => x.tipus === 'posesivo' && x !== d && (x.de === d.de || x.num === d.num) && !(x.de === d.de && x.num === d.num))
  }
  return escrit
    ? { tipo: 'cas-det-tabla-escrit', enunciado, respuesta: d.forma, instruccion: 'Escribe el determinante:', puntos: 15 }
    : { tipo: 'cas-det-tabla', enunciado, respuesta: d.forma, opciones: mezclar([d.forma, ...mezclar(veins).slice(0, 2).map((x) => x.forma)]), puntos: PUNTS }
}
export const generarCasDetTabla = () => taula(false)
export const generarCasDetTablaEscrit = () => taula(true)

// ---- El intruso: "¿Cuál no es un determinante indefinido?" ----
export function generarCasDetIntrus() {
  const tipus = triar(TIPUS)
  const formes = (t) => [...new Set(DETERMINANTS.filter((d) => d.tipus === t).map((d) => d.forma))]
  const iguals = mezclar(formes(tipus)).slice(0, 3)
  // (sin "un/una" como intruso de los numerales: también pueden serlo)
  const intrus = triar(formes(triar(TIPUS.filter((t) => t !== tipus))).filter((f) => !(tipus === 'numeral' && /^un(a|os|as)?$/.test(f))))
  const nom = tipus === 'artículo' ? 'un artículo' : `un determinante ${tipus}`
  return {
    tipo: 'cas-det-intrus',
    enunciado: `¿Cuál NO es ${nom}?`,
    respuesta: intrus,
    opciones: mezclar([intrus, ...iguals]),
    puntos: PUNTS,
  }
}
