import { describe, it, expect } from 'vitest'
import { generarReptesPregunta, preguntesDelsTemes } from './reptes.js'
import { generarEjercicioParaPerfil, comprobarRespuesta } from './ejercicios.js'

const pregunta = (enunciado, tema) => ({ enunciado, respuesta: 'Bé', opciones: ['Bé', 'Malament 1', 'Malament 2', 'Malament 3', 'Malament 4'], tema })
const banco = [pregunta('Tema 1', 1), pregunta('Tema 2', 2), pregunta('Tema 3', 3), pregunta('Sense tema', null)]

describe('Reptes: preguntas del banco por temas', () => {
  it('sin temas: todas las preguntas; con temas: solo las de esos temas', () => {
    expect(preguntesDelsTemes(banco, undefined)).toHaveLength(4)
    expect(preguntesDelsTemes(banco, []).map((p) => p.enunciado)).toHaveLength(4)
    expect(preguntesDelsTemes(banco, [1, 3]).map((p) => p.enunciado)).toEqual(['Tema 1', 'Tema 3'])
  })

  it('si ningún tema coincide, todas (mejor que una pantalla vacía)', () => {
    expect(preguntesDelsTemes(banco, [7])).toHaveLength(4)
  })

  it('genera la pregunta con las 5 opciones barajadas y solo de los temas del nivel', () => {
    for (let i = 0; i < 50; i++) {
      const ej = generarReptesPregunta(banco, { temes: [2] })
      expect(ej).toMatchObject({ tipo: 'reptes-pregunta', enunciado: 'Tema 2', respuesta: 'Bé' })
      expect([...ej.opciones].sort()).toEqual([...banco[1].opciones].sort())
    }
  })

  it('el perfil pasa los parámetros del nivel al generador y la respuesta se compara como texto', () => {
    const ej = generarEjercicioParaPerfil({ operaciones: ['reptes-pregunta'], nivel: 'dificil', params: { 'reptes-pregunta': { temes: [3] } } }, banco)
    expect(ej.enunciado).toBe('Tema 3')
    expect(comprobarRespuesta(ej, 'Bé')).toBe(true)
    expect(comprobarRespuesta(ej, 'Malament 1')).toBe(false)
  })
})
