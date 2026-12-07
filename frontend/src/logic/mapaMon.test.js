import { describe, it, expect } from 'vitest'
import {
  LLOCS,
  RUTES,
  projectar,
  xoquen,
  llocsDelsTemes,
  generarMapaPunt,
  generarMapaNumero,
  generarMapaTaula,
  generarMapaRuta,
  solucioTaula,
  vista,
} from './mapaMon.js'
import { AMPLE, ALT, TERRA } from './mapaMonGeo.js'
import { comprobarRespuesta, elegirTipoOperacion } from './ejercicios.js'

// Los polígonos del dibujo ("M x y L x y … Z"), para saber si un punto es tierra.
const POLIGONS = TERRA.split('M')
  .filter(Boolean)
  .map((tros) =>
    tros
      .replace(/Z/g, '')
      .split('L')
      .map((p) => p.trim().split(' ').map(Number)),
  )

function esTerra({ x, y }) {
  let dins = false
  for (const pol of POLIGONS) {
    for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
      const [xi, yi] = pol[i]
      const [xj, yj] = pol[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dins = !dins
    }
  }
  return dins
}

const N = 200

describe('Reptes: el mapa del món', () => {
  it('cada lugar cae dentro del mapa; países, ciudades y continentes en tierra; los océanos en el mar', () => {
    for (const lloc of LLOCS) {
      const p = projectar(lloc.lon, lloc.lat)
      expect(p.x, lloc.id).toBeGreaterThan(0)
      expect(p.x, lloc.id).toBeLessThan(AMPLE)
      expect(p.y, lloc.id).toBeGreaterThan(0)
      expect(p.y, lloc.id).toBeLessThan(ALT)
      if (['pais', 'ciutat', 'continent'].includes(lloc.tipus)) expect(esTerra(p), `${lloc.id} en tierra`).toBe(true)
      if (lloc.tipus === 'mar') expect(esTerra(p), `${lloc.id} en el mar`).toBe(false)
    }
  })

  it('los ids son únicos y los "dins" existen', () => {
    const ids = LLOCS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of LLOCS) for (const d of l.dins ?? []) expect(ids, `${l.id} dins ${d}`).toContain(d)
  })

  it('filtra los lugares por temas (sin temas, todos)', () => {
    expect(llocsDelsTemes([])).toHaveLength(LLOCS.length)
    expect(llocsDelsTemes([6]).map((l) => l.id).sort()).toEqual(['mexic', 'peru', 'tenochtitlan'])
  })

  it('un punto marcado: 5 nombres distintos, ninguno que contenga al lugar o esté dentro', () => {
    for (let i = 0; i < N; i++) {
      const ej = generarMapaPunt('dificil', { temes: [4, 5, 6] })
      expect(new Set(ej.opciones).size).toBe(5)
      expect(ej.opciones).toContain(ej.respuesta)
      const lloc = LLOCS.find((l) => l.nom === ej.respuesta)
      expect(lloc.temes.some((t) => [4, 5, 6].includes(t))).toBe(true)
      for (const o of ej.opciones.filter((o) => o !== ej.respuesta)) {
        const altre = LLOCS.find((l) => l.nom === o)
        expect((lloc.dins ?? []).includes(altre.id) || (altre.dins ?? []).includes(lloc.id), `${lloc.id} / ${altre.id}`).toBe(false)
      }
      expect(comprobarRespuesta(ej, ej.respuesta)).toBe(true)
    }
  })

  it('números: 5 puntos que no se tapan ni se contienen; la respuesta es el del lugar preguntado', () => {
    for (let i = 0; i < N; i++) {
      const ej = generarMapaNumero('dificil', { temes: [3] })
      const { punts } = ej.mapaMon
      expect(punts).toHaveLength(5)
      expect(ej.opciones).toEqual(['1', '2', '3', '4', '5'])
      const llocs = punts.map((p) => LLOCS.find((l) => {
        const q = projectar(l.lon, l.lat)
        return q.x === p.x && q.y === p.y
      }))
      for (let a = 0; a < llocs.length; a++) for (let b = a + 1; b < llocs.length; b++) expect(xoquen(llocs[a], llocs[b])).toBe(false)
      expect(ej.enunciado).toContain(llocs[Number(ej.respuesta) - 1].frase)
    }
  })

  it('la tabla: 6 puntos; la respuesta da el número de cada fila; solo vale si están todos bien', () => {
    for (let i = 0; i < N; i++) {
      const ej = generarMapaTaula('dificil', {})
      expect(ej.mapaMon.punts).toHaveLength(6)
      expect(ej.files).toHaveLength(6)
      expect(ej.respuesta.split(',').map(Number).sort()).toEqual([1, 2, 3, 4, 5, 6])
      expect(comprobarRespuesta(ej, ej.respuesta)).toBe(true)
      const malament = ej.respuesta.split(',').reverse().join(',')
      expect(comprobarRespuesta(ej, malament)).toBe(false)
    }
    const ej = { files: ['Perú', 'Mèxic'], respuesta: '2,1' }
    expect(solucioTaula(ej)).toBe('Perú: 2 · Mèxic: 1')
  })

  it('mezclado con preguntas del banco, el mapa sale más o menos 1 de cada 4 veces', () => {
    const ops = ['reptes-pregunta', 'mapa-numero', 'mapa-taula', 'mapa-ruta']
    let mapes = 0
    for (let i = 0; i < 4000; i++) if (elegirTipoOperacion(ops, [{}]).startsWith('mapa-')) mapes++
    expect(mapes / 4000).toBeGreaterThan(0.2)
    expect(mapes / 4000).toBeLessThan(0.3)
  })

  it('rutas: se dibuja una de los temas del nivel y las opciones son todas las rutas', () => {
    for (let i = 0; i < 50; i++) {
      const ej = generarMapaRuta('dificil', { temes: [6] })
      expect(['La conquesta de Mèxic (Cortés)', 'La conquesta del Perú (Pizarro)']).toContain(ej.respuesta)
      expect([...ej.opciones].sort()).toEqual(RUTES.map((r) => r.nom).sort())
      expect(ej.mapaMon.ruta.length).toBeGreaterThan(2)
    }
  })
})

describe('Reptes: la parte del mapa que se enseña', () => {
  it('se acerca a los puntos sin cortarlos y mantiene la proporción del mapa', () => {
    for (let i = 0; i < 100; i++) {
      for (const ej of [generarMapaNumero('dificil', {}), generarMapaTaula('dificil', {}), generarMapaPunt('dificil', {}), generarMapaRuta('dificil', {})]) {
        const { punts = [], ruta = null } = ej.mapaMon
        const [x, y, w, h] = vista(punts, ruta).split(' ').map(Number)
        expect(w / h).toBeCloseTo(AMPLE / ALT, 1)
        expect(x).toBeGreaterThanOrEqual(0)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(x + w).toBeLessThanOrEqual(AMPLE + 0.1)
        expect(y + h).toBeLessThanOrEqual(ALT + 0.1)
        for (const p of [...punts, ...(ruta ?? [])]) {
          expect(p.x).toBeGreaterThanOrEqual(x)
          expect(p.x).toBeLessThanOrEqual(x + w)
          expect(p.y).toBeGreaterThanOrEqual(y)
          expect(p.y).toBeLessThanOrEqual(y + h)
        }
      }
    }
  })
})
