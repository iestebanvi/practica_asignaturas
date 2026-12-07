import { describe, it, expect } from 'vitest'
import { clausDeRuta, llegirEstat, desarEstat, obertPerDefecte, totesLesClaus, CLAU_DESAT } from './arbreConsola.js'

const contenido = {
  cursos: [
    { id: 1, activo: true, asignaturas: [{ id: 10, modos: [{ id: 100 }, { id: 101 }] }, { id: 11, modos: [] }] },
    { id: 2, activo: false, asignaturas: [{ id: 20, modos: [{ id: 200 }] }] },
  ],
}

const storage = (inicial = {}) => {
  const dades = { ...inicial }
  return { getItem: (k) => dades[k] ?? null, setItem: (k, v) => (dades[k] = v), dades }
}

describe('arbre de la consola', () => {
  it('por defecto: cursos activos abiertos, inactivos y asignaturas plegados', () => {
    expect(obertPerDefecte('c1', contenido.cursos[0])).toBe(true)
    expect(obertPerDefecte('c2', contenido.cursos[1])).toBe(false)
    expect(obertPerDefecte('a10')).toBe(false)
  })

  it('abre el curso y la asignatura de lo que se está viendo', () => {
    expect(clausDeRuta(contenido, '/profesorat/consola/mode/200')).toEqual(['c2', 'a20'])
    expect(clausDeRuta(contenido, '/profesorat/consola/assignatura/11')).toEqual(['c1', 'a11'])
    expect(clausDeRuta(contenido, '/profesorat/consola/curs/2')).toEqual(['c2'])
    expect(clausDeRuta(contenido, '/profesorat/consola/banc/5')).toEqual([])
    expect(clausDeRuta(contenido, '/profesorat/consola/mode/999')).toEqual([])
  })

  it('recuerda lo abierto y lo cerrado; si lo guardado no sirve, empieza de cero', () => {
    const s = storage()
    desarEstat({ a10: true, c1: false }, s)
    expect(llegirEstat(s)).toEqual({ a10: true, c1: false })
    expect(llegirEstat(storage({ [CLAU_DESAT]: 'no és json' }))).toEqual({})
    expect(llegirEstat(storage({ [CLAU_DESAT]: '[1,2]' }))).toEqual({})
  })

  it('todas las claves, para desplegar o plegar todo', () => {
    expect(totesLesClaus(contenido)).toEqual(['c1', 'a10', 'a11', 'c2', 'a20'])
  })
})
