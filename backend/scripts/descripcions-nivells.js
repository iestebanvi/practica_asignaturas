// Carga única de las descripciones de los niveles de los modos de 6è
// (docs/planes/plan-descripcions-nivells.md). Sin argumentos solo enseña lo
// que cambiaría; con "--aplica" lo guarda con actualizarModo (la misma
// validación que la consola). Solo toca las descripciones: los tipos, la
// dificultad y si cada nivel está abierto se quedan como estén en la BD. Si un
// modo no tiene los niveles esperados, no se toca.
//   node scripts/descripcions-nivells.js [--aplica]
import 'dotenv/config'
import { pool, ESQUEMA } from '../src/db/cliente.js'
import { actualizarModo } from '../src/db/modos.js'

const CURS = '6-primaria'

// asignatura/modo -> [nivel 1, nivel 2, nivel 3?]
const DESCRIPCIONS = {
  'matematiques/aritmetica': [
    'Sumes i restes fins a 9.999, multiplicacions per 1 xifra i divisions entre 1 xifra.',
    'Nombres més grans: sumes i restes fins a 99.999, multiplicacions per 2 xifres i divisions entre 2 xifres.',
    'Sumes i restes fins a 999.999, multiplicacions de 3 per 3 xifres i divisions amb quocient de 3 xifres.',
  ],
  'matematiques/sumes-restes': ['Nombres fins a 9.999.', 'Nombres fins a 99.999.', 'Nombres fins a 999.999.'],
  'matematiques/multiplicacions-divisions': [
    'Multiplicacions de 2 xifres per 1 i divisions entre 1 xifra.',
    'Multiplicacions de 3 xifres per 2 i divisions entre 2 xifres.',
    'Multiplicacions de 3 xifres per 3 i divisions entre 2 xifres amb quocient de 3 xifres.',
  ],
  'matematiques/successions': [
    'Salts petits (de 2 a 10), començant per nombres fins a 100.',
    'Salts de 5 a 50, començant fins a 200.',
    'Salts grans (de 25 a 250), començant fins a 2.000.',
  ],
  'matematiques/estimacions': [
    'Arrodonir nombres de 2 xifres a les desenes.',
    'Nombres de 3 xifres, a les centenes.',
    'Nombres de 4 xifres, als milers.',
  ],
  'matematiques/perimetres-arees': [
    "Calcular el perímetre o l'àrea d'una figura.",
    "A més: triar si et demanen perímetre o àrea, i trobar el costat d'un quadrat.",
  ],
  'matematiques/potencies': [
    'Calcular potències, escriure-les, potències de 10 i llegir-les en un dibuix.',
    'A més: operacions combinades, comparar, sèries, consecutives i descomposició amb potències de 10.',
  ],
  'matematiques/arrels-quadrades': [
    "Arrels exactes, relació amb les potències, quadrats perfectes i el costat d'una quadrícula.",
    "A més: entre quins dos nombres està una arrel i el costat d'un quadrat a partir de l'àrea.",
  ],
  'matematiques/decimals': [
    'Fins a les centèsimes amb 1 xifra entera: valor de cada xifra, comparar, ordenar, arrodonir, sumes i restes.',
    'Fins a les mil·lèsimes i 2 xifres enteres. A més: × i ÷ per 10, 100, 1.000 i decimal × natural.',
    'Com el 2, amb nombres de fins a 3 xifres enteres.',
  ],
  'matematiques/fraccions': [
    "Denominadors fins a 8: llegir un dibuix, equivalents, comparar i fracció d'una quantitat.",
    'Denominadors fins a 12. A més: simplificar, sumes, restes i passar a decimal.',
    'Com el 2, amb denominadors fins a 20.',
  ],
  'matematiques/combinades': [
    'Dues operacions, sense parèntesis.',
    'A més: operacions amb parèntesis.',
    'Tres operacions, amb i sense parèntesis, i nombres fins a 50.',
  ],
  'matematiques/percentatges': [
    "El 10 %, el 25 % i el 50 % d'una quantitat, fracció–decimal–%, taules de proporcionalitat i reducció a la unitat.",
    'A més: quin percentatge és i descomptes, amb més percentatges.',
    'Percentatges variats (del 5 % al 80 %) i quantitats fins a 500.',
  ],
  'matematiques/divisibilitat': [
    'Nombres fins a 50: múltiples, divisors i criteris del 2, 3, 5, 9 i 10.',
    'A més: nombres primers.',
    'Com el 2, amb nombres fins a 200.',
  ],
  'matematiques/mesura': [
    'Longitud, massa i capacitat, amb nombres enters.',
    'A més: superfície, temps i comparar mesures, amb decimals.',
    "A més: volum i escales de mapes i plànols; salts d'unitat més grans.",
  ],
  'angles/directions': [
    'Vocabulari i on és cada lloc del mapa (next to, opposite, between…).',
    'A més: seguir una ruta, triar-la, completar-la i construir-la o ordenar-la amb botons.',
    'A més: completar les rutes escrivint la paraula.',
  ],
  'catala/accents': [
    'Síl·laba tònica, agudes/planes/esdrúixoles, separar en síl·labes i dígrafs.',
    "A més: com s'escriu, vocal oberta o tancada, diftongs i hiats, si porta accent i per què.",
    'A més: la dièresi.',
  ],
  'catala/diacritics': [
    'Completar una frase amb la paraula correcta i saber què vol dir.',
    'A més: dos forats de la mateixa parella, trobar la paraula que porta accent i les regles.',
  ],
  'castella/nom-adjectiu': [
    'Nombre, verbo o adjetivo; clases de nombres; sustantivos y adjetivos en una frase.',
    'Además: femenino y plural, grados del adjetivo, formar adjetivos y prefijos y sufijos intensivos.',
    'Además: formar adjetivos y superlativos escribiendo.',
  ],
  'castella/determinants': [
    'Tipo de determinante y qué indica.',
    'Además: completar con un determinante, tablas de demostrativos y posesivos y el intruso.',
    'Además: completar las tablas escribiendo.',
  ],
  'castella/sintagma-nominal': [
    'El núcleo (y si es nombre común, propio o pronombre) y los complementos del nombre.',
    'Además: partes del sintagma, a qué nombre se refiere el complemento y cambiarlo por un adjetivo.',
    'Además: cambiar el complemento escribiendo.',
  ],
}

const aplica = process.argv.includes('--aplica')
let canviats = 0
let saltats = 0
try {
  for (const [clau, textos] of Object.entries(DESCRIPCIONS)) {
    const [asig, modo] = clau.split('/')
    const { rows } = await pool.query(
      `SELECT m.id::int, m.descripcio, m.nivells
         FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
        WHERE c.slug = $1 AND a.slug = $2 AND m.slug = $3`,
      [CURS, asig, modo],
    )
    if (!rows.length) {
      console.log(`✗ ${clau}: no existe, no se toca`)
      saltats++
      continue
    }
    const { id, descripcio, nivells } = rows[0]
    if (nivells.length !== textos.length - 1) {
      console.log(`✗ ${clau}: tiene ${nivells.length + 1} niveles y se esperaban ${textos.length}, no se toca`)
      saltats++
      continue
    }
    const [primer, ...resta] = textos
    const nous = nivells.map((n, i) => ({ ...n, descripcio: resta[i] }))
    const igual = descripcio === primer && nivells.every((n, i) => n.descripcio === resta[i])
    if (igual) {
      console.log(`= ${clau}: ya estaba`)
      continue
    }
    console.log(`${aplica ? '✓' : '→'} ${clau}`)
    textos.forEach((t, i) => console.log(`    Nivell ${i + 1}: ${t}`))
    if (aplica) {
      const r = await actualizarModo(id, { descripcio: primer, nivells: nous })
      if (!r?.fila) throw new Error(`${clau}: ${JSON.stringify(r?.errores)}`)
    }
    canviats++
  }
  console.log(
    `\nEsquema "${ESQUEMA}". ${aplica ? 'Guardados' : 'Cambiarían (prueba sin --aplica)'}: ${canviats} modos; no tocados: ${saltats}.`,
  )
} finally {
  await pool.end()
}
