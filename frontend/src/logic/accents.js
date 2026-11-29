import { randomInt, mezclar } from './common.js'
import { PARAULES, DIERESI } from './accentsParaules.js'

// Acentuación (Català, 6è): sílaba tónica, agudes/planes/esdrúixoles,
// separar en sílabas, diptongos e hiatos, cómo se escribe, accent obert o
// tancat, por qué lleva (o no) acento y dièresi. Todo de opción múltiple y
// generado a partir de la lista de accentsParaules.js. Las normas siguen la
// Ortografia catalana del IEC (2016) y el dossier de clase.

const PUNTS = 10
const ACCENTS = 'àèéíòóú'
const SENSE_ACCENT = { à: 'a', è: 'e', é: 'e', í: 'i', ò: 'o', ó: 'o', ú: 'u', ï: 'i', ü: 'u' }
const VOCAL = /[aeiouàèéíòóúïü]/

const treuAccents = (t) => t.replace(/[àèéíòóúïü]/g, (c) => SENSE_ACCENT[c])
const triar = (llista) => llista[randomInt(0, llista.length - 1)]

// ---- Análisis de una palabra ----

// "car-*rer" → { sillabes: ['car', 'rer'], tonica: 1, paraula: 'carrer' }.
// Entre dos sílabas "l" + "l" es la ela geminada (síl-la-ba → síl·laba).
export function analitzar(entrada) {
  const parts = entrada.split('-')
  let tonica = parts.findIndex((s) => s.startsWith('*'))
  const sillabes = parts.map((s) => s.replace('*', ''))
  const ambAccent = sillabes.findIndex((s) => [...s].some((c) => ACCENTS.includes(c)))
  if (tonica === -1) tonica = ambAccent
  if (tonica === -1 && sillabes.length === 1) tonica = 0
  const paraula = sillabes.reduce((p, s) => (p.endsWith('l') && s.startsWith('l') ? `${p}·${s}` : p + s), '')
  return { entrada, sillabes, tonica, paraula, ambAccent: ambAccent !== -1 }
}

export const POSICIONS = ['aguda', 'plana', 'esdrúixola']
export function posicio({ sillabes, tonica }) {
  return POSICIONS[Math.min(2, sillabes.length - 1 - tonica)]
}

// La u de "gue, gui, que, qui" no suena (no es vocal).
const senseUMuda = (s) => s.replace(/([gq])u(?=[eiéèí])/g, '$1')

// ¿Acaba en vocal, vocal + s, -en o -in? (sin contar la i/u final de un
// diptongo decreciente: avui, remei, dijous no llevan acento).
export function acabaEnTerminacio({ sillabes }) {
  const darrera = senseUMuda(sillabes.at(-1))
  const senseS = darrera.replace(/s$/, '')
  if (/[aeiou][iu]$/.test(senseS)) return false
  const t = treuAccents(darrera)
  return /[aeiou]s?$/.test(t) || /[ei]n$/.test(t)
}

// Si según las normas tiene que llevar acento gráfico (sin los diacríticos).
export function portaAccent(a) {
  if (a.sillabes.length === 1) return false
  const p = posicio(a)
  if (p === 'esdrúixola') return true
  return p === 'aguda' ? acabaEnTerminacio(a) : !acabaEnTerminacio(a)
}

// Diptongos e hiatos, como en el dossier (pág. 12–15). Cada pareja de vocales
// seguidas de la palabra es:
//   - diptongo (las dos en la misma sílaba): decreciente si la segunda es una
//     i/u (ai-re, cui-na, duu); creciente solo en 3 casos: gu/qu + vocal (qua-tre,
//     pin-güí), tres vocales con la i/u en medio (no-ies, mo-uen) y a principio de
//     palabra (io-gurt, ia-ia);
//   - hiato (en sílabas distintas): pa-e-lla, ve-ï-na, Nú-ri-a;
//   - "muda": la u de gue/gui/que/qui no suena (guitarra, quilo).
// La i del dígrafo ix no suena (caixa, això): esa pareja no cuenta.
const FEBLES = 'iu'
export function parellesVocals({ sillabes }) {
  const parelles = []
  sillabes.forEach((s, i) => {
    const anterior = sillabes[i - 1]
    // Entre dos sílabas
    if (anterior && VOCAL.test(anterior.at(-1)) && VOCAL.test(s[0])) {
      const iDeIx = s.startsWith('ix')
      const tresVocals = FEBLES.includes(s[0]) && VOCAL.test(s[1] ?? '')
      if (!iDeIx && !tresVocals) parelles.push({ vocals: anterior.at(-1) + s[0], tipus: 'hiat' })
    }
    // Dentro de la sílaba
    for (let j = 0; j < s.length - 1; j++) {
      const [c1, c2] = [s[j], s[j + 1]]
      if (!VOCAL.test(c1) || !VOCAL.test(c2)) continue
      const vocals = c1 + c2
      const despresGQ = j > 0 && /[gq]/.test(s[j - 1])
      if (c1 === 'u' && despresGQ && /[eiéèí]/.test(c2)) {
        parelles.push({ vocals, tipus: 'muda' })
        continue
      }
      const iDeIx = c2 === 'i' && (s[j + 2] === 'x' || (j + 2 === s.length && sillabes[i + 1]?.startsWith('x')))
      if (iDeIx) continue
      const alPrincipi = j === 0 && (i === 0 || VOCAL.test(anterior.at(-1)))
      let classe = null
      if ('uü'.includes(c1) && despresGQ) classe = 'creixent'
      else if (FEBLES.includes(c1) && alPrincipi) classe = 'creixent'
      else if (FEBLES.includes(c2)) classe = 'decreixent'
      if (classe) parelles.push({ vocals, tipus: 'diftong', classe })
    }
  })
  return parelles
}

export function diftongsIHiats(a) {
  const parelles = parellesVocals(a)
  return {
    diftongs: parelles.filter((p) => p.tipus === 'diftong').map((p) => p.classe),
    hiats: parelles.filter((p) => p.tipus === 'hiat').length,
  }
}

// Vocal que forma el núcleo de una sílaba (donde iría el acento): la primera
// vocal "fuerte" (a, e, o) o, si no hay, la primera i/u; sin contar la u de
// gu/qu ni la ü.
function nucli(s) {
  const posicions = [...s]
    .map((c, i) => (VOCAL.test(c) && !(i > 0 && /[gq]/.test(s[i - 1]) && 'uü'.includes(c)) ? i : -1))
    .filter((i) => i >= 0)
  return posicions.find((i) => !'iuïü'.includes(s[i])) ?? posicions[0] ?? -1
}

// La palabra con el acento puesto en la sílaba "i" (abierto o cerrado).
function ambAccentA(a, i, obert = Math.random() < 0.5) {
  const sillabes = a.sillabes.map((s) => [...s].map((c) => SENSE_ACCENT[c] && ACCENTS.includes(c) ? SENSE_ACCENT[c] : c).join(''))
  const s = sillabes[i]
  const p = nucli(s)
  if (p < 0) return null
  const v = s[p]
  const ambAccent = { a: 'à', i: 'í', u: 'ú', e: obert ? 'è' : 'é', o: obert ? 'ò' : 'ó' }[v]
  if (!ambAccent) return null
  sillabes[i] = s.slice(0, p) + ambAccent + s.slice(p + 1)
  return analitzar(sillabes.join('-')).paraula
}

const ANALISI = PARAULES.map(analitzar)
const POLISSIL_LABES = ANALISI.filter((a) => a.sillabes.length > 1)

// ---- Generadores ----

// "Quina és la síl·laba tònica de «camió»?" → ó
export function generarCatTonica() {
  const candidates = POLISSIL_LABES.filter((a) => new Set(a.sillabes).size === a.sillabes.length)
  const a = triar(candidates)
  return {
    tipo: 'cat-tonica',
    enunciado: `Quina és la síl·laba tònica de «${a.paraula}»?`,
    respuesta: a.sillabes[a.tonica],
    opciones: [...a.sillabes],
    puntos: PUNTS,
  }
}

// "«llàstima» és…" → aguda / plana / esdrúixola
export function generarCatClassifica() {
  const ex = (enunciado, respuesta, opciones) => ({ tipo: 'cat-classifica', enunciado, respuesta, opciones, puntos: PUNTS })
  if (Math.random() < 0.6) {
    const a = triar(POLISSIL_LABES)
    return ex(`«${a.paraula}» és…`, posicio(a), [...POSICIONS])
  }
  // El intruso, como en el dossier (agudes con examen o lògic en medio)
  const p = triar(POSICIONS)
  const bona = triar(POLISSIL_LABES.filter((a) => posicio(a) === p)).paraula
  const altres = mezclar(POLISSIL_LABES.filter((a) => posicio(a) !== p)).slice(0, 2).map((a) => a.paraula)
  return ex(`Quina d'aquestes paraules és ${p}?`, bona, mezclar([bona, ...altres]))
}

// Separaciones mal hechas: el dígrafo que se separa, junto (ca-rre-te-ra);
// el que no se separa, partido (can-ya); o un corte una letra más allá.
const DIGRAFS_SEPARABLES = /^(r|s|l|m|n)$/
function separacionsErronies(a) {
  const s = a.sillabes
  const erronies = new Set()
  for (let i = 1; i < s.length; i++) {
    const [ant, seg] = [s[i - 1], s[i]]
    const ultima = ant.at(-1)
    const proposa = (nouAnt, nouSeg) => {
      if (!nouAnt || !nouSeg || !VOCAL.test(nouAnt) || !VOCAL.test(nouSeg)) return
      // Errores creíbles: ni qu/gu partidos (per-ruq-uer) ni una sílaba que
      // empieza por vocal detrás de una consonante (mú-sic-a)
      if (/[gq]$/.test(nouAnt) && /^[uü]/.test(nouSeg)) return
      if (VOCAL.test(nouSeg[0]) && !VOCAL.test(nouAnt.at(-1))) return
      erronies.add([...s.slice(0, i - 1), nouAnt, nouSeg, ...s.slice(i + 1)].join('-'))
    }
    // rr, ss, l·l, mm, nn, sc, tx, tg, tj, tz, tl, tm, tn: a la castellana, juntos
    if ((ultima === seg[0] && DIGRAFS_SEPARABLES.test(ultima)) || (ultima === 's' && seg[0] === 'c') || (ultima === 't' && /^[xgjzlmn]/.test(seg))) {
      proposa(ant.slice(0, -1), ultima + seg)
    }
    // ny, ll, ix: partidos
    if (/^(ny|ll)/.test(seg)) proposa(ant + seg[0], seg.slice(1))
    // un corte desplazado una letra
    proposa(ant.slice(0, -1), ultima + seg)
    proposa(ant + seg[0], seg.slice(1))
  }
  erronies.delete(s.join('-'))
  return [...erronies]
}

export function generarCatSillabes() {
  for (;;) {
    const a = triar(POLISSIL_LABES)
    const erronies = separacionsErronies(a)
    if (erronies.length < 2) continue
    // La "a la castellana" (si la hay) siempre entre las opciones: es el error típico
    const [primera, ...resta] = erronies
    const correcta = a.sillabes.join('-')
    return {
      tipo: 'cat-sillabes',
      enunciado: `Com se separa en síl·labes «${a.paraula}»?`,
      respuesta: correcta,
      opciones: mezclar([correcta, primera, triar(resta)]),
      puntos: PUNTS,
    }
  }
}

// ---- Dígrafs: els que es separen sempre i els que no es separen mai ----
export const DIGRAFS_ES_SEPAREN = ['rr', 'ss', 'sc', 'l·l', 'tj', 'tg', 'tx', 'tl', 'tll', 'tm', 'tn', 'tz', 'mm', 'nn']
export const DIGRAFS_NO_ES_SEPAREN = ['ny', 'll', 'gu', 'qu', 'ig']
const DAVANT_E_I = /^[eiéèí]/

// Los dígrafos de una palabra, cada uno con la separación buena y la mala
// (la que solo cambia ese dígrafo): cot-xe / co-txe · ca-nya / can-ya.
export function digrafsDe({ sillabes }) {
  const trobats = []
  for (let i = 1; i < sillabes.length; i++) {
    const [ant, seg] = [sillabes[i - 1], sillabes[i]]
    const amb = (nouAnt, nouSeg) => [...sillabes.slice(0, i - 1), nouAnt, nouSeg, ...sillabes.slice(i + 1)].join('-')
    const correcta = sillabes.join('-')
    const ultima = ant.at(-1)
    let digraf = null
    if (ultima === seg[0] && 'rsmn'.includes(ultima)) digraf = ultima + ultima
    else if (ultima === 'l' && seg[0] === 'l') digraf = 'l·l'
    else if (ultima === 's' && seg[0] === 'c' && DAVANT_E_I.test(seg.slice(1))) digraf = 'sc'
    else if (ultima === 't' && seg.startsWith('ll')) digraf = 'tll'
    else if (ultima === 't' && /^[jgxlmnz]/.test(seg)) digraf = `t${seg[0]}`
    if (digraf) {
      // A la castellana: el dígraf, junt a la síl·laba següent (co-txe, co-l·le-gi)
      const nouSeg = digraf === 'l·l' ? `l·${seg}` : ultima + seg
      if (VOCAL.test(ant.slice(0, -1))) trobats.push({ digraf, separa: true, correcta, erronia: amb(ant.slice(0, -1), nouSeg) })
      continue
    }
    // Els que no es separen, partits: can-ya, gal-li-na, aq-uell
    const junt = /^(ny|ll)/.test(seg) ? seg.slice(0, 2) : /^[gq]u/.test(seg) && DAVANT_E_I.test(seg.slice(2)) ? seg.slice(0, 2) : null
    if (junt && VOCAL.test(ant.at(-1)) && VOCAL.test(seg.slice(1))) {
      trobats.push({ digraf: junt, separa: false, correcta, erronia: amb(ant + seg[0], seg.slice(1)) })
    }
  }
  return trobats
}

const AMB_DIGRAFS = ANALISI.map((a) => ({ a, digrafs: digrafsDe(a) })).filter((x) => x.digrafs.length)

// Tres variantes: la regla ("El dígraf tx… es separa"), la palabra (solo
// cambia el dígrafo: cot-xe / co-txe) y el intruso ("Quin d'aquests es separa?").
export function generarCatDigrafs() {
  const ex = (enunciado, respuesta, opciones) => ({ tipo: 'cat-digrafs', enunciado, respuesta, opciones, puntos: PUNTS })
  const variant = randomInt(0, 2)
  if (variant === 0) {
    const separa = Math.random() < 0.5
    const d = triar(separa ? DIGRAFS_ES_SEPAREN : DIGRAFS_NO_ES_SEPAREN)
    return ex(`El dígraf «${d}»…`, separa ? 'es separa' : 'no es separa', ['es separa', 'no es separa'])
  }
  if (variant === 1) {
    const { a, digrafs } = triar(AMB_DIGRAFS)
    const d = triar(digrafs)
    return ex(`Com se separa «${a.paraula}»? Fixa't en el dígraf «${d.digraf}».`, d.correcta, mezclar([d.correcta, d.erronia]))
  }
  const separa = Math.random() < 0.5
  const [un, dos] = separa ? [DIGRAFS_ES_SEPAREN, DIGRAFS_NO_ES_SEPAREN] : [DIGRAFS_NO_ES_SEPAREN, DIGRAFS_ES_SEPAREN]
  const intrus = triar(un)
  const altres = mezclar(dos).slice(0, 2)
  return ex(`Quin d'aquests dígrafs ${separa ? 'es separa' : 'no es separa'}?`, intrus, mezclar([intrus, ...altres]))
}

// ---- Diftongs i hiats ----
// Cuatro variantes, centradas en las reglas y las excepciones del dossier:
// las vocales señaladas, separar fijándose solo en ellas, la regla y el intruso.
export const QUE_FORMEN = { diftong: 'un diftong', hiat: 'un hiat', muda: 'res: la u no sona' }
export const REGLES_DIFTONGS = [
  ['Dues vocals fortes (a, e, o) juntes formen…', 'un hiat', ['un diftong', 'un hiat']],
  ['En un diftong, les dues vocals van…', 'a la mateixa síl·laba', ['a la mateixa síl·laba', 'en síl·labes diferents']],
  ['En un hiat, les dues vocals van…', 'en síl·labes diferents', ['a la mateixa síl·laba', 'en síl·labes diferents']],
  ['La ï amb dièresi (veïna, raïm) indica que hi ha…', 'un hiat', ['un diftong', 'un hiat']],
  ['En un diftong decreixent (ai-re, tau-la), al davant hi va…', 'la vocal forta', ['la vocal forta', 'la vocal feble']],
  ['En «guitarra» i «quilo», la u…', 'no sona', ['no sona', 'forma diftong amb la i']],
  [
    'Els diftongs creixents només es formen…',
    'amb gu/qu, amb tres vocals o a principi de paraula',
    ['amb gu/qu, amb tres vocals o a principi de paraula', 'sempre que hi ha una i o una u', 'només amb la i'],
  ],
]

const AMB_PARELLES = ANALISI.map((a) => ({ a, parelles: parellesVocals(a) })).filter((x) => x.parelles.length)
// Palabras con un solo tipo de pareja (para "quina té hiat?")
const NOMES = (tipus) => AMB_PARELLES.filter(({ parelles }) => parelles.every((p) => p.tipus === tipus)).map(({ a }) => a)

// "Com se separa «poeta»? Fixa't en «oe»." → po-e-ta / poe-ta · cui-na / cu-i-na
function separacioVocals(a, parella) {
  const correcta = a.sillabes.join('-')
  const s = a.sillabes
  if (parella.tipus === 'hiat') {
    // Juntas (mal): las dos sílabas del hiato en una
    for (let i = 1; i < s.length; i++) {
      if (s[i - 1].at(-1) + s[i][0] === parella.vocals) return { correcta, erronia: [...s.slice(0, i - 1), s[i - 1] + s[i], ...s.slice(i + 1)].join('-') }
    }
  } else if (parella.tipus === 'diftong') {
    // Separadas (mal): el diptongo partido
    for (let i = 0; i < s.length; i++) {
      const j = s[i].indexOf(parella.vocals)
      if (j >= 0) return { correcta, erronia: [...s.slice(0, i), s[i].slice(0, j + 1), s[i].slice(j + 1), ...s.slice(i + 1)].join('-') }
    }
  }
  return null
}

export function generarCatDiftongHiat() {
  const ex = (enunciado, respuesta, opciones) => ({ tipo: 'cat-diftong-hiat', enunciado, respuesta, opciones, puntos: PUNTS })
  const variant = randomInt(0, 3)
  if (variant === 0) {
    // Primero el tipo de respuesta (así las tres salen igual), luego la palabra
    const tipus = triar(Object.keys(QUE_FORMEN))
    const { a, parelles } = triar(AMB_PARELLES.filter((x) => x.parelles.some((p) => p.tipus === tipus)))
    const p = triar(parelles.filter((x) => x.tipus === tipus))
    return ex(`A «${a.paraula}», les vocals «${p.vocals}» formen…`, QUE_FORMEN[tipus], Object.values(QUE_FORMEN))
  }
  if (variant === 1) {
    const { a, parelles } = triar(AMB_PARELLES.filter((x) => x.parelles.some((p) => p.tipus !== 'muda')))
    const p = triar(parelles.filter((x) => x.tipus !== 'muda'))
    const { correcta, erronia } = separacioVocals(a, p)
    return ex(`Com se separa «${a.paraula}»? Fixa't en les vocals «${p.vocals}».`, correcta, mezclar([correcta, erronia]))
  }
  if (variant === 2) {
    const [enunciado, respuesta, opciones] = triar(REGLES_DIFTONGS)
    return ex(enunciado, respuesta, [...opciones])
  }
  const hiat = Math.random() < 0.5
  const [un, dos] = hiat ? [NOMES('hiat'), NOMES('diftong')] : [NOMES('diftong'), NOMES('hiat')]
  const intrus = triar(un).paraula
  const altres = mezclar(dos).slice(0, 2).map((a) => a.paraula)
  return ex(`Quina d'aquestes paraules té ${hiat ? 'un hiat' : 'un diftong'}?`, intrus, mezclar([intrus, ...altres]))
}

// "El diftong «io» de «iogurt» és…" → creixent / decreixent (los tres casos de
// creciente: gu/qu, tres vocales y principio de palabra)
export function generarCatDiftongTipus() {
  const classe = Math.random() < 0.5 ? 'creixent' : 'decreixent'
  const { a, parelles } = triar(AMB_PARELLES.filter((x) => x.parelles.some((p) => p.classe === classe)))
  const p = triar(parelles.filter((x) => x.classe === classe))
  return {
    tipo: 'cat-diftong-tipus',
    enunciado: `El diftong «${p.vocals}» de «${a.paraula}» és…`,
    respuesta: classe,
    opciones: ['creixent', 'decreixent'],
    puntos: PUNTS,
  }
}

// "Quina paraula està ben escrita?" camió / camio / càmio
export function generarCatEscriptura() {
  for (;;) {
    const a = triar(POLISSIL_LABES)
    const correcta = a.paraula
    const erronies = new Set()
    if (a.ambAccent) {
      erronies.add(analitzar(treuAccents(a.entrada)).paraula) // sense accent
      const v = [...correcta].find((c) => 'èéòó'.includes(c))
      if (v) erronies.add(correcta.replace(v, { è: 'é', é: 'è', ò: 'ó', ó: 'ò' }[v])) // obert ↔ tancat
    } else {
      erronies.add(ambAccentA(a, a.tonica)) // accent on no toca
    }
    for (let i = 0; i < a.sillabes.length; i++) if (i !== a.tonica) erronies.add(ambAccentA(a, i)) // a una altra síl·laba
    erronies.delete(null)
    erronies.delete(correcta)
    if (erronies.size < 2) continue
    const [primera, ...resta] = [...erronies]
    return {
      tipo: 'cat-escriptura',
      enunciado: 'Quina paraula està ben escrita?',
      respuesta: correcta,
      opciones: mezclar([correcta, primera, triar(resta)]),
      puntos: PUNTS,
    }
  }
}

// "Quin accent porta? caf_" → è / é (paraules amb e o o accentuades)
export const VOCALS_TONIQUES = { a: ['à', 'a'], e: ['è', 'é', 'e'], i: ['í', 'i'], o: ['ò', 'ó', 'o'], u: ['ú', 'u'] }

// La palabra con la vocal tónica cambiada por "_" (m_gic, c_sa) y esa vocal.
export function ambBuitTonic(a) {
  const s = a.sillabes[a.tonica]
  const p = nucli(s)
  const vocal = s[p]
  const base = SENSE_ACCENT[vocal] && ACCENTS.includes(vocal) ? SENSE_ACCENT[vocal] : vocal
  if (!VOCALS_TONIQUES[base]) return null
  const sillabes = [...a.sillabes]
  sillabes[a.tonica] = s.slice(0, p) + '_' + s.slice(p + 1)
  return { text: analitzar(sillabes.join('-')).paraula, vocal, base }
}

// Dos variantes: "Quin accent porta? caf_" (è / é, solo e/o) y, como en el
// dossier, "Completa amb la vocal tònica: m_gic" (cualquier vocal, también
// sin acento: c_sa → e).
export function generarCatObertTancat() {
  if (Math.random() < 0.4) {
    const a = triar(ANALISI.filter((x) => /[èéòó]/.test(x.paraula)))
    const v = a.paraula.match(/[èéòó]/)[0]
    const opcions = 'èé'.includes(v) ? ['è', 'é'] : ['ò', 'ó']
    return { tipo: 'cat-obert-tancat', enunciado: `Quin accent porta? ${a.paraula.replace(v, '_')}`, respuesta: v, opciones: opcions, puntos: PUNTS }
  }
  for (;;) {
    const buit = ambBuitTonic(triar(POLISSIL_LABES))
    if (!buit) continue
    return {
      tipo: 'cat-obert-tancat',
      enunciado: `Completa amb la vocal tònica: ${buit.text}`,
      respuesta: buit.vocal,
      opciones: [...VOCALS_TONIQUES[buit.base]],
      puntos: PUNTS,
    }
  }
}

// "Per què porta accent «cançó»?" / "Per què no porta accent «examen»?"
export const RAONS = {
  agudaAmb: 'És aguda i acaba en vocal, vocal + s, -en o -in',
  planaAmb: 'És plana i no acaba en vocal, vocal + s, -en ni -in',
  esdruixola: 'És esdrúixola, i les esdrúixoles sempre porten accent',
  agudaSense: 'És aguda i no acaba en vocal, vocal + s, -en ni -in',
  planaSense: 'És plana i acaba en vocal, vocal + s, -en o -in',
  maiPlanes: 'Les paraules planes mai no porten accent',
}

export function generarCatPerQue() {
  // Sin las agudas acabadas en diptongo decreciente (avui): su razón es otra
  const a = triar(POLISSIL_LABES.filter((x) => x.ambAccent || !(posicio(x) === 'aguda' && /[aeiou][iu]s?$/.test(senseUMuda(x.sillabes.at(-1))))))
  const p = posicio(a)
  if (a.ambAccent) {
    return {
      tipo: 'cat-per-que',
      enunciado: `Per què porta accent «${a.paraula}»?`,
      respuesta: { aguda: RAONS.agudaAmb, plana: RAONS.planaAmb, esdrúixola: RAONS.esdruixola }[p],
      opciones: [RAONS.agudaAmb, RAONS.planaAmb, RAONS.esdruixola],
      puntos: PUNTS,
    }
  }
  return {
    tipo: 'cat-per-que',
    enunciado: `Per què no porta accent «${a.paraula}»?`,
    respuesta: p === 'aguda' ? RAONS.agudaSense : RAONS.planaSense,
    opciones: [RAONS.agudaSense, RAONS.planaSense, RAONS.maiPlanes],
    puntos: PUNTS,
  }
}

// ---- Porta accent? (agudes, planes, esdrúixoles: la regla y sus trampas) ----
// La palabra sin acento gráfico (la dièresi se queda: es otra cosa).
export const senseAccentGrafic = (t) => t.replace(/[àèéíòóú]/g, (c) => SENSE_ACCENT[c])

// Las trampas del dossier: agudas en -an, -ns o diptongo (vindran, camins,
// avui), planas en -en, -es… (examen, origen, pomes) o con acento acabadas en
// -n que no es -en (telèfon), y esdrúixoles con i/u + vocal al final (història).
export function esTrampa(a) {
  const p = posicio(a)
  const t = treuAccents(a.paraula)
  if (p === 'aguda') return !a.ambAccent && (/(an|ns)$/.test(t) || /[aeiou][iu]s?$/.test(senseUMuda(a.sillabes.at(-1))))
  if (p === 'plana') return a.ambAccent ? /[aou]n$/.test(t) : /(en|in|[aeiou]s)$/.test(t)
  return /[iu]$/.test(a.sillabes.at(-2)) && VOCAL.test(a.sillabes.at(-1)[0])
}

export const REGLES_ACCENT = [
  ['Les paraules agudes porten accent si acaben en…', 'vocal, vocal + s, -en o -in', ['vocal, vocal + s, -en o -in', 'consonant', 'qualsevol lletra']],
  ['Les paraules planes porten accent si…', 'no acaben en vocal, vocal + s, -en ni -in', ['acaben en vocal, vocal + s, -en o -in', 'no acaben en vocal, vocal + s, -en ni -in', 'mai no en porten']],
  ['Les paraules esdrúixoles porten accent…', 'sempre', ['sempre', 'mai', 'només si acaben en vocal']],
  ['La a, quan porta accent, és…', 'sempre oberta (à)', ['sempre oberta (à)', 'sempre tancada', 'depèn de com sona']],
  ['La i i la u, quan porten accent, són…', 'sempre tancades (í, ú)', ['sempre obertes', 'sempre tancades (í, ú)', 'depèn de com sonen']],
  ['La e i la o, quan porten accent, són…', 'obertes o tancades, segons com sonen', ['sempre obertes', 'sempre tancades', 'obertes o tancades, segons com sonen']],
  ['«vindran» és aguda però no porta accent perquè…', 'acaba en -an, que no és de la llista', ['acaba en -an, que no és de la llista', 'és plana', 'les agudes no porten mai accent']],
  ['«examen» és plana i no porta accent perquè…', 'acaba en -en', ['acaba en -en', 'és aguda', 'les planes no porten mai accent']],
  ['«història» porta accent perquè…', 'és esdrúixola: his-tò-ri-a', ['és esdrúixola: his-tò-ri-a', 'és plana i acaba en vocal', 'és aguda']],
  ['Els monosíl·labs (pa, sol, mar)…', 'no porten accent (només els diacrítics)', ['no porten accent (només els diacrítics)', 'sempre porten accent', 'porten accent si acaben en vocal']],
]

const TRAMPES = POLISSIL_LABES.filter(esTrampa)

// Tres variantes: la palabra sin acento y su clase ("«vindran» és aguda.
// Porta accent?"; la mitad, trampas), la regla y el intruso.
export function generarCatPortaAccent() {
  const ex = (enunciado, respuesta, opciones) => ({ tipo: 'cat-porta-accent', enunciado, respuesta, opciones, puntos: PUNTS })
  const variant = triar([0, 0, 1, 2])
  if (variant === 0) {
    const a = triar(Math.random() < 0.5 ? TRAMPES : POLISSIL_LABES)
    return ex(`«${senseAccentGrafic(a.paraula)}» és ${posicio(a)}. Porta accent?`, a.ambAccent ? 'Sí' : 'No', ['Sí', 'No'])
  }
  if (variant === 1) {
    const [enunciado, respuesta, opciones] = triar(REGLES_ACCENT)
    return ex(enunciado, respuesta, [...opciones])
  }
  // "Quina d'aquestes agudes porta accent?" (sin acento escrito, como en el dossier)
  const p = triar(['agudes', 'planes'])
  const deLaClasse = POLISSIL_LABES.filter((a) => posicio(a) === p.replace(/es$/, 'a'))
  const porta = Math.random() < 0.5
  const [un, dos] = [deLaClasse.filter((a) => a.ambAccent === porta), deLaClasse.filter((a) => a.ambAccent !== porta)]
  for (;;) {
    const intrus = senseAccentGrafic(triar(un).paraula)
    const altres = mezclar(dos).slice(0, 2).map((a) => senseAccentGrafic(a.paraula))
    if (new Set([intrus, ...altres]).size < 3) continue
    return ex(`Quina d'aquestes paraules ${p} ${porta ? 'porta' : 'no porta'} accent?`, intrus, mezclar([intrus, ...altres]))
  }
}

// "Quina paraula està ben escrita?" veïna / veina · agrair / agraïr
export function generarCatDieresi() {
  const [correcta, errònia] = triar(DIERESI)
  return {
    tipo: 'cat-dieresi',
    enunciado: 'Quina paraula està ben escrita?',
    respuesta: correcta,
    opciones: mezclar([correcta, errònia]),
    puntos: PUNTS,
  }
}
