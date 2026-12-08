import { describe, it, expect } from 'vitest'
import { resumTema, textNivells, cursPerDefecte, llegirCurs, desarCurs, CLAU_CURS } from './consolaNova.js'

describe('consola nova', () => {
  it('resumen de un tema: publicado o no, borradores, preguntas o generado, niveles', () => {
    expect(resumTema({ actiu: true, nivells: 1, nivellsTancats: [], banc: null })).toEqual({
      estat: 'publicat',
      esborranys: 0,
      preguntes: null,
      nivells: null,
    })
    expect(
      resumTema({ actiu: false, nivells: 3, nivellsTancats: [3], banc: { actives: 100, preguntes: 105, esborranys: 5 } }),
    ).toEqual({ estat: 'no-publicat', esborranys: 5, preguntes: 100, nivells: { total: 3, tancats: [3] } })
  })

  it('texto de los niveles', () => {
    expect(textNivells({ total: 3, tancats: [] })).toBe('nivells 1·2·3')
    expect(textNivells({ total: 3, tancats: [3] })).toBe('nivells 1·2 (3 tancat)')
    expect(textNivells({ total: 3, tancats: [2, 3] })).toBe('nivells 1 (2 i 3 tancats)')
  })

  it('curso de entrada: el guardado si existe; si no, el primer activo con asignaturas', () => {
    const cursos = [
      { id: 1, actiu: false, assignatures: [{}] },
      { id: 2, actiu: true, assignatures: [] },
      { id: 6, actiu: true, assignatures: [{}, {}] },
    ]
    expect(cursPerDefecte(cursos, 2)).toBe(2)
    expect(cursPerDefecte(cursos, 99)).toBe(6)
    expect(cursPerDefecte(cursos, null)).toBe(6)
    expect(cursPerDefecte([], null)).toBeNull()
  })

  it('recuerda el curso elegido', () => {
    const dades = {}
    const storage = { getItem: (k) => dades[k] ?? null, setItem: (k, v) => (dades[k] = v) }
    expect(llegirCurs(storage)).toBeNull()
    desarCurs(6, storage)
    expect(dades[CLAU_CURS]).toBe('6')
    expect(llegirCurs(storage)).toBe(6)
  })
})
