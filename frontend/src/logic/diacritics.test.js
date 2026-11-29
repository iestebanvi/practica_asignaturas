import { describe, it, expect } from 'vitest'
import {
  PARELLES,
  FRASES,
  FORMES_DIACRITIQUES,
  REGLES_DIACRITICS,
  CAP,
  llegirFrase,
  contraria,
  portaAccent,
  generarCatDiacriticFrase,
  generarCatDiacriticSignificat,
  generarCatDiacriticDos,
  generarCatDiacriticTroba,
  generarCatDiacriticRegles,
} from './diacritics.js'

const VECES = 400
const repetir = (fn) => Array.from({ length: VECES }, fn)

function opcionsBones(ej) {
  expect(ej.opciones, ej.enunciado).toContain(ej.respuesta)
  expect(new Set(ej.opciones).size, ej.opciones.join(' | ')).toBe(ej.opciones.length)
}

// Palabras sueltas de un texto (sin las pegadas con guion o apóstrofo: se'n, prengui-se'l)
const paraulesSoltes = (text) =>
  [...text.matchAll(/[\p{L}·]+/gu)].filter((m) => !/[-'’]/.test(text[m.index - 1] ?? '') && !/[-'’]/.test(text[m.index + m[0].length] ?? '')).map((m) => m[0])

describe('diacríticos: datos', () => {
  it('las 15 parejas oficiales (IEC 2016)', () => {
    expect(PARELLES.map(([amb]) => amb)).toEqual(['bé', 'déu', 'és', 'mà', 'més', 'món', 'pèl', 'què', 'sé', 'sí', 'sòl', 'són', 'té', 'ús', 'vós'])
  })

  for (const frase of FRASES) {
    it(frase, () => {
      const { text, forats } = llegirFrase(frase)
      expect(forats.length, 'sin palabra diacrítica').toBeGreaterThan(0)
      for (const f of forats) expect(FORMES_DIACRITIQUES.has(f.correcta.toLowerCase()), f.correcta).toBe(true)
      // Ninguna palabra diacrítica sin marcar fuera de los corchetes
      const fora = frase.replace(/\[[^\]]+\]/g, ' ')
      for (const p of paraulesSoltes(fora)) expect(FORMES_DIACRITIQUES.has(p.toLowerCase()), `«${p}» sin marcar`).toBe(false)
      expect(text).not.toContain('[')
    })
  }

  it('salen todas las formas de las 15 parejas', () => {
    const usades = new Set(FRASES.flatMap((f) => llegirFrase(f).forats.map((x) => x.correcta.toLowerCase())))
    for (const [amb, sense] of PARELLES) {
      expect(usades.has(amb), amb).toBe(true)
      expect(usades.has(sense), sense).toBe(true)
    }
  })

  it('contraria mantiene la mayúscula', () => {
    expect(contraria('Té')).toBe('Te')
    expect(contraria('mes')).toBe('més')
    expect(contraria('pèls')).toBe('pels')
  })
})

describe('diacríticos: generadores', () => {
  it('un forat', () => {
    for (const ej of repetir(generarCatDiacriticFrase)) {
      opcionsBones(ej)
      expect(ej.enunciado).toContain('___')
      expect(ej.opciones).toEqual(expect.arrayContaining([ej.respuesta, contraria(ej.respuesta)]))
    }
  })

  it('el significat', () => {
    for (const ej of repetir(generarCatDiacriticSignificat)) {
      opcionsBones(ej)
      let m
      if ((m = ej.enunciado.match(/^«(.+)», (amb|sense) accent, vol dir…$/))) {
        const p = PARELLES.find((x) => x[m[2] === 'amb' ? 0 : 1] === m[1])
        expect(ej.respuesta).toBe(p[m[2] === 'amb' ? 2 : 3])
      } else {
        const vol = ej.enunciado.match(/^Quina paraula vol dir «(.+)»\?$/)[1]
        const p = PARELLES.find((x) => x[2] === vol || x[3] === vol)
        expect(ej.respuesta).toBe(p[2] === vol ? p[0] : p[1])
      }
    }
  })

  it('dos forats de la mateixa parella', () => {
    for (const ej of repetir(generarCatDiacriticDos)) {
      opcionsBones(ej)
      expect(ej.enunciado.split('___')).toHaveLength(3)
      expect(ej.opciones).toHaveLength(3)
      const frase = FRASES.find((f) => {
        const { forats } = llegirFrase(f)
        let k = -1
        const amb = f.replace(/\[([^\]]+)\]/g, (_, w) => {
          k++
          return ej.respuesta.split(' … ').includes(w) && forats.filter((x) => x.correcta.toLowerCase() === w.toLowerCase() || contraria(x.correcta).toLowerCase() === w.toLowerCase()).length === 2 ? '___' : w
        })
        return amb === ej.enunciado
      })
      expect(frase, ej.enunciado).toBeTruthy()
    }
  })

  it('troba la paraula: la que lleva acento, o cap', () => {
    const respostes = new Set()
    for (const ej of repetir(generarCatDiacriticTroba)) {
      opcionsBones(ej)
      expect(ej.opciones).toContain(CAP)
      const frase = ej.enunciado.match(/«(.+)»$/)[1]
      const original = FRASES.find((f) => {
        const { forats } = llegirFrase(f)
        let k = -1
        return f.replace(/\[([^\]]+)\]/g, () => {
          k++
          const c = forats[k].correcta
          return portaAccent(c) ? contraria(c) : c
        }) === frase
      })
      expect(original, frase).toBeTruthy()
      const amb = llegirFrase(original).forats.filter((x) => portaAccent(x.correcta))
      expect(ej.respuesta).toBe(amb.length ? contraria(amb[0].correcta).toLowerCase() : CAP)
      respostes.add(ej.respuesta === CAP ? CAP : 'paraula')
    }
    expect(respostes).toEqual(new Set([CAP, 'paraula']))
  })

  it('regles i excepcions', () => {
    for (const ej of repetir(generarCatDiacriticRegles)) {
      opcionsBones(ej)
      expect(REGLES_DIACRITICS.find(([e]) => e === ej.enunciado)[1]).toBe(ej.respuesta)
    }
  })
})
