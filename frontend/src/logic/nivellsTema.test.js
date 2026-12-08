import { describe, it, expect } from 'vitest'
import {
  nivellsEditables,
  aCanvisModo,
  tipusAmbApartats,
  apartatsDelNivell,
  ambApartats,
  afegeixNivell,
  treuNivell,
  exempleDelNivell,
  ambTipus,
  tipusPermes,
} from './nivellsTema.js'

const tema = {
  nivells: [
    { num: 1, obert: true, descripcio: 'Tot', tipus: [{ id: 'medi-test' }, { id: 'mapa-punt' }], params: { 'medi-test': { temes: [1, 2] }, 'mapa-punt': { temes: [1, 2] } } },
    { num: 2, obert: false, descripcio: null, tipus: [{ id: 'medi-test' }], params: {} },
  ],
}

describe('pestanya Nivells', () => {
  it('de la ficha al borrador y del borrador al cambio del modo (ida y vuelta)', () => {
    const nivells = nivellsEditables(tema)
    expect(nivells[1]).toEqual({ tipus: ['medi-test'], params: {}, descripcio: '', obert: false })
    expect(aCanvisModo(nivells)).toEqual({
      operaciones: ['medi-test', 'mapa-punt'],
      params: tema.nivells[0].params,
      descripcio: 'Tot',
      nivells: [{ operaciones: ['medi-test'], params: {}, obert: false, descripcio: null }],
    })
  })

  it('apartados: los tipos que los aceptan, leerlos y cambiarlos en todos a la vez', () => {
    const [n1] = nivellsEditables(tema)
    expect(tipusAmbApartats({ tipus: ['suma', 'medi-test'] })).toEqual(['medi-test'])
    expect(apartatsDelNivell(n1)).toEqual([1, 2])
    const nou = ambApartats(n1, [3, 1])
    expect(nou.params).toEqual({ 'medi-test': { temes: [1, 3] }, 'mapa-punt': { temes: [1, 3] } })
    // "Tots": se quita el parámetro (y el tipo si se queda vacío), sin tocar los demás
    expect(ambApartats({ tipus: ['mapa-punt', 'suma'], params: { 'mapa-punt': { temes: [2] }, suma: { max: 20 } } }, []).params).toEqual({ suma: { max: 20 } })
  })

  it('añadir copia el último, cerrado y sin descripción; quitar quita el último; máximo 3', () => {
    const nivells = nivellsEditables(tema)
    const tres = afegeixNivell(nivells)
    expect(tres[2]).toMatchObject({ tipus: ['medi-test'], obert: false, descripcio: '' })
    expect(afegeixNivell(tres)).toHaveLength(3)
    expect(treuNivell(tres)).toHaveLength(2)
    expect(treuNivell([nivells[0]])).toHaveLength(1)
  })

  it('ejemplo: generado con sus parámetros, o una pregunta del banco de esos apartados', () => {
    const e = exempleDelNivell({ tipus: ['suma'], params: { suma: { max: 10 } } })
    expect(e.tipus).toBe('suma')
    const [a, b] = e.enunciado.split(' + ').map(Number)
    expect(a + b).toBe(Number(e.respuesta))
    expect(Math.max(a, b)).toBeLessThanOrEqual(10) // "max" = nombre màxim de cada sumand

    const banco = {
      preguntas: [
        { enunciado: 'De l’apartat 1?', respuesta: 'Sí', tema: 1, activo: true },
        { enunciado: 'De l’apartat 2?', respuesta: 'No', tema: 2, activo: true },
        { enunciado: 'Inactiva', respuesta: 'X', tema: 2, activo: false },
      ],
    }
    const nivell = { tipus: ['medi-test'], params: { 'medi-test': { temes: [2] } } }
    for (let i = 0; i < 5; i++) expect(exempleDelNivell(nivell, { banco })).toEqual({ tipus: 'medi-test', enunciado: 'De l’apartat 2?', respuesta: 'No' })
    expect(exempleDelNivell(nivell, { banco: { preguntas: [] } })).toBeNull()
    // Decimales con coma
    expect(exempleDelNivell({ tipus: ['problema'], params: {} }, { banco: { preguntas: [{ enunciado: 'p', respuesta: 2.5, activo: true }] } }).respuesta).toBe('2,5')
  })

  it('marcar y desmarcar tipos: apartados heredados, dificultad fuera, nunca sin tipos', () => {
    const n = { tipus: ['medi-test'], params: { 'medi-test': { temes: [2, 3] } } }
    expect(ambTipus(n, 'mapa-punt', true).params['mapa-punt']).toEqual({ temes: [2, 3] })
    expect(ambTipus(n, 'medi-test', false)).toBe(n)
    const dos = { tipus: ['suma', 'resta'], params: { suma: { max: 20 }, resta: { max: 50 } } }
    expect(ambTipus(dos, 'suma', false)).toEqual({ tipus: ['resta'], params: { resta: { max: 50 } } })
    expect(ambTipus(dos, 'suma', true)).toBe(dos)
  })

  it('tipos permitidos según el banco del tema', () => {
    expect(tipusPermes('suma', null)).toBe(true)
    expect(tipusPermes('medi-test', null)).toBe(false)
    expect(tipusPermes('medi-test', 'opcio_multiple')).toBe(true)
    expect(tipusPermes('vocabulario', 'opcio_multiple')).toBe(false)
  })
})
