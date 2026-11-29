import { randomInt, mezclar } from './common.js'

// Routes and directions (Anglès, 6è). Un mapa de ciudad en cuadrícula
// (4 × 3 cruces, calles con nombre, lugares a los lados de cada tramo,
// semáforos y una rotonda) y, sobre él:
//   - rutas generadas desde START hasta un lugar, escritas en inglés
//     ("Go straight on. Turn left at the traffic lights. Go past the bank…");
//   - un intérprete (seguirIndicacions) que sigue esas frases sobre el mapa:
//     los tests lo usan para comprobar que cada ruta lleva al sitio y que las
//     opciones incorrectas no llevan.
//
// Coordenadas: cruces (x, y), x 0..3 de oeste a este, y 0..2 de sur a norte.
// START está al sur del cruce (1, 0), mirando al norte.

const PUNTS = 10
const PUNTS_RUTA = 15

export const CARRERS_H = ['Station Road', 'Palm Street', 'Lane Street'] // por y
export const CARRERS_V = ['Park Avenue', 'Queen Avenue', 'Apple Street', 'Hill Road'] // por x
export const AMPLADA = 4
export const ALTURA = 3
export const INICI = { x: 1, y: 0, rumb: 'N' }

// Cruces especiales
export const SEMAFORS = ['1,1', '2,0']
export const ROTONDA = '2,2'

// Lugares: tramo ("h:x,y" = de (x,y) a (x+1,y); "v:x,y" = de (x,y) a (x,y+1)),
// lado (N/S en los horizontales, E/W en los verticales) y posición (0, 1, 2 a lo
// largo del tramo; en los verticales solo la 1, la del medio).
export const LLOCS = [
  { nom: 'library', tram: 'h:0,0', costat: 'N', slot: 0 },
  { nom: 'museum', tram: 'h:0,0', costat: 'N', slot: 1 },
  { nom: 'bank', tram: 'h:0,0', costat: 'N', slot: 2 },
  { nom: 'bus stop', tram: 'h:0,0', costat: 'S', slot: 1 },
  { nom: 'restaurant', tram: 'h:1,0', costat: 'N', slot: 0 },
  { nom: 'sports centre', tram: 'h:1,0', costat: 'N', slot: 2 },
  { nom: 'supermarket', tram: 'h:1,0', costat: 'S', slot: 1 },
  { nom: 'chemist', tram: 'h:1,0', costat: 'S', slot: 2 },
  { nom: 'police station', tram: 'h:2,0', costat: 'N', slot: 1 },
  { nom: 'school', tram: 'h:2,0', costat: 'S', slot: 0 },
  { nom: 'cinema', tram: 'h:0,1', costat: 'S', slot: 1 },
  { nom: 'post office', tram: 'h:0,1', costat: 'N', slot: 1 },
  { nom: 'church', tram: 'h:0,1', costat: 'N', slot: 2 },
  { nom: 'internet café', tram: 'h:1,1', costat: 'S', slot: 0 },
  { nom: 'bowling alley', tram: 'h:1,1', costat: 'S', slot: 1 },
  { nom: 'art gallery', tram: 'h:1,1', costat: 'S', slot: 2 },
  { nom: 'town hall', tram: 'h:1,1', costat: 'N', slot: 1 },
  { nom: 'hospital', tram: 'h:2,1', costat: 'S', slot: 2 },
  { nom: 'takeaway', tram: 'h:2,1', costat: 'N', slot: 0 },
  { nom: 'ice rink', tram: 'h:2,1', costat: 'N', slot: 1 },
  { nom: 'swimming pool', tram: 'h:0,2', costat: 'S', slot: 0 },
  { nom: 'park', tram: 'h:0,2', costat: 'N', slot: 1 },
  { nom: 'football stadium', tram: 'h:1,2', costat: 'N', slot: 1 },
  { nom: 'pet shop', tram: 'h:1,2', costat: 'S', slot: 2 },
  { nom: 'theatre', tram: 'v:0,0', costat: 'E', slot: 1 },
  { nom: 'hotel', tram: 'v:3,1', costat: 'W', slot: 1 },
  { nom: 'car park', tram: 'v:3,0', costat: 'E', slot: 1 },
]

// ---- Geometría ----
const MOU = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] }
const DRETA = { N: 'E', E: 'S', S: 'W', W: 'N' }
const ESQUERRA = { N: 'W', W: 'S', S: 'E', E: 'N' }
const CONTRARI = { N: 'S', S: 'N', E: 'W', W: 'E' }
const clau = (x, y) => `${x},${y}`
const existeix = (x, y) => x >= 0 && x < AMPLADA && y >= 0 && y < ALTURA
const seguent = ({ x, y }, rumb) => ({ x: x + MOU[rumb][0], y: y + MOU[rumb][1] })
const girar = (rumb, cap) => (cap === 'left' ? ESQUERRA[rumb] : cap === 'right' ? DRETA[rumb] : rumb)

export function tramEntre(a, b) {
  if (a.y === b.y) return `h:${Math.min(a.x, b.x)},${a.y}`
  return `v:${a.x},${Math.min(a.y, b.y)}`
}
// Nombre de la calle de un tramo, y de la calle que cruza un cruce yendo en "rumb"
const carrerDelTram = (tram) => (tram[0] === 'h' ? CARRERS_H[Number(tram.split(',')[1])] : CARRERS_V[Number(tram.slice(2).split(',')[0])])
const carrerCreuat = ({ x, y }, rumb) => ('NS'.includes(rumb) ? CARRERS_H[y] : CARRERS_V[x])
const carrerPerOnVas = ({ x, y }, rumb) => ('NS'.includes(rumb) ? CARRERS_V[x] : CARRERS_H[y])

// ¿El lugar está a la izquierda o a la derecha yendo en "rumb"?
const costatRelatiu = (lloc, rumb) => (DRETA[rumb] === lloc.costat ? 'right' : ESQUERRA[rumb] === lloc.costat ? 'left' : null)

// Lugares en la esquina de un cruce, en el tramo por el que llegas
function llocsALaCantonada(node, rumb) {
  const abans = seguent(node, CONTRARI[rumb])
  if (!existeix(abans.x, abans.y)) return []
  const tram = tramEntre(abans, node)
  // slot 2 = el extremo con x/y mayor; slot 0 = el menor
  const extrem = node.x + node.y > abans.x + abans.y ? 2 : 0
  return LLOCS.filter((l) => l.tram === tram && l.slot === extrem && tram[0] === 'h')
}

// ¿El lugar está en la esquina de dos calles? (posiciones 0 y 2 de los tramos horizontales)
export function cantonada(lloc) {
  if (lloc.tram[0] !== 'h' || lloc.slot === 1) return null
  const [x, y] = lloc.tram.slice(2).split(',').map(Number)
  return [CARRERS_H[y], CARRERS_V[lloc.slot === 0 ? x : x + 1]]
}

const veinsDeCostat = (lloc) => LLOCS.filter((l) => l !== lloc && l.tram === lloc.tram && l.costat === lloc.costat)

// Frase que distingue el lugar de los otros del mismo lado del tramo
function desambiguacio(lloc) {
  const veins = veinsDeCostat(lloc)
  if (!veins.length) return null
  const c = cantonada(lloc)
  if (c) return `It's on the corner of ${c[0]} and ${c[1]}.`
  const [a, b] = [...veins].sort((p, q) => p.slot - q.slot)
  if (b) return `It's between the ${a.nom} and the ${b.nom}.`
  return `It's next to the ${a.nom}.`
}

// ---- Rutas ----

// Todas las rutas (sin repetir cruces, sin dar media vuelta, como mucho 3
// giros) desde START hasta entrar en el tramo del lugar.
function rutesFins(lloc) {
  const [tipus, coord] = lloc.tram.split(':')
  const [x, y] = coord.split(',').map(Number)
  const extrems = [{ x, y }, tipus === 'h' ? { x: x + 1, y } : { x, y: y + 1 }]
  const resultat = []
  function explora(node, rumbArribada, cami, girs) {
    if (cami.length > 7 || girs > 3) return
    for (const [i, a] of extrems.entries()) {
      if (a.x !== node.x || a.y !== node.y) continue
      const b = extrems[1 - i]
      const rumbFinal = Object.keys(MOU).find((r) => seguent(a, r).x === b.x && seguent(a, r).y === b.y)
      if (rumbFinal !== CONTRARI[rumbArribada]) resultat.push({ nodes: [...cami], rumbFinal })
    }
    for (const r of Object.keys(MOU)) {
      if (r === CONTRARI[rumbArribada]) continue
      const n = seguent(node, r)
      if (!existeix(n.x, n.y) || cami.some((c) => c.x === n.x && c.y === n.y)) continue
      explora(n, r, [...cami, n], girs + (r !== rumbArribada ? 1 : 0))
    }
  }
  explora({ x: INICI.x, y: INICI.y }, INICI.rumb, [{ x: INICI.x, y: INICI.y }], 0)
  return resultat
}

// Una ruta al azar entre las más cortas (hasta 1 tramo más que la mínima).
export function rutaFins(lloc) {
  const totes = rutesFins(lloc)
  const minim = Math.min(...totes.map((r) => r.nodes.length))
  return { ...triar(totes.filter((r) => r.nodes.length <= minim + 1)), lloc }
}

const triar = (llista) => llista[randomInt(0, llista.length - 1)]

// Las frases de una ruta: [{ text, clau?, grup? }]. "clau" es la palabra que se
// puede quitar (completar) o cambiar (left ↔ right) para hacer opciones falsas.
export function descriure(ruta, { amagarDesti = false } = {}) {
  const { nodes, rumbFinal, lloc } = ruta
  const frases = [{ text: `Go straight on along ${CARRERS_V[INICI.x]}.` }]
  let rumb = INICI.rumb
  let rectesDesDeLaReferencia = 0 // cruces pasados de largo desde el último sitio "anclado"
  const comptadorGir = { left: 0, right: 0 }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    const rumbSortida = i + 1 < nodes.length ? Object.keys(MOU).find((r) => seguent(node, r).x === nodes[i + 1].x && seguent(node, r).y === nodes[i + 1].y) : rumbFinal
    const gir = rumbSortida === rumb ? 'straight' : DRETA[rumb] === rumbSortida ? 'right' : 'left'
    const k = clau(node.x, node.y)
    const especial = SEMAFORS.includes(k) ? 'the traffic lights' : k === ROTONDA ? 'the roundabout' : null
    if (gir === 'straight') {
      const darrer = i === nodes.length - 1
      if (especial && (darrer || Math.random() < 0.6)) {
        frases.push({ text: `Go straight on at ${especial}.` })
        rectesDesDeLaReferencia = 0
      } else if (darrer || Math.random() < 0.4) {
        frases.push({ text: `Go across ${carrerCreuat(node, rumb)}.`, clau: 'across', grup: 'mov' })
        rectesDesDeLaReferencia = 0
      } else {
        rectesDesDeLaReferencia++
      }
      // "the second turning" se cuenta desde el último sitio nombrado
      if (rectesDesDeLaReferencia === 0) {
        comptadorGir.left = 0
        comptadorGir.right = 0
      } else {
        for (const c of ['left', 'right']) if (existeix(seguent(node, girar(rumb, c)).x, seguent(node, girar(rumb, c)).y)) comptadorGir[c]++
      }
    } else {
      const opcions = []
      if (especial) opcions.push(`Turn ${gir} at ${especial}.`)
      const cant = llocsALaCantonada(node, rumb)
      if (cant.length === 1) opcions.push(`Turn ${gir} at the ${cant[0].nom}.`)
      opcions.push(`Turn ${gir} into ${carrerPerOnVas(node, rumbSortida)}.`)
      const n = comptadorGir[gir] + 1
      if (!especial && n <= 2) opcions.push(`Take the ${n === 1 ? 'first' : 'second'} turning on the ${gir}.`)
      if (rectesDesDeLaReferencia === 0) opcions.push(`Turn ${gir}.`)
      frases.push({ text: triar(opcions), clau: gir, grup: 'dir' })
      rectesDesDeLaReferencia = 0
      comptadorGir.left = 0
      comptadorGir.right = 0
    }
    rumb = rumbSortida
    // Por el tramo siguiente (si no es el último): "Go along…" o "Go past…"
    if (i + 1 < nodes.length && gir !== 'straight' && Math.random() < 0.5) {
      const tram = tramEntre(node, nodes[i + 1])
      // Sin el de la esquina donde giras luego ("Go past the library. Turn right at the library")
      const cantonadaSeguent = llocsALaCantonada(nodes[i + 1], rumbSortida)
      const passats = LLOCS.filter((l) => l.tram === tram && l !== lloc && !cantonadaSeguent.includes(l))
      if (passats.length && Math.random() < 0.6) frases.push({ text: `Go past the ${triar(passats).nom}.`, clau: 'past', grup: 'mov' })
      else frases.push({ text: `Go along ${carrerDelTram(tram)}.`, clau: 'along', grup: 'mov' })
    }
  }
  const costat = costatRelatiu(lloc, rumb)
  frases.push({ text: amagarDesti ? `It's on your ${costat}.` : `The ${lloc.nom} is on your ${costat}.`, clau: costat, grup: 'dir' })
  const extra = desambiguacio(lloc)
  if (extra) frases.push({ text: extra })
  return frases
}

export const text = (frases) => frases.map((f) => f.text).join(' ')

// ---- El intérprete: sigue unas indicaciones sobre el mapa ----
// Devuelve el lugar donde acabas y los tramos recorridos (o null si las
// frases no acaban en un lugar o no tienen sentido en el mapa).
export function seguirIndicacions(indicacions) {
  return interpretar(partirFrases(indicacions)).final ?? null
}

const partirFrases = (indicacions) => indicacions.match(/[^.]+\./g)?.map((f) => f.trim()) ?? []

// Sigue las frases una a una. Devuelve { final: { lloc, recorregut } } si
// acaban en un lugar; { estat } si aún no han acabado (dónde estás, hacia
// dónde vas y por dónde has pasado); o {} si no tienen sentido en el mapa.
function interpretar(frases) {
  let node = { x: INICI.x, y: INICI.y } // el próximo cruce al que llegas
  let rumb = INICI.rumb
  let alNode = false // ¿ya estás en el cruce "node" (y sales de él en "rumb")?
  const recorregut = []
  // Avanza hasta un cruce que cumpla "condicio"; devuelve false si te sales del mapa
  function avanca(condicio) {
    for (let passos = 0; passos < 10; passos++) {
      if (alNode) {
        const n = seguent(node, rumb)
        if (!existeix(n.x, n.y)) return false
        recorregut.push(tramEntre(node, n))
        node = n
      }
      alNode = true
      if (condicio(node)) return true
    }
    return false
  }
  const giraA = (cap) => {
    const nou = girar(rumb, cap)
    const n = seguent(node, nou)
    if (!existeix(n.x, n.y)) return false
    rumb = nou
    return true
  }
  let m
  for (const [i, f] of frases.entries()) {
    if (f === 'Go straight on.') continue
    // "Go along X" / "Go straight on along X": X tiene que ser la calle por la que vas
    if ((m = f.match(/^Go (?:straight on )?along (.+)\.$/))) {
      if (carrerPerOnVas(node, rumb) !== m[1]) return {}
      continue
    }
    // "Go past X": X tiene que estar en el tramo por el que vas
    if ((m = f.match(/^Go past the (.+)\.$/))) {
      if (!alNode) return {}
      const tram = tramEntre(node, seguent(node, rumb))
      if (!LLOCS.some((l) => l.nom === m[1] && l.tram === tram)) return {}
      continue
    }
    if ((m = f.match(/^Go across (.+)\.$/))) {
      if (!avanca((n) => carrerCreuat(n, rumb) === m[1])) return {}
      continue
    }
    if ((m = f.match(/^Go straight on at the (traffic lights|roundabout)\.$/))) {
      const es = (n) => (m[1] === 'roundabout' ? clau(n.x, n.y) === ROTONDA : SEMAFORS.includes(clau(n.x, n.y)))
      if (!avanca(es)) return {}
      continue
    }
    if ((m = f.match(/^Turn (left|right)(?: (into|at) (.+))?\.$/))) {
      const [, cap, tipus, que] = m
      let condicio = () => true
      if (tipus === 'into') condicio = (n) => carrerPerOnVas(n, girar(rumb, cap)) === que
      else if (que === 'the traffic lights') condicio = (n) => SEMAFORS.includes(clau(n.x, n.y))
      else if (que === 'the roundabout') condicio = (n) => clau(n.x, n.y) === ROTONDA
      else if (que) condicio = (n) => llocsALaCantonada(n, rumb).some((l) => `the ${l.nom}` === que)
      if (!avanca(condicio) || !giraA(cap)) return {}
      continue
    }
    if ((m = f.match(/^Take the (first|second) turning on the (left|right)\.$/))) {
      const [, ordinal, cap] = m
      let falten = ordinal === 'first' ? 1 : 2
      const condicio = (n) => {
        const s = seguent(n, girar(rumb, cap))
        return existeix(s.x, s.y) && --falten === 0
      }
      if (!avanca(condicio) || !giraA(cap)) return {}
      continue
    }
    // Final: "The X is on your left." / "It's on your left." (+ "It's next to…")
    if ((m = f.match(/^(?:The (.+) is|It's) on your (left|right)\.$/))) {
      if (!alNode) avanca(() => true)
      const n = seguent(node, rumb)
      if (!existeix(n.x, n.y)) return {}
      const tram = tramEntre(node, n)
      recorregut.push(tram)
      const candidats = LLOCS.filter((l) => l.tram === tram && costatRelatiu(l, rumb) === m[2])
      const resta = frases.slice(i + 1).join(' ')
      const encaixa = (l) => {
        if (m[1] && l.nom !== m[1]) return false
        if (!resta) return true
        return desambiguacio(l) === resta
      }
      const trobats = candidats.filter(encaixa)
      return trobats.length === 1 ? { final: { lloc: trobats[0], recorregut } } : {}
    }
    // ("It's next to…" solo después de la frase final)
    return {}
  }
  return { estat: { node, rumb, alNode, recorregut } }
}

// ---- Generadores ----

const NOMS = LLOCS.map((l) => l.nom)
// Lugares que se pueden pedir como destino (los del lado de START, los de
// tramos verticales y los demás: todos tienen ruta)
const DESTINS = LLOCS.filter((l) => rutesFins(l).length)

function otrosLlocs(lloc, n, preferits = []) {
  const pref = preferits.filter((l) => l !== lloc)
  const resta = mezclar(LLOCS.filter((l) => l !== lloc && !pref.includes(l)))
  return [...mezclar(pref), ...resta].slice(0, n).map((l) => l.nom)
}

// "Go straight on… It's on your left. Where are you?" → el lugar
export function generarDirOnEts() {
  for (;;) {
    const lloc = triar(DESTINS)
    const ruta = rutaFins(lloc)
    const frases = descriure(ruta, { amagarDesti: true })
    const indicacions = text(frases)
    if (seguirIndicacions(indicacions)?.lloc !== lloc) continue
    // Opciones: el destino, el de enfrente o al lado (para fijarse en left/right)
    const propers = LLOCS.filter((l) => l.tram === lloc.tram)
    return {
      tipo: 'dir-on-ets',
      enunciado: `You are at START. ${indicacions} Where are you?`,
      respuesta: lloc.nom,
      opciones: mezclar([lloc.nom, ...otrosLlocs(lloc, 2, propers)]),
      mapa: {},
      puntos: PUNTS_RUTA,
    }
  }
}

// Cambia left ↔ right en una frase
const girarParaula = (t) => t.replace(/\b(left|right)\b/, (p) => (p === 'left' ? 'right' : 'left'))

// La ruta dibujada en el mapa → cuál de las tres descripciones es la buena
export function generarDirQuinaRuta() {
  for (;;) {
    const lloc = triar(DESTINS)
    const ruta = rutaFins(lloc)
    const frases = descriure(ruta)
    const bona = text(frases)
    const seguida = seguirIndicacions(bona)
    if (seguida?.lloc !== lloc) continue
    const canviables = frases.map((f, i) => (f.grup === 'dir' ? i : -1)).filter((i) => i >= 0)
    const dolentes = new Set()
    for (const i of mezclar(canviables)) {
      const d = text(frases.map((f, j) => (j === i ? { text: girarParaula(f.text) } : f)))
      if (seguirIndicacions(d)?.lloc !== lloc) dolentes.add(d)
    }
    if (dolentes.size < 2) continue
    return {
      tipo: 'dir-quina-ruta',
      enunciado: `Look at the route on the map. Which directions take you from START to the ${lloc.nom}?`,
      respuesta: bona,
      opciones: mezclar([bona, ...[...dolentes].slice(0, 2)]),
      mapa: { recorregut: seguida.recorregut, desti: lloc.nom },
      puntos: PUNTS_RUTA,
    }
  }
}

export const PARAULES_COMPLETA = { dir: ['left', 'right'], mov: ['past', 'along', 'across'] }

// "Go ___ the bank." → past · "Turn ___ at the traffic lights." → left
function completar(escrit) {
  for (;;) {
    const lloc = triar(DESTINS)
    const ruta = rutaFins(lloc)
    const frases = descriure(ruta)
    const seguida = seguirIndicacions(text(frases))
    if (seguida?.lloc !== lloc) continue
    const candidates = frases.map((f, i) => (f.clau ? i : -1)).filter((i) => i >= 0)
    const i = triar(candidates)
    const f = frases[i]
    const opcions = PARAULES_COMPLETA[f.grup]
    // Cada palabra incorrecta tiene que llevar a otro sitio (o no tener sentido)
    const ambParaula = (p) => text(frases.map((x, j) => (j === i ? { text: x.text.replace(new RegExp(`\\b${f.clau}\\b`), p) } : x)))
    if (opcions.some((p) => p !== f.clau && seguirIndicacions(ambParaula(p))?.lloc === lloc)) continue
    const ambForat = frases.map((x, j) => (j === i ? x.text.replace(new RegExp(`\\b${f.clau}\\b`), '___') : x.text)).join(' ')
    return {
      tipo: escrit ? 'dir-completa-escrit' : 'dir-completa',
      enunciado: ambForat,
      respuesta: f.clau,
      ...(escrit ? { instruccion: 'Look at the route and write the missing word.' } : { opciones: [...opcions] }),
      mapa: { recorregut: seguida.recorregut, desti: lloc.nom },
      puntos: escrit ? PUNTS_RUTA : PUNTS,
    }
  }
}

export const generarDirCompleta = () => completar(false)
export const generarDirCompletaEscrit = () => completar(true)

// ---- Preposiciones de lugar: next to, opposite, between, on the corner of ----
export const PREPOSICIONS = ['next to', 'opposite', 'between', 'on the corner of']

export function relacions() {
  const r = []
  for (const l of LLOCS) {
    const veins = veinsDeCostat(l)
    for (const v of veins) if (Math.abs(v.slot - l.slot) === 1) r.push({ prep: 'next to', a: l, b: [v] })
    const davant = LLOCS.find((o) => o.tram === l.tram && o.costat !== l.costat && o.slot === l.slot)
    if (davant) r.push({ prep: 'opposite', a: l, b: [davant] })
    const [ant, seg] = [veins.find((v) => v.slot === l.slot - 1), veins.find((v) => v.slot === l.slot + 1)]
    if (ant && seg) r.push({ prep: 'between', a: l, b: [ant, seg] })
    const c = cantonada(l)
    if (c) r.push({ prep: 'on the corner of', a: l, carrers: c })
  }
  return r
}
const RELACIONS = relacions()
const objecte = (rel) => (rel.carrers ? `${rel.carrers[0]} and ${rel.carrers[1]}` : rel.b.map((x) => `the ${x.nom}`).join(' and '))

export function generarDirOnEs() {
  const rel = triar(RELACIONS)
  const ex = (enunciado, respuesta, opciones) => ({ tipo: 'dir-on-es', enunciado, respuesta, opciones, mapa: {}, puntos: PUNTS })
  if (rel.carrers || Math.random() < 0.6) {
    return ex(`Look at the map. The ${rel.a.nom} is ___ ${objecte(rel)}.`, rel.prep, [...PREPOSICIONS])
  }
  // Al revés: "What is opposite the museum?" (solo si la respuesta es única)
  const iguals = RELACIONS.filter((x) => x.prep === rel.prep && !x.carrers && objecte(x) === objecte(rel))
  if (iguals.length !== 1) return generarDirOnEs()
  // Opciones: otros sitios del mismo tramo (sin los de la pregunta)
  const propers = LLOCS.filter((l) => l.tram === rel.a.tram && !rel.b.includes(l))
  const altres = otrosLlocs(rel.a, 4, propers).filter((n) => !rel.b.some((b) => b.nom === n)).slice(0, 2)
  return ex(`Look at the map. What is ${rel.prep} ${objecte(rel)}?`, rel.a.nom, mezclar([rel.a.nom, ...altres]))
}

// ---- Construir la ruta (fase B) ----

export const FRASE_INICI = `Go straight on along ${CARRERS_V[INICI.x]}.`
export const MAX_FRASES_RUTA = 12

// Dónde te dejan unas frases a medio camino: { recorregut, cap } (cap = el
// cruce donde estás y hacia dónde vas, para dibujar la flecha) o null.
export function estatRuta(frases) {
  const { estat } = interpretar(frases)
  if (!estat) return null
  const { node, rumb, alNode, recorregut } = estat
  return { recorregut, cap: alNode ? { ...node, rumb } : null }
}

// Los botones que salen en el cruce al que llegas: seguir recto (cruzando la
// calle o en el semáforo / la rotonda), girar a un lado o al otro (si no te
// sales del mapa) y, si ya vas por una calle, acabar: "The X is on your left".
export function passosPossibles(frases, desti) {
  const { estat } = interpretar(frases)
  if (!estat) return []
  const { node, rumb, alNode } = estat
  const final = alNode ? ['left', 'right'].map((c) => `The ${desti} is on your ${c}.`) : []
  if (frases.length >= MAX_FRASES_RUTA) return final
  const cruce = alNode ? seguent(node, rumb) : node
  const k = clau(cruce.x, cruce.y)
  const especial = SEMAFORS.includes(k) ? 'the traffic lights' : k === ROTONDA ? 'the roundabout' : null
  const passos = []
  const recte = seguent(cruce, rumb)
  if (existeix(recte.x, recte.y)) passos.push(especial ? `Go straight on at ${especial}.` : `Go across ${carrerCreuat(cruce, rumb)}.`)
  for (const c of ['left', 'right']) {
    const nou = girar(rumb, c)
    const s = seguent(cruce, nou)
    if (existeix(s.x, s.y)) passos.push(especial ? `Turn ${c} at ${especial}.` : `Turn ${c} into ${carrerPerOnVas(cruce, nou)}.`)
  }
  return [...passos, ...final]
}

// La ruta del alumno, con la frase que sitúa el lugar ("It's next to…") si
// hace falta: para enseñarla entera al acertar.
export function rutaAmbDesambiguacio(indicacions, nom) {
  const extra = desambiguacio(LLOCS.find((l) => l.nom === nom))
  return extra ? `${indicacions} ${extra}` : indicacions
}

// "Describe the route from START to the swimming pool": vale cualquier ruta que llegue
export function generarDirConstrueix() {
  const lloc = triar(DESTINS)
  const model = text(descriure(rutaFins(lloc)))
  return {
    tipo: 'dir-construeix',
    enunciado: `Describe the route from START to the ${lloc.nom}.`,
    respuesta: model,
    ruta: { desti: lloc.nom, model: seguirIndicacions(model).recorregut },
    puntos: PUNTS_RUTA,
  }
}

// La ruta dibujada y sus frases desordenadas → ponerlas en orden
export function generarDirOrdena() {
  for (;;) {
    const lloc = triar(DESTINS)
    const frases = descriure(rutaFins(lloc)).map((f) => f.text)
    const bona = frases.join(' ')
    const seguida = seguirIndicacions(bona)
    if (seguida?.lloc !== lloc || frases.length < 3) continue
    const ruta = { desti: lloc.nom, model: seguida.recorregut }
    // Desordenadas de verdad: que el orden de salida no sea ya uno bueno
    let barrejades = mezclar(frases)
    while (rutaCorrecta({ tipo: 'dir-ordena', ruta }, barrejades.join(' '))) barrejades = mezclar(frases)
    return {
      tipo: 'dir-ordena',
      enunciado: `Put the directions in order: from START to the ${lloc.nom}.`,
      respuesta: bona,
      frases: barrejades,
      ruta,
      puntos: PUNTS_RUTA,
    }
  }
}

// Construir: llega al destino. Ordenar: además, por el mismo camino.
export function rutaCorrecta(ejercicio, indicacions) {
  const r = seguirIndicacions(indicacions)
  if (r?.lloc.nom !== ejercicio.ruta.desti) return false
  return ejercicio.tipo !== 'dir-ordena' || r.recorregut.join() === ejercicio.ruta.model.join()
}

export { NOMS }
