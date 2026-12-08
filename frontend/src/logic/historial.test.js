import { describe, it, expect } from 'vitest'
import { nomAutor, descriuCanvi, detallCanvi, llocDelCanvi } from './historial.js'

const pregunta = { enunciado: 'Quan va arribar Colom a Amèrica?', respuesta: '1492', opciones: ['1492', '1500'], tema: 5, activo: true, esborrany: false }

describe('historial en català', () => {
  it('autor: consola, agent o el que sigui', () => {
    expect(nomAutor('consola')).toBe('consola')
    expect(nomAutor('token:Ismael')).toBe('agent (Ismael)')
    expect(nomAutor('script')).toBe('script')
  })

  it('preguntas: crear, borrar, publicar, activar, desactivar y cambiar campos', () => {
    expect(descriuCanvi({ entitat: 'pregunta', accio: 'crea', despres: { ...pregunta, esborrany: true } })).toBe(
      'ha afegit la pregunta «Quan va arribar Colom a Amèrica?» (esborrany)',
    )
    expect(descriuCanvi({ entitat: 'pregunta', accio: 'borra', abans: pregunta })).toMatch(/^ha esborrat la pregunta/)
    const edita = (abans, despres) => descriuCanvi({ entitat: 'pregunta', accio: 'edita', abans: { ...pregunta, ...abans }, despres: { ...pregunta, ...despres } })
    expect(edita({ activo: false, esborrany: true }, {})).toMatch(/^ha publicat la pregunta/)
    expect(edita({ activo: false }, {})).toMatch(/^ha activat/)
    expect(edita({}, { activo: false })).toMatch(/^ha desactivat/)
    expect(edita({}, { respuesta: '1500', tema: 6 })).toMatch(/^ha canviat la resposta i l'apartat de la pregunta/)
  })

  it('banco, tema y desfés', () => {
    expect(descriuCanvi({ entitat: 'banco', accio: 'importa', despres: { importadas: 12, esborrany: true } })).toBe('ha importat 12 preguntes (esborrany)')
    expect(descriuCanvi({ entitat: 'banco', accio: 'edita', abans: { nombre: 'B', apartats: [] }, despres: { nombre: 'B', apartats: [{ num: 1, nom: 'X' }] } })).toBe(
      'ha canviat els noms dels apartats',
    )
    expect(descriuCanvi({ entitat: 'modo', accio: 'edita', abans: { activo: true }, despres: { activo: false } })).toBe('ha despublicat el tema')
    expect(descriuCanvi({ entitat: 'modo', accio: 'edita', abans: { activo: true, nombre: 'A', descripcio: 'x' }, despres: { activo: true, nombre: 'B', descripcio: 'y' } })).toBe(
      'ha canviat el nom i la descripció del tema',
    )
    const original = { id: 7, entitat: 'modo', accio: 'edita', abans: { activo: true }, despres: { activo: false } }
    expect(descriuCanvi({ entitat: 'modo', accio: 'desfa', desfa: 7 }, new Map([[7, original]]))).toBe('ha desfet: ha despublicat el tema')
    expect(descriuCanvi({ entitat: 'modo', accio: 'desfa', desfa: 99 })).toBe('ha desfet un canvi')
  })

  it('detalle: antes y después de los campos que cambian', () => {
    expect(detallCanvi({ entitat: 'pregunta', abans: pregunta, despres: { ...pregunta, opciones: ['1492', '1600'] } })).toEqual([
      { camp: 'les opcions', abans: '1492 · 1500', despres: '1492 · 1600' },
    ])
    expect(detallCanvi({ entitat: 'pregunta', abans: null, despres: pregunta })).toEqual([])
  })

  it('cursos, asignaturas y el banco borrado con sus preguntas', () => {
    const a = { nombre: 'Medi', icono: '🌍', color: '#fff', activo: true }
    expect(descriuCanvi({ entitat: 'asignatura', accio: 'crea', despres: a })).toBe("ha creat l'assignatura «Medi»")
    expect(descriuCanvi({ entitat: 'curso', accio: 'borra', abans: { nombre: '3r' } })).toBe('ha esborrat el curs «3r»')
    expect(descriuCanvi({ entitat: 'asignatura', accio: 'edita', abans: a, despres: { ...a, activo: false } })).toBe("ha desactivat l'assignatura «Medi»")
    expect(descriuCanvi({ entitat: 'curso', accio: 'edita', abans: a, despres: { ...a, nombre: 'Medi 2', icono: '🌋' } })).toBe(
      'ha canviat el nom i l\'icona del curs «Medi 2»',
    )
    expect(descriuCanvi({ entitat: 'banco', accio: 'borra', abans: { nombre: 'Cos', preguntes: [{}, {}] } })).toBe(
      'ha esborrat el banc de preguntes «Cos» i les seves 2 preguntes',
    )
    expect(descriuCanvi({ entitat: 'banco', accio: 'borra', abans: { nombre: 'Cos' } })).toBe('ha esborrat el banc de preguntes')
    expect(descriuCanvi({ entitat: 'banco', accio: 'borra', abans: { nombre: 'Cos', preguntes: [{}] } })).toBe(
      'ha esborrat el banc de preguntes «Cos» i la seva pregunta',
    )
  })

  it('dónde: los temas que toca, el curso o, si ya no existe, el nombre', () => {
    const t = { id: 5, nom: 'Expedient', cursId: 2, curs: '6è', assignatura: 'Medi' }
    expect(llocDelCanvi({ entitat: 'pregunta', temes: [t] })).toEqual([{ nom: '6è › Medi › Expedient', to: '/profesorat/c/curs/2/tema/5/historial' }])
    expect(llocDelCanvi({ entitat: 'asignatura', temes: [], cursId: 2, despres: { nombre: 'Medi' } })).toEqual([{ nom: 'Medi', to: '/profesorat/c/curs/2' }])
    expect(llocDelCanvi({ entitat: 'modo', accio: 'borra', temes: [], cursId: null, abans: { nombre: 'Vell' } })).toEqual([{ nom: 'tema «Vell»' }])
    expect(llocDelCanvi({ entitat: 'pregunta', temes: [], cursId: null, abans: {} })).toEqual([])
    expect(llocDelCanvi({ entitat: 'curso', accio: 'borra', temes: [], cursId: null, abans: { nombre: '3r' } })).toEqual([])
  })
})
