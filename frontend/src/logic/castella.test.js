import { describe, it, expect } from 'vitest'
import * as Nom from './castellaNom.js'
import * as Det from './castellaDeterminants.js'
import * as Sn from './castellaSintagma.js'
import { comprobarRespuesta } from './ejercicios.js'

// tipo → generador ("cas-sn-canvia-escrit" → generarCasSnCanviaEscrit)
const nomGenerador = (tipo) => 'generar' + tipo.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('')
const GENERADORES = new Proxy({}, { get: (_, tipo) => Nom[nomGenerador(tipo)] ?? Det[nomGenerador(tipo)] ?? Sn[nomGenerador(tipo)] })

const VECES = 400
const repetir = (fn) => Array.from({ length: VECES }, fn)

// Opciones sin repetir, con la respuesta dentro
function opcionsBones(ej) {
  expect(ej.opciones, ej.enunciado).toContain(ej.respuesta)
  expect(new Set(ej.opciones).size, `${ej.enunciado} → ${ej.opciones.join(' | ')}`).toBe(ej.opciones.length)
  expect(ej.opciones.length).toBeGreaterThanOrEqual(2)
}

describe('El nombre y el adjetivo: listas', () => {
  it('familias de 3 palabras sin repetir', () => {
    const totes = Nom.FAMILIES.flat()
    expect(new Set(totes).size).toBe(totes.length)
    for (const f of Nom.FAMILIES) {
      expect(f).toHaveLength(3)
      expect(f[1], f.join()).toMatch(/(ar|er|ir)$/) // el verbo, en infinitivo
    }
  })

  it('clases de nombres: cada palabra en un solo grupo', () => {
    const grups = [Nom.PROPIS, Nom.COLECTIUS, Nom.INDIVIDUALS, Nom.ABSTRACTES]
    const totes = grups.flat()
    expect(new Set(totes).size).toBe(totes.length)
    for (const p of Nom.PROPIS) expect(p[0], p).toBe(p[0].toUpperCase())
    for (const p of [...Nom.COLECTIUS, ...Nom.INDIVIDUALS, ...Nom.ABSTRACTES]) expect(p[0], p).toBe(p[0].toLowerCase())
  })

  it('femenino y plural: cada palabra con una sola forma', () => {
    const masc = Object.values(Nom.FORMES_FEMENI).flat().map(([m]) => m)
    expect(new Set(masc).size).toBe(masc.length)
    for (const [m, f] of Nom.FORMES_FEMENI['cambia -o por -a']) expect(f).toBe(m.replace(/o$/, 'a'))
    for (const [m, f] of Nom.FORMES_FEMENI['añade -a']) expect(f.normalize('NFD').replace(/[̀-ͯ]/g, '')).toBe(`${m.normalize('NFD').replace(/[̀-ͯ]/g, '')}a`)
    for (const [m, f] of Nom.FORMES_FEMENI['cambia el artículo (el / la)']) expect(f).toBe(m)
    const plurals = Object.values(Nom.FORMES_PLURAL).flat()
    expect(new Set(plurals).size).toBe(plurals.length)
    for (const p of Nom.FORMES_PLURAL['no cambia (invariable)']) expect(p).toMatch(/s$/)
  })

  it('formar adjetivos: las formas malas no son la buena ni se repiten', () => {
    for (const [sufix, llista] of Object.entries(Nom.ADJECTIUS_FORMATS)) {
      for (const [base, adj, dolents] of llista) {
        expect(dolents, base).toHaveLength(2)
        expect(new Set([adj, ...dolents]).size, base).toBe(3)
        if (sufix !== 'gentilicio') expect(adj, base).toMatch(sufix === '-ble' ? /ble$/ : sufix === '-oso' ? /oso$/ : sufix === '-al' ? /al$/ : /ivo$/)
      }
    }
  })

  it('intensivos', () => {
    for (const [p, prefix] of Nom.AMB_PREFIX) expect(p.startsWith(prefix.slice(0, -1)), p).toBe(true)
    for (const [, sup, dolents] of Nom.SUPERLATIUS_DIFICILS) {
      expect(sup).toMatch(/(ísimo|érrimo)$/)
      expect(dolents).not.toContain(sup)
    }
  })

  it('frases: cada una con sustantivos, un verbo y algún adjetivo', () => {
    for (const f of Nom.FRASES_SUBRAYA) {
      const { text, paraules } = Nom.llegirFraseSubraya(f)
      expect(text, f).not.toMatch(/[[\]|]/)
      for (const c of ['N', 'A', 'V']) expect(paraules.some((x) => x.cat === c), `${f} ${c}`).toBe(true)
    }
  })
})

describe('Los determinantes: tabla', () => {
  it('formas sin repetir y con tipo', () => {
    const formes = Det.DETERMINANTS.map((d) => d.forma)
    expect(new Set(formes).size).toBe(formes.length)
    for (const d of Det.DETERMINANTS) expect(Det.TIPUS).toContain(d.tipus)
    // "un/una" son artículos, como en el dossier
    expect(Det.PER_FORMA.get('un').tipus).toBe('artículo')
    expect(Det.PER_FORMA.get('ningún').tipus).toBe('indefinido')
    expect(Det.PER_FORMA.get('muchas').tipus).toBe('indefinido')
  })

  it('las frases solo marcan determinantes de la tabla', () => {
    for (const f of Det.FRASES_DET) {
      const { dets } = Det.llegirFraseDet(f)
      expect(dets.length, f).toBeGreaterThan(0)
      for (const d of dets) expect(Det.PER_FORMA.has(d.toLowerCase()), `${d} (${f})`).toBe(true)
    }
  })
})

describe('El sintagma nominal: sintagmas', () => {
  it('un solo núcleo, determinantes de la tabla, complementos con preposición y frases con "que"', () => {
    const PREPOSICIONS = /^(de|del|con|sin|en|para|a|al|por|sobre)\b/
    for (const s of Sn.SINTAGMES) {
      const parts = Sn.llegirSintagma(s)
      expect(parts.filter((x) => Sn.NUCLIS.has(x.et)), s.join(' ')).toHaveLength(1)
      for (const x of parts) {
        expect(Object.keys(Sn.NOM_PART), s.join(' ')).toContain(x.et)
        if (x.et === 'D') expect(Det.PER_FORMA.has(x.t), `${x.t} (${s.join(' ')})`).toBe(true)
        if (x.et === 'C') expect(x.t, s.join(' ')).toMatch(PREPOSICIONS)
        if (x.et === 'F') expect(x.t, s.join(' ')).toMatch(/^que /)
        if (x.et === 'A') expect(x.t, s.join(' ')).not.toMatch(/^(de|que) /)
      }
      // Los determinantes van delante del núcleo
      const nucli = parts.findIndex((x) => Sn.NUCLIS.has(x.et))
      parts.forEach((x, i) => x.et === 'D' && expect(i, s.join(' ')).toBeLessThan(nucli))
    }
  })

  it('a qué nombre se refiere: el nombre y los otros están en la frase', () => {
    for (const [frase, compl, nom, altres] of Sn.REFERENCIES) {
      expect(frase).toContain(compl)
      for (const n of [nom, ...altres]) expect(frase, n).toMatch(new RegExp(`\\b${n}\\b`, 'u'))
      expect(altres).not.toContain(nom)
    }
  })

  it('cambiar por un adjetivo: opciones distintas', () => {
    for (const [, , adj, dolents] of Sn.CANVIS) expect(new Set([adj, ...dolents]).size).toBe(3)
  })
})

describe('generadores', () => {
  const MC = [
    'cas-categoria', 'cas-nombre-clase', 'cas-genero-numero', 'cas-grado', 'cas-forma-adjetivo', 'cas-intensivo', 'cas-subraya',
    'cas-det-tipo', 'cas-det-significat', 'cas-det-completa', 'cas-det-tabla', 'cas-det-intrus',
    'cas-sn-nucleo', 'cas-sn-part', 'cas-sn-complement', 'cas-sn-nucli-tipus', 'cas-sn-refereix', 'cas-sn-canvia',
  ]
  const ESCRITS = ['cas-forma-adjetivo-escrit', 'cas-intensivo-escrit', 'cas-det-tabla-escrit', 'cas-sn-canvia-escrit']

  it.each(MC)('%s: opciones bien y la respuesta se acepta', (tipo) => {
    for (const ej of repetir(GENERADORES[tipo])) {
      expect(ej.tipo).toBe(tipo)
      opcionsBones(ej)
      expect(comprobarRespuesta(ej, ej.respuesta)).toBe(true)
      for (const o of ej.opciones) if (o !== ej.respuesta) expect(comprobarRespuesta(ej, o), o).toBe(false)
    }
  })

  it.each(ESCRITS)('%s: se acepta la respuesta, también sin acentos', (tipo) => {
    for (const ej of repetir(GENERADORES[tipo])) {
      expect(ej.tipo).toBe(tipo)
      expect(ej.instruccion).toBeTruthy()
      expect(comprobarRespuesta(ej, ej.respuesta)).toBe(true)
      expect(comprobarRespuesta(ej, ej.respuesta.normalize('NFD').replace(/[̀-ͯ]/g, ''))).toBe(true)
      expect(comprobarRespuesta(ej, `${ej.respuesta}x`)).toBe(false)
    }
  })

  it('tipo de determinante: la respuesta es el tipo de la tabla', () => {
    for (const ej of repetir(Det.generarCasDetTipo)) {
      const forma = ej.enunciado.match(/¿[Qq]ué tipo de determinante es «(.+)»\?$/)[1]
      expect(ej.respuesta).toBe(Det.PER_FORMA.get(forma.toLowerCase()).tipus)
    }
  })

  it('completa: la buena es del tipo pedido y las otras no', () => {
    for (const ej of repetir(Det.generarCasDetCompleta)) {
      const tipus = ej.enunciado.match(/\((.+)\)$/)[1]
      for (const o of ej.opciones) expect(Det.PER_FORMA.get(o.toLowerCase()).tipus === tipus, `${ej.enunciado}: ${o}`).toBe(o === ej.respuesta)
    }
  })

  it('intruso: solo la respuesta es de otro tipo', () => {
    for (const ej of repetir(Det.generarCasDetIntrus)) {
      const tipus = ej.enunciado.includes('artículo') ? 'artículo' : ej.enunciado.match(/determinante (\S+)\?$/)[1]
      for (const o of ej.opciones) expect(Det.PER_FORMA.get(o).tipus !== tipus, o).toBe(o === ej.respuesta)
    }
  })

  it('el sintagma: los distractores del núcleo no son el núcleo', () => {
    for (const ej of repetir(Sn.generarCasSnNucleo)) expect(ej.opciones.filter((o) => o === ej.respuesta)).toHaveLength(1)
  })

  it('salen todos los sintagmas con partes y todas las clases de complemento', () => {
    const vistos = new Set(repetir(Sn.generarCasSnComplement).map((e) => e.respuesta))
    expect([...vistos].sort()).toEqual([...Sn.COMPLEMENTS].sort())
  })
})
