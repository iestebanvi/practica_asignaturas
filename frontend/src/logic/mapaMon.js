import { randomInt, mezclar } from './common.js'
import { AMPLE, ALT, LON0, LON1, LAT0, LAT1 } from './mapaMonGeo.js'

// Reptes "Expedient 1492": ejercicios sobre un mapa del mundo (como la
// actividad de localización del examen). Cuatro formas de preguntar:
//   - mapa-punt: un punto marcado; ¿qué lugar es? (5 nombres)
//   - mapa-numero: 5 puntos numerados; ¿qué número es tal lugar?
//   - mapa-taula: 6 puntos numerados; dar el número de cada lugar (como el examen)
//   - mapa-ruta: una ruta dibujada; ¿de quién es?
// Los lugares y las rutas llevan los temas del banco de preguntas (1 = etapes,
// 3 = Ruta de la Seda i Marco Polo, 4 = noves rutes, 5 = Colom, 6 = conquesta,
// 8 = altres dades de l'examen): el parámetro "temes" de un nivel elige cuáles.

const PUNTOS_MAPA = 10
const NUM_OPCIONS = 5
const PUNTS_NUMERO = 5
const PUNTS_TAULA = 6
// Dos puntos de una misma pregunta no pueden estar más cerca (en unidades del
// mapa, que mide AMPLE de ancho): se taparían.
export const DISTANCIA_MINIMA = 40

// Grupo para elegir distractores parecidos: países; ciudades, islas y cabos;
// continentes y océanos.
const GRUP = { pais: 'pais', ciutat: 'lloc', illa: 'lloc', cap: 'lloc', continent: 'gran', mar: 'gran' }

// nom: el de las opciones; frase: con artículo, para el enunciado; dins: los
// lugares que lo contienen (no pueden salir en la misma pregunta: un punto en
// Lisboa también está en Portugal).
export const LLOCS = [
  // Continentes y océanos
  { id: 'europa', nom: 'Europa', frase: 'Europa', tipus: 'continent', lon: 15, lat: 52, temes: [3, 8] },
  { id: 'asia', nom: 'Àsia', frase: 'Àsia', tipus: 'continent', lon: 92, lat: 55, temes: [3, 8] },
  { id: 'africa', nom: 'Àfrica', frase: "l'Àfrica", tipus: 'continent', lon: 20, lat: 5, temes: [4, 8] },
  { id: 'america-nord', nom: 'Amèrica del Nord', frase: "l'Amèrica del Nord", tipus: 'continent', lon: -102, lat: 45, temes: [5, 8] },
  { id: 'america-sud', nom: 'Amèrica del Sud', frase: "l'Amèrica del Sud", tipus: 'continent', lon: -62, lat: -22, temes: [5, 8] },
  { id: 'atlantic', nom: 'Oceà Atlàntic', frase: "l'oceà Atlàntic", tipus: 'mar', lon: -38, lat: 28, temes: [4, 5, 8] },
  { id: 'pacific', nom: 'Oceà Pacífic', frase: "l'oceà Pacífic", tipus: 'mar', lon: -135, lat: 5, temes: [3, 8] },
  { id: 'indic', nom: 'Oceà Índic', frase: "l'oceà Índic", tipus: 'mar', lon: 75, lat: -22, temes: [3, 4, 8] },
  { id: 'mediterrani', nom: 'Mar Mediterrani', frase: 'el mar Mediterrani', tipus: 'mar', lon: 18, lat: 35, temes: [3] },
  // Países y reinos
  { id: 'portugal', nom: 'Portugal', frase: 'Portugal', tipus: 'pais', lon: -8.2, lat: 39.6, temes: [4, 8], dins: ['europa'] },
  { id: 'castella', nom: 'Castella', frase: 'Castella', tipus: 'pais', lon: -3.7, lat: 41, temes: [5, 8], dins: ['europa'] },
  { id: 'india', nom: 'Índia', frase: "l'Índia", tipus: 'pais', lon: 78.5, lat: 22, temes: [4, 8], dins: ['asia'] },
  { id: 'xina', nom: 'Xina', frase: 'la Xina', tipus: 'pais', lon: 103, lat: 34, temes: [3, 8], dins: ['asia'] },
  { id: 'mexic', nom: 'Mèxic', frase: 'Mèxic', tipus: 'pais', lon: -102, lat: 24, temes: [6, 8], dins: ['america-nord'] },
  { id: 'peru', nom: 'Perú', frase: 'el Perú', tipus: 'pais', lon: -75, lat: -9.5, temes: [6, 8], dins: ['america-sud'] },
  { id: 'brasil', nom: 'Brasil', frase: 'el Brasil', tipus: 'pais', lon: -50, lat: -10, temes: [8], dins: ['america-sud'] },
  // Ciudades, islas y cabos
  { id: 'venecia', nom: 'Venècia', frase: 'Venècia', tipus: 'ciutat', lon: 12.3, lat: 45.4, temes: [3], dins: ['europa'] },
  { id: 'istanbul', nom: 'Istanbul', frase: 'Istanbul', tipus: 'ciutat', lon: 28.6, lat: 41.1, temes: [3], dins: ['europa'] },
  { id: 'samarcanda', nom: 'Samarcanda', frase: 'Samarcanda', tipus: 'ciutat', lon: 67, lat: 39.7, temes: [3], dins: ['asia'] },
  { id: 'xian', nom: "Xi'an", frase: "Xi'an", tipus: 'ciutat', lon: 108.9, lat: 34.3, temes: [3], dins: ['asia', 'xina'] },
  { id: 'pequin', nom: 'Pequín (Cambaluc)', frase: 'Pequín (Cambaluc)', tipus: 'ciutat', lon: 116.4, lat: 39.9, temes: [3], dins: ['asia', 'xina'] },
  { id: 'lisboa', nom: 'Lisboa', frase: 'Lisboa', tipus: 'ciutat', lon: -9.1, lat: 38.7, temes: [4], dins: ['europa', 'portugal'] },
  { id: 'calicut', nom: 'Calicut', frase: 'Calicut', tipus: 'ciutat', lon: 75.8, lat: 11.2, temes: [4], dins: ['asia', 'india'] },
  { id: 'bona-esperanca', nom: 'Cap de Bona Esperança', frase: 'el cap de Bona Esperança', tipus: 'cap', lon: 18.5, lat: -34.4, temes: [4], dins: ['africa'] },
  { id: 'palos', nom: 'Palos', frase: 'Palos', tipus: 'ciutat', lon: -6.9, lat: 37.2, temes: [5], dins: ['europa', 'castella'] },
  { id: 'canaries', nom: 'Illes Canàries', frase: 'les illes Canàries', tipus: 'illa', lon: -15.5, lat: 28.3, temes: [5], dins: ['africa'] },
  { id: 'bahames', nom: 'Bahames', frase: 'les Bahames', tipus: 'illa', lon: -76.5, lat: 24.5, temes: [5], dins: ['america-nord'] },
  { id: 'cuba', nom: 'Cuba', frase: 'Cuba', tipus: 'illa', lon: -79.5, lat: 21.8, temes: [5], dins: ['america-nord'] },
  { id: 'santo-domingo', nom: 'Santo Domingo', frase: 'Santo Domingo', tipus: 'illa', lon: -70.5, lat: 19, temes: [5], dins: ['america-nord'] },
  { id: 'tenochtitlan', nom: 'Tenochtitlan', frase: 'Tenochtitlan', tipus: 'ciutat', lon: -99.1, lat: 19.4, temes: [6], dins: ['america-nord', 'mexic'] },
]

// Rutas dibujadas (puntos [lon, lat] por donde pasan, en orden).
export const RUTES = [
  {
    id: 'colom',
    nom: 'El primer viatge de Colom',
    temes: [5],
    punts: [[-6.9, 37.2], [-15.5, 28.3], [-40, 26], [-62, 25], [-75, 24.3], [-77.5, 21.6], [-70.5, 19.3]],
  },
  {
    id: 'gama',
    nom: 'El viatge de Vasco da Gama',
    temes: [4],
    punts: [[-9.1, 38.7], [-18, 20], [-23, 5], [-12, -18], [8, -32], [18.5, -34.6], [33, -27], [40.5, -14], [41, -3], [58, 8], [75.8, 11.2]],
  },
  {
    id: 'polo',
    nom: 'El viatge de Marco Polo',
    temes: [3],
    punts: [[12.3, 45.4], [28.6, 41.1], [50, 36], [67, 39.7], [80, 40], [95, 40.5], [108.9, 34.3], [116.4, 39.9]],
  },
  {
    id: 'cortes',
    nom: 'La conquesta de Mèxic (Cortés)',
    temes: [6],
    punts: [[-80.5, 22], [-86.5, 21], [-91, 19.5], [-96.1, 19.2], [-99.1, 19.4]],
  },
  {
    id: 'pizarro',
    nom: 'La conquesta del Perú (Pizarro)',
    temes: [6],
    punts: [[-79.5, 9], [-81, 1], [-80.4, -3.6], [-78.5, -7.2], [-72, -13.5]],
  },
]

// Coordenadas del mapa (las mismas que el dibujo de mapaMonGeo.js).
export function projectar(lon, lat) {
  const l = lon < LON0 ? lon + 360 : lon
  return { x: ((l - LON0) / (LON1 - LON0)) * AMPLE, y: ((LAT0 - lat) / (LAT0 - LAT1)) * ALT }
}

export const llocPerId = (id) => LLOCS.find((l) => l.id === id)

function distancia(a, b) {
  const pa = projectar(a.lon, a.lat)
  const pb = projectar(b.lon, b.lat)
  return Math.hypot(pa.x - pb.x, pa.y - pb.y)
}

// Dos lugares que no pueden salir juntos: uno dentro del otro.
const unDinsAltre = (a, b) => (a.dins ?? []).includes(b.id) || (b.dins ?? []).includes(a.id)

// ...y, si salen como puntos a la vez, tampoco demasiado cerca.
export const xoquen = (a, b) => unDinsAltre(a, b) || distancia(a, b) < DISTANCIA_MINIMA

// Lugares de los temas del nivel (sin temas: todos).
export function llocsDelsTemes(temes) {
  if (!temes?.length) return LLOCS
  const llocs = LLOCS.filter((l) => l.temes.some((t) => temes.includes(t)))
  return llocs.length ? llocs : LLOCS
}

// n lugares que se pueden marcar a la vez: primero de los temas del nivel y,
// si no hay bastantes, del resto del mapa.
function triarPunts(temes, n) {
  const delsTemes = mezclar(llocsDelsTemes(temes))
  const resta = mezclar(LLOCS.filter((l) => !delsTemes.includes(l)))
  const triats = []
  for (const lloc of [...delsTemes, ...resta]) {
    if (triats.length === n) break
    if (triats.every((t) => !xoquen(t, lloc))) triats.push(lloc)
  }
  return triats
}

const puntNumerat = (lloc, i) => ({ ...projectar(lloc.lon, lloc.lat), numero: i + 1 })

// mapa-punt: un punto marcado y 5 nombres del mismo grupo (países, ciudades e
// islas, o continentes y océanos) que no contengan al lugar ni estén dentro.
export function generarMapaPunt(_nivel, params = {}) {
  const candidats = llocsDelsTemes(params.temes)
  const lloc = candidats[randomInt(0, candidats.length - 1)]
  const possibles = LLOCS.filter((l) => l !== lloc && !unDinsAltre(l, lloc))
  const mateixGrup = mezclar(possibles.filter((l) => GRUP[l.tipus] === GRUP[lloc.tipus]))
  const altres = mezclar(possibles.filter((l) => GRUP[l.tipus] !== GRUP[lloc.tipus]))
  const distractors = [...mateixGrup, ...altres].slice(0, NUM_OPCIONS - 1)
  return {
    tipo: 'mapa-punt',
    enunciado: 'Quin lloc està marcat al mapa?',
    respuesta: lloc.nom,
    opciones: mezclar([lloc.nom, ...distractors.map((l) => l.nom)]),
    mapaMon: { punts: [{ ...projectar(lloc.lon, lloc.lat), destacat: true }] },
    puntos: PUNTOS_MAPA,
  }
}

// mapa-numero: 5 puntos numerados; se pregunta por uno de los temas del nivel.
export function generarMapaNumero(_nivel, params = {}) {
  const llocs = triarPunts(params.temes, PUNTS_NUMERO)
  const delsTemes = llocsDelsTemes(params.temes)
  const opcions = llocs.filter((l) => delsTemes.includes(l))
  const lloc = (opcions.length ? opcions : llocs)[randomInt(0, (opcions.length || llocs.length) - 1)]
  return {
    tipo: 'mapa-numero',
    enunciado: `Quin número és ${lloc.frase}?`,
    respuesta: String(llocs.indexOf(lloc) + 1),
    opciones: llocs.map((_, i) => String(i + 1)),
    mapaMon: { punts: llocs.map(puntNumerat) },
    puntos: PUNTOS_MAPA,
  }
}

// mapa-taula: 6 puntos numerados y la lista de sus nombres (desordenada): hay
// que dar el número de cada uno. La respuesta son los números en el orden de
// la lista, separados por comas ("3,1,6,2,5,4").
export function generarMapaTaula(_nivel, params = {}) {
  const llocs = triarPunts(params.temes, PUNTS_TAULA)
  const files = mezclar(llocs.map((l, i) => ({ nom: l.nom, numero: i + 1 })))
  return {
    tipo: 'mapa-taula',
    enunciado: 'Tria el número de cada lloc del mapa.',
    files: files.map((f) => f.nom),
    respuesta: files.map((f) => f.numero).join(','),
    mapaMon: { punts: llocs.map(puntNumerat) },
    puntos: PUNTOS_MAPA * 2,
  }
}

// Texto de la solución de mapa-taula para enseñarla: "Perú: 3 · Mèxic: 1 · …".
export function solucioTaula(ejercicio) {
  const numeros = ejercicio.respuesta.split(',')
  return ejercicio.files.map((nom, i) => `${nom}: ${numeros[i]}`).join(' · ')
}

// mapa-ruta: una ruta dibujada; las opciones son todas las rutas.
export function generarMapaRuta(_nivel, params = {}) {
  const temes = params.temes ?? []
  const candidates = temes.length ? RUTES.filter((r) => r.temes.some((t) => temes.includes(t))) : RUTES
  const ruta = (candidates.length ? candidates : RUTES)[randomInt(0, (candidates.length || RUTES.length) - 1)]
  return {
    tipo: 'mapa-ruta',
    enunciado: 'Quina ruta està dibuixada al mapa?',
    respuesta: ruta.nom,
    opciones: mezclar(RUTES.map((r) => r.nom)),
    mapaMon: { ruta: ruta.punts.map(([lon, lat]) => projectar(lon, lat)) },
    puntos: PUNTOS_MAPA,
  }
}

// Marco alrededor de los puntos y la ruta, y ancho mínimo de la parte que se
// enseña (en unidades del mapa): así se acerca a la zona de la pregunta (en el
// móvil los puntos de todo el mundo se verían diminutos) sin perder contexto.
const MARGE = 70
const AMPLE_MINIM = 480

// Parte del mapa que se enseña ("x y ample alt" del viewBox), con la misma
// proporción que el mapa entero.
export function vista(punts, ruta) {
  const tots = [...punts, ...(ruta ?? [])]
  if (!tots.length) return `0 0 ${AMPLE} ${ALT}`
  const xs = tots.map((p) => p.x)
  const ys = tots.map((p) => p.y)
  let w = Math.max(Math.max(...xs) - Math.min(...xs) + 2 * MARGE, AMPLE_MINIM)
  w = Math.min(Math.max(w, ((Math.max(...ys) - Math.min(...ys) + 2 * MARGE) * AMPLE) / ALT), AMPLE)
  const h = (w * ALT) / AMPLE
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2
  const x = Math.min(Math.max(cx - w / 2, 0), AMPLE - w)
  const y = Math.min(Math.max(cy - h / 2, 0), ALT - h)
  return [x, y, w, h].map((v) => Math.round(v * 10) / 10).join(' ')
}
