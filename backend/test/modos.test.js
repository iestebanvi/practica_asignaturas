import { describe, it, expect } from 'vitest'
import { validarModo, validarBanco } from '../src/validacion/modos.js'

const base = { nombre: 'Prova', slug: 'prova' }

describe('validarModo', () => {
  it('modo de ejercicios generados: sin banco (aunque se envíe uno)', () => {
    const { valores, formatoBanco } = validarModo({ ...base, operaciones: ['suma', 'resta', 'suma'], bancoId: 5 }, { creando: true })
    expect(valores.operaciones).toEqual(['suma', 'resta'])
    expect(valores.bancoId).toBeNull()
    expect(formatoBanco).toBeNull()
    expect(valores.activo).toBe(false)
  })

  it('modo con tipos de banco: exige banco y dice qué formato necesita', () => {
    const sinBanco = validarModo({ ...base, operaciones: ['vocabulario'] }, { creando: true })
    expect(sinBanco.errores.bancoId).toMatch(/banc/)
    const conBanco = validarModo({ ...base, operaciones: ['vocabulario', 'vocabulario-escrito'], bancoId: 3 }, { creando: true })
    expect(conBanco.formatoBanco).toBe('traduccio')
    expect(conBanco.valores.bancoId).toBe(3)
  })

  it('se pueden mezclar tipos generados con tipos de UN formato de banco, pero no formatos distintos', () => {
    expect(validarModo({ ...base, operaciones: ['suma', 'problema'], bancoId: 1 }, { creando: true }).formatoBanco).toBe('numerica')
    expect(validarModo({ ...base, operaciones: ['problema', 'vocabulario'], bancoId: 1 }, { creando: true }).errores.operaciones).toMatch(/barrejar/)
  })

  it('al menos un tipo, y todos tienen que existir', () => {
    expect(validarModo({ ...base, operaciones: [] }, { creando: true }).errores.operaciones).toMatch(/almenys/)
    expect(validarModo({ ...base, operaciones: ['suma', 'no-existeix'] }, { creando: true }).errores.operaciones).toMatch(/no existeix/)
    expect(validarModo({ ...base }, { creando: true }).errores.operaciones).toBeTruthy()
  })
})

describe('validarModo: bloque propio', () => {
  it('opcional: null = el del curso; si se pone, entre 5 y 100', () => {
    const op = { ...base, operaciones: ['suma'] }
    expect(validarModo(op, { creando: true }).valores.bloc).toBeNull()
    expect(validarModo({ ...op, bloc: 10 }, { creando: true }).valores.bloc).toBe(10)
    expect(validarModo({ ...op, bloc: 200 }, { creando: true }).errores.bloc).toMatch(/Entre 5 i 100/)
  })
})

describe('validarModo: niveles 2 y 3', () => {
  const op = { ...base, operaciones: ['combinada'] }

  it('sin niveles: lista vacía; con niveles, cada uno con sus tipos, su dificultad y si está abierto', () => {
    expect(validarModo(op, { creando: true }).valores.nivells).toEqual([])
    const { valores } = validarModo(
      {
        ...op,
        nivells: [
          { operaciones: ['combinada-parentesi'], params: { 'combinada-parentesi': { operacions: 2 } }, obert: true },
          { operaciones: ['combinada', 'combinada-parentesi'], params: {}, obert: false },
        ],
      },
      { creando: true },
    )
    expect(valores.nivells).toEqual([
      { operaciones: ['combinada-parentesi'], params: { 'combinada-parentesi': { operacions: 2 } }, obert: true },
      { operaciones: ['combinada', 'combinada-parentesi'], params: {}, obert: false },
    ])
  })

  it('máximo 3 niveles (2 extra); cada nivel necesita tipos válidos y una dificultad correcta', () => {
    const n = { operaciones: ['suma'], obert: true }
    expect(validarModo({ ...op, nivells: [n, n, n] }, { creando: true }).errores.nivells).toMatch(/màxim 3/)
    expect(validarModo({ ...op, nivells: [{ operaciones: [] }] }, { creando: true }).errores.nivells).toMatch(/^Nivell 2: tria almenys/)
    expect(validarModo({ ...op, nivells: [n, { operaciones: ['x'] }] }, { creando: true }).errores.nivells).toMatch(/^Nivell 3: hi ha/)
    expect(
      validarModo({ ...op, nivells: [{ operaciones: ['suma'], params: { suma: { max: 1 } } }] }, { creando: true }).errores.nivells,
    ).toMatch(/^Nivell 2:/)
    expect(validarModo({ ...op, nivells: [{ ...n, obert: 'sí' }] }, { creando: true }).errores.nivells).toMatch(/obert/)
  })

  it('descripción de cada nivel (opcional, máx. 200): la del 1 en el modo, la del 2 y el 3 en su nivel', () => {
    const { valores } = validarModo(
      { ...op, descripcio: '  Abans  de Colom ', nivells: [{ operaciones: ['suma'], descripcio: 'Colom' }, { operaciones: ['suma'], descripcio: ' ' }] },
      { creando: true },
    )
    expect(valores.descripcio).toBe('Abans de Colom')
    expect(valores.nivells.map((n) => n.descripcio)).toEqual(['Colom', undefined])
    expect(validarModo(op, { creando: true }).valores.descripcio).toBeNull()
    expect(validarModo({ ...op, descripcio: 'x'.repeat(201) }, { creando: true }).errores.descripcio).toMatch(/200/)
    expect(validarModo({ ...op, nivells: [{ operaciones: ['suma'], descripcio: 7 }] }, { creando: true }).errores.nivells).toMatch(/^Nivell 2: la descripció/)
  })

  it('todos los niveles comparten el banco del modo: un nivel con problemas obliga a tener banco', () => {
    const r = validarModo({ ...op, nivells: [{ operaciones: ['problema'] }] }, { creando: true })
    expect(r.errores.bancoId).toBeTruthy()
    expect(validarModo({ ...op, bancoId: 2, nivells: [{ operaciones: ['problema'] }] }, { creando: true }).formatoBanco).toBe('numerica')
    expect(
      validarModo({ ...base, operaciones: ['problema'], bancoId: 2, nivells: [{ operaciones: ['vocabulario'] }] }, { creando: true })
        .errores.operaciones,
    ).toMatch(/barrejar/)
  })
})

describe('validarBanco', () => {
  it('al crear: nombre, identificador y formato', () => {
    expect(validarBanco({ nombre: ' Música ', slug: 'musica-1', formato: 'traduccio' }, { creando: true }).valores).toEqual({
      nombre: 'Música', slug: 'musica-1', formato: 'traduccio',
    })
    const { errores } = validarBanco({ nombre: '', slug: 'Amb Espais', formato: 'altre' }, { creando: true })
    expect(Object.keys(errores).sort()).toEqual(['formato', 'nombre', 'slug'])
  })

  it('al editar solo cuenta el nombre', () => {
    expect(validarBanco({ nombre: 'Nou', formato: 'altre', slug: 'X' })).toEqual({ valores: { nombre: 'Nou' } })
  })
})

import { validarParams, PARAMETRES } from '../src/catalogo/parametres.js'

describe('validarParams', () => {
  it('sin parámetros: vacío', () => {
    expect(validarParams(['suma'], undefined)).toEqual({ params: {} })
  })

  it('acepta valores dentro de rango y descarta los vacíos', () => {
    expect(
      validarParams(['suma', 'estimacion'], { suma: { max: 99999 }, estimacion: { arrodonir: 100, xifres: 3, extra: undefined } }),
    ).toEqual({ error: 'Estimacions: paràmetre desconegut «extra».' })
    expect(validarParams(['suma', 'estimacion'], { suma: { max: 99999 }, estimacion: { arrodonir: 100, xifres: 3 } })).toEqual({
      params: { suma: { max: 99999 }, estimacion: { arrodonir: 100, xifres: 3 } },
    })
    expect(validarParams(['suma'], { suma: { max: '' } })).toEqual({ params: {} })
  })

  it('rechaza fuera de rango, tipos sin parámetros o no marcados, y combinaciones sin sentido', () => {
    const err = (ops, p) => validarParams(ops, p).error
    expect(err(['suma'], { suma: { max: 2 } })).toMatch(/entre 5 i 1000000/)
    expect(err(['suma'], { suma: { max: 1.5 } })).toBeTruthy()
    expect(err(['hora'], { hora: { max: 10 } })).toMatch(/no té paràmetres/)
    expect(err(['suma'], { resta: { max: 10 } })).toMatch(/no està marcat/)
    expect(err(['multiplicacion'], { multiplicacion: { taules: [2], xifresA: 2 } })).toMatch(/o bé les xifres o bé les taules/)
    expect(err(['multiplicacion'], { multiplicacion: { taules: [2, 2] } })).toMatch(/sense repetir/)
    expect(err(['sucesion'], { sucesion: { pasMin: 10, pasMax: 5 } })).toMatch(/salt mínim/)
    expect(err(['estimacion'], { estimacion: { arrodonir: 1000, xifres: 3 } })).toMatch(/més xifres/)
    expect(err(['estimacion'], { estimacion: { arrodonir: 50 } })).toMatch(/10, 100, 1000/)
  })

  it('todos los parámetros tienen etiqueta en catalán', () => {
    for (const specs of Object.values(PARAMETRES)) for (const spec of Object.values(specs)) expect(spec.etiqueta).toBeTruthy()
  })
})
