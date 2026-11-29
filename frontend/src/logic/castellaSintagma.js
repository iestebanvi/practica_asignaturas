import { mezclar } from './common.js'
import { triar, destacar } from './castellaNom.js'

// Castellà 6è — "El sintagma nominal" (dossier, fichas 8–13): determinante +
// núcleo + complementos (adjetivo, complemento del nombre, frase adjetiva);
// el núcleo puede ser un nombre común, un nombre propio o un pronombre
// personal; cambiar el complemento por un adjetivo; a qué nombre se refiere
// cada complemento en una frase.
//
// Cada sintagma es una lista de partes "etiqueta:texto":
//   D determinante · N núcleo (nombre común) · NP núcleo (nombre propio)
//   PR núcleo (pronombre personal) · A adjetivo (con "muy", "tan"… si los lleva)
//   C complemento del nombre (empieza por preposición) · F frase adjetiva (que…)
// castellaSintagma.test.js comprueba que cada uno tiene un solo núcleo, que
// los determinantes están en la tabla y que C empieza por preposición y F por "que".

const PUNTS = 10

export const SINTAGMES = [
  // Ficha 8
  ['D:el', 'N:perro', 'A:negro'],
  ['D:nuestras', 'N:amigas', 'C:del colegio'],
  ['D:una', 'N:casa', 'A:grande'],
  ['D:los', 'N:libros', 'C:de aventuras'],
  ['D:ese', 'N:edificio', 'A:tan alto'],
  ['D:las', 'A:altas', 'N:montañas', 'C:de mi país'],
  // Ficha 9
  ['D:mi', 'N:hermana', 'A:mayor'],
  ['PR:ellos'],
  ['D:la', 'N:ciudad', 'C:de Granada'],
  ['D:este', 'N:libro', 'A:interesante'],
  ['PR:nosotros'],
  ['D:el', 'N:perro', 'C:del vecino'],
  ['NP:Ana'],
  ['NP:Madrid'],
  ['NP:Europa'],
  ['D:la', 'A:hermosa', 'NP:Sevilla'],
  ['PR:ella'],
  ['PR:vosotros'],
  // Fichas 10–11
  ['N:café', 'A:colombiano'],
  ['N:café', 'C:de Colombia'],
  ['N:café', 'F:que viene de Colombia'],
  ['D:la', 'N:sopa', 'A:caliente'],
  ['D:la', 'N:sopa', 'C:de fideos'],
  ['D:la', 'N:sopa', 'F:que prepara mi madre'],
  ['D:una', 'N:biblioteca', 'A:antigua'],
  ['D:un', 'N:libro', 'C:de aventuras', 'F:que nos recomendó la bibliotecaria'],
  ['D:la', 'N:mesa', 'C:de la sala de estudio'],
  ['D:varios', 'N:cuadernos', 'C:de tapa dura', 'F:que compré el mes pasado'],
  ['D:un', 'N:diccionario', 'A:enciclopédico', 'C:de gran tamaño'],
  ['D:una', 'N:herramienta', 'A:muy útil', 'F:que siempre nos ayuda'],
  ['D:un', 'N:libro', 'A:interesante'],
  ['D:la', 'N:casa', 'C:de mi abuela'],
  ['D:una', 'N:ciudad', 'F:que tiene mar'],
  ['D:el', 'N:coche', 'A:rojo'],
  ['D:una', 'N:película', 'C:de aventuras'],
  // Ficha 12–13
  ['D:el', 'N:pintor'],
  ['D:un', 'N:ramo', 'C:de girasoles'],
  ['D:otra', 'N:manzana', 'A:podrida'],
  ['D:el', 'N:cubo', 'C:de la basura'],
  ['D:algunos', 'N:niños'],
  ['D:el', 'N:tesoro', 'C:de la bruja'],
  ['D:la', 'N:casa', 'C:del abuelo'],
  ['D:un', 'N:jardín', 'A:maravilloso'],
  ['D:tres', 'N:kilos', 'C:de naranjas dulces'],
  ['D:un', 'N:pastel', 'C:de chocolate'],
  ['D:una', 'N:ciudad', 'C:de Alemania'],
  ['D:un', 'N:local', 'C:de noche'],
  ['D:una', 'N:noche', 'C:de frío'],
  ['D:un', 'N:juego', 'C:de niños'],
  ['D:un', 'N:anillo', 'C:de color plata'],
  ['D:las', 'N:montañas', 'A:nevadas'],
  ['D:el', 'N:libro', 'C:de mi hermana'],
  ['D:los', 'N:pájaros', 'F:que cantan'],
  ['D:su', 'N:casa', 'A:nueva'],
  ['D:un', 'A:pequeño', 'N:pueblo', 'C:de montaña'],
  ['D:su', 'N:perro', 'A:negro', 'C:de orejas largas'],
  ['D:un', 'A:delicioso', 'N:bizcocho', 'C:de chocolate'],
  ['D:un', 'A:viejo', 'N:granero', 'C:de madera'],
  ['D:un', 'N:cuento', 'A:muy divertido'],
  ['D:una', 'A:gran', 'N:tormenta', 'C:en el horizonte'],
  // Nuevos
  ['D:aquel', 'N:chico', 'C:con el pelo rojo'],
  ['D:esta', 'N:camiseta', 'A:azul'],
  ['D:mis', 'N:zapatillas', 'A:nuevas'],
  ['D:una', 'N:mesa', 'C:de madera'],
  ['D:un', 'N:abrigo', 'C:de invierno'],
  ['D:un', 'N:pueblo', 'F:que no está habitado'],
  ['D:una', 'N:niña', 'F:que tiene suerte'],
  ['D:un', 'N:árbol', 'C:de Navidad'],
  ['D:un', 'N:animal', 'F:que come carne'],
  ['D:la', 'N:pasta', 'C:de dientes'],
  ['D:un', 'N:día', 'C:de lluvia'],
  ['D:el', 'N:comedor', 'C:de la escuela'],
  ['D:unos', 'N:turistas', 'C:de Francia'],
  ['D:una', 'N:playa', 'F:que está lejos'],
  ['D:una', 'N:carretera', 'F:que no tiene curvas'],
  ['D:un', 'N:balón', 'F:que no tiene aire'],
  ['D:el', 'N:sombrero', 'C:de paja'],
  ['D:las', 'N:flores', 'A:amarillas'],
  ['D:mi', 'A:mejor', 'N:amigo'],
  ['D:muchos', 'N:alumnos', 'C:de sexto'],
  ['D:el', 'N:tren', 'C:de alta velocidad'],
  ['D:la', 'N:chica', 'F:que canta en el coro'],
  ['D:dos', 'N:gatos', 'A:blancos'],
  ['D:el', 'D:primer', 'N:día', 'C:de clase'],
  ['D:nuestro', 'N:equipo', 'C:de fútbol'],
  ['D:vuestra', 'N:profesora', 'C:de inglés'],
  ['D:algunas', 'N:preguntas', 'A:difíciles'],
  ['D:esos', 'N:pantalones', 'A:vaqueros'],
  ['D:una', 'N:taza', 'C:sin asa'],
  ['D:la', 'N:lámpara', 'F:que está encima de la mesa'],
]

export const NUCLIS = new Set(['N', 'NP', 'PR'])
export const llegirSintagma = (s) => s.map((x) => ({ et: x.slice(0, x.indexOf(':')), t: x.slice(x.indexOf(':') + 1) }))
export const textSintagma = (s) => llegirSintagma(s).map((x) => x.t).join(' ')
const LLEGITS = SINTAGMES.map((s) => ({ parts: llegirSintagma(s), text: textSintagma(s) }))

export const NOM_PART = {
  D: 'determinante',
  N: 'núcleo',
  NP: 'núcleo',
  PR: 'núcleo',
  A: 'adjetivo',
  C: 'complemento del nombre',
  F: 'frase adjetiva',
}
export const PARTS = ['determinante', 'núcleo', 'adjetivo', 'complemento del nombre', 'frase adjetiva']
export const COMPLEMENTS = ['adjetivo', 'complemento del nombre', 'frase adjetiva']
const ex = (tipo, enunciado, respuesta, opciones) => ({ tipo, enunciado, respuesta, opciones, puntos: PUNTS })

// ---- El núcleo: "¿Cuál es el núcleo de «nuestras amigas del colegio»?" ----
export function generarCasSnNucleo() {
  for (;;) {
    const { parts, text } = triar(LLEGITS)
    const nucli = parts.find((x) => NUCLIS.has(x.et)).t
    // Las otras palabras con contenido (no "de", "que", "la"…), y el determinante
    const altres = [
      ...new Set(
        parts
          .filter((x) => !NUCLIS.has(x.et))
          .flatMap((x) => (x.et === 'D' ? [x.t] : x.t.split(' ').filter((p) => p.length > 3)))
          .filter((p) => p !== nucli),
      ),
    ]
    if (altres.length < 2) continue
    return ex('cas-sn-nucleo', `¿Cuál es el núcleo de ${destacar(text)}?`, nucli, mezclar([nucli, ...mezclar(altres).slice(0, 2)]))
  }
}

// ---- Qué es la parte destacada: "En «los libros de aventuras», «de aventuras» es…" ----
function preguntaPart(tipo, filtre, opcions) {
  for (;;) {
    const { parts, text } = triar(LLEGITS)
    const candidates = parts.filter(filtre)
    if (!candidates.length || parts.length < 2) continue
    const part = triar(candidates)
    // (si el texto se repite, p. ej. "de" dentro de otro complemento, no se sabría cuál es)
    if (parts.filter((x) => x !== part).some((x) => x.t.split(' ').includes(part.t))) continue
    return ex(tipo, `En ${destacar(text)}, ${destacar(part.t)} es…`, NOM_PART[part.et], [...opcions])
  }
}
export const generarCasSnPart = () => preguntaPart('cas-sn-part', () => true, PARTS)
export const generarCasSnComplement = () => preguntaPart('cas-sn-complement', (x) => ['A', 'C', 'F'].includes(x.et), COMPLEMENTS)

// ---- Qué es el núcleo: nombre común, propio o pronombre ----
const TIPUS_NUCLI = { N: 'nombre común', NP: 'nombre propio', PR: 'pronombre personal' }
// Frases de la ficha 9, con el sintagma sujeto
const FRASES_NUCLI = [
  ['Ellos llegaron tarde.', 'Ellos', 'PR'],
  ['Nosotros estuvimos allí.', 'Nosotros', 'PR'],
  ['Ella canta en el coro.', 'Ella', 'PR'],
  ['Vosotros sois muy simpáticos.', 'Vosotros', 'PR'],
  ['Tú tienes razón.', 'Tú', 'PR'],
  ['Ana vive cerca del río.', 'Ana', 'NP'],
  ['Madrid es la capital de España.', 'Madrid', 'NP'],
  ['Lucía juega al baloncesto.', 'Lucía', 'NP'],
  ['El Ebro pasa por Zaragoza.', 'Ebro', 'NP'],
  ['Mi hermana mayor estudia mucho.', 'hermana', 'N'],
  ['Una casa grande está en venta.', 'casa', 'N'],
  ['Este libro es interesante.', 'libro', 'N'],
  ['El perro del vecino ladra.', 'perro', 'N'],
]
export function generarCasSnNucliTipus() {
  let text, nucli, et
  if (Math.random() < 0.5) {
    ;[text, nucli, et] = triar(FRASES_NUCLI)
  } else {
    const { parts, text: t } = triar(LLEGITS)
    const n = parts.find((x) => NUCLIS.has(x.et))
    ;[text, nucli, et] = [t, n.t, n.et]
  }
  return ex('cas-sn-nucli-tipus', `En ${destacar(text)}, el núcleo ${destacar(nucli)} es…`, TIPUS_NUCLI[et], Object.values(TIPUS_NUCLI))
}

// ---- A qué nombre se refiere cada complemento (textos de las fichas 11 y 13) ----
// [frase, complemento, nombre al que se refiere, otros nombres de la frase]
export const REFERENCIES = [
  ['Mi primo me llevó a su casa nueva.', 'nueva', 'casa', ['primo']],
  ['Vivía en un pequeño pueblo de montaña.', 'pequeño', 'pueblo', ['montaña']],
  ['Allí conocí a su perro negro, de orejas largas.', 'de orejas largas', 'perro', ['orejas']],
  ['Comimos un delicioso bizcocho de chocolate.', 'de chocolate', 'bizcocho', ['chocolate']],
  ['Nos refugiamos en un viejo granero de madera.', 'viejo', 'granero', ['madera']],
  ['Leímos un cuento muy divertido con mi hermana.', 'muy divertido', 'cuento', ['hermana']],
  ['En mi barrio hay una biblioteca antigua.', 'antigua', 'biblioteca', ['barrio']],
  ['Hemos encontrado un libro de aventuras que nos recomendó la bibliotecaria.', 'que nos recomendó la bibliotecaria', 'libro', ['aventuras', 'bibliotecaria']],
  ['En la mesa de la sala de estudio hay varios cuadernos.', 'de la sala de estudio', 'mesa', ['sala', 'estudio', 'cuadernos']],
  ['Tenemos un diccionario enciclopédico de gran tamaño.', 'de gran tamaño', 'diccionario', ['tamaño']],
  ['El cubo de la basura está lleno de mondas de naranja.', 'de la basura', 'cubo', ['basura', 'mondas', 'naranja']],
  ['La casa del abuelo tiene un jardín maravilloso.', 'maravilloso', 'jardín', ['casa', 'abuelo']],
  ['La casa del abuelo tiene un jardín maravilloso.', 'del abuelo', 'casa', ['jardín', 'abuelo']],
  ['El pintor quería dibujar un ramo de girasoles.', 'de girasoles', 'ramo', ['pintor', 'girasoles']],
  ['Compramos tres kilos de naranjas dulces.', 'dulces', 'naranjas', ['kilos']],
  ['Mi amiga prepara un pastel de chocolate para la fiesta.', 'de chocolate', 'pastel', ['amiga', 'fiesta', 'chocolate']],
  ['Las olas de la playa alcanzaban una gran altura.', 'gran', 'altura', ['olas', 'playa']],
  ['El profesor programó una visita a esa excavación arqueológica.', 'arqueológica', 'excavación', ['profesor', 'visita']],
  ['Los niños del barrio juegan en el parque nuevo.', 'nuevo', 'parque', ['niños', 'barrio']],
  ['Los niños del barrio juegan en el parque nuevo.', 'del barrio', 'niños', ['barrio', 'parque']],
  ['La hermana de Lucía tiene una bicicleta que es muy rápida.', 'que es muy rápida', 'bicicleta', ['hermana', 'Lucía']],
  ['Unos turistas de Francia visitaron el museo de la ciudad.', 'de Francia', 'turistas', ['museo', 'ciudad']],
  ['Unos turistas de Francia visitaron el museo de la ciudad.', 'de la ciudad', 'museo', ['turistas', 'Francia']],
]
export function generarCasSnRefereix() {
  const [frase, compl, nom, altres] = triar(REFERENCIES)
  return ex('cas-sn-refereix', `${frase} ¿A qué nombre se refiere ${destacar(compl)}?`, nom, mezclar([nom, ...mezclar(altres).slice(0, 2)]))
}

// ---- Cambia el complemento o la frase adjetiva por un adjetivo ----
// [nombre, complemento, adjetivo, [dos adjetivos que no valen]]
export const CANVIS = [
  ['una ciudad', 'de Alemania', 'alemana', ['alemanesa', 'alemaniana']],
  ['un local', 'de noche', 'nocturno', ['nochoso', 'nochal']],
  ['un juego', 'de niños', 'infantil', ['niñoso', 'niñal']],
  ['un anillo', 'de color plata', 'plateado', ['platoso', 'platable']],
  ['un abrigo', 'de invierno', 'invernal', ['inviernoso', 'invernable']],
  ['un libro', 'de aventuras', 'aventurero', ['aventural', 'aventurable']],
  ['un árbol', 'de Navidad', 'navideño', ['navidoso', 'navidal']],
  ['la pasta', 'de dientes', 'dental', ['dientoso', 'dientable']],
  ['un día', 'de lluvia', 'lluvioso', ['lluvial', 'lluviable']],
  ['el comedor', 'de la escuela', 'escolar', ['escuelero', 'escuelal']],
  ['unos turistas', 'de Francia', 'franceses', ['francianos', 'francinos']],
  ['un paisaje', 'de montaña', 'montañoso', ['montañal', 'montañable']],
  ['un café', 'de Colombia', 'colombiano', ['colombés', 'colombiense']],
  ['una noche', 'de verano', 'veraniega', ['veranal', 'veranosa']],
  ['un país', 'que está cerca', 'cercano', ['cercal', 'cercoso']],
  ['un pueblo', 'que no está habitado', 'deshabitado', ['habitable', 'habitado']],
  ['una niña', 'que tiene suerte', 'afortunada', ['suertosa', 'suertal']],
  ['una señora', 'que piensa', 'pensativa', ['pensable', 'pensal']],
  ['un animal', 'que come carne', 'carnívoro', ['carnoso', 'carnal']],
  ['un niño', 'que no obedece', 'desobediente', ['obediente', 'obedecible']],
  ['una persona', 'que trabaja mucho', 'trabajadora', ['trabajable', 'trabajosa']],
  ['un alumno', 'que estudia mucho', 'estudioso', ['estudiable', 'estudiado']],
  ['una calle', 'que tiene mucho ruido', 'ruidosa', ['ruidable', 'ruidal']],
  ['un agua', 'que se puede beber', 'potable', ['bebedora', 'bebida']],
  ['un objeto', 'que no se puede romper', 'irrompible', ['rompible', 'rompedor']],
  ['una herida', 'que se puede curar', 'curable', ['curativa', 'curandera']],
]
function canvi(escrit) {
  const [nom, compl, adj, dolents] = triar(CANVIS)
  const esFrase = compl.startsWith('que ')
  const enunciado = `${nom} ${destacar(compl)} → ${nom} ___ (cambia ${esFrase ? 'la frase adjetiva' : 'el complemento del nombre'} por un adjetivo)`
  return escrit
    ? { tipo: 'cas-sn-canvia-escrit', enunciado, respuesta: adj, instruccion: 'Escribe el adjetivo:', puntos: 15 }
    : ex('cas-sn-canvia', enunciado, adj, mezclar([adj, ...dolents]))
}
export const generarCasSnCanvia = () => canvi(false)
export const generarCasSnCanviaEscrit = () => canvi(true)
