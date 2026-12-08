import { describe, it, expect } from 'vitest'
import { resumTema, textNivells, cursPerDefecte, llegirCurs, desarCurs, CLAU_CURS, agruparPreguntes, estatPregunta } from './consolaNova.js'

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

  const preguntes = [
    { id: 1, enunciado: 'Quan va arribar Colom?', respuesta: '1492', opciones: ['1492', '1500'], tema: 5, activo: true },
    { id: 2, enunciado: 'Qui era Marco Polo?', respuesta: 'Un mercader', opciones: ['Un mercader', 'Un rei'], tema: 3, activo: false },
    { id: 3, enunciado: 'Què és una caravel·la?', respuesta: 'Un vaixell', opciones: ['Un vaixell', 'Un carro'], tema: 5, activo: false, esborrany: true },
    { id: 4, enunciado: 'Sense apartat', respuesta: 'Sí', opciones: ['Sí', 'No'], tema: null, activo: true },
  ]
  const apartats = [{ num: 3, nom: 'Marco Polo' }, { num: 5, nom: 'Colom' }]

  it('estado de una pregunta', () => {
    expect(preguntes.map(estatPregunta)).toEqual(['activa', 'inactiva', 'esborrany', 'activa'])
  })

  it('agrupa por apartado en orden, con nombre, y las sin apartado al final', () => {
    const grups = agruparPreguntes(preguntes, apartats)
    expect(grups.map((g) => [g.num, g.nom, g.preguntes.map((p) => p.id)])).toEqual([
      [3, 'Marco Polo', [2]],
      [5, 'Colom', [1, 3]],
      [0, null, [4]],
    ])
  })

  it('filtra por texto (sin acentos), apartado y estado; los grupos vacíos no salen', () => {
    expect(agruparPreguntes(preguntes, apartats, { text: 'CARAVEL' }).map((g) => g.num)).toEqual([5])
    expect(agruparPreguntes(preguntes, apartats, { text: 'que es' })[0].preguntes.map((p) => p.id)).toEqual([3])
    expect(agruparPreguntes(preguntes, apartats, { apartat: 0 }).map((g) => g.num)).toEqual([0])
    expect(agruparPreguntes(preguntes, apartats, { estat: 'esborranys' }).flatMap((g) => g.preguntes.map((p) => p.id))).toEqual([3])
    expect(agruparPreguntes(preguntes, apartats, { estat: 'inactives' }).flatMap((g) => g.preguntes.map((p) => p.id))).toEqual([2, 3])
    // El total del grupo no depende del filtro
    expect(agruparPreguntes(preguntes, apartats, { estat: 'actives' }).find((g) => g.num === 5).total).toBe(2)
  })
})
