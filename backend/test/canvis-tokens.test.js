import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prepararEntorno } from './preparar.js'
import { validarApartats } from '../src/validacion/modos.js'
import { validarToken } from '../src/validacion/tokens.js'

const PASSWORD = 'contrasenya-de-prova' // la de vitest.config.js

describe('validarApartats', () => {
  it('ordena por número y limpia los nombres', () => {
    expect(validarApartats([{ num: 2, nom: ' Invents ' }, { num: 1, nom: 'Etapes' }])).toEqual({
      apartats: [{ num: 1, nom: 'Etapes' }, { num: 2, nom: 'Invents' }],
    })
    expect(validarApartats([])).toEqual({ apartats: [] })
  })

  it('rechaza números fuera de 1–99, repetidos, sin nombre o que no sea una lista', () => {
    expect(validarApartats([{ num: 0, nom: 'x' }]).error).toMatch(/1 al 99/)
    expect(validarApartats([{ num: 1, nom: 'a' }, { num: 1, nom: 'b' }]).error).toMatch(/repetit/)
    expect(validarApartats([{ num: 3, nom: '  ' }]).error).toMatch(/no té nom/)
    expect(validarApartats('1: Etapes').error).toMatch(/llista/)
  })
})

describe('validarToken', () => {
  it('admin: sin asignaturas (aunque se envíen); professor: al menos una', () => {
    expect(validarToken({ nom: 'Ismael', rol: 'admin', assignatures: [3] }).valores).toEqual({ nom: 'Ismael', rol: 'admin', assignatures: [] })
    expect(validarToken({ nom: 'Profe', rol: 'professor', assignatures: [] }).errores.assignatures).toMatch(/almenys/)
    expect(validarToken({ nom: 'Profe', rol: 'professor', assignatures: [4, 4, 5] }).valores.assignatures).toEqual([4, 5])
  })

  it('nombre obligatorio y clase conocida', () => {
    const { errores } = validarToken({ nom: ' ', rol: 'superusuari' })
    expect(errores.nom).toBeTruthy()
    expect(errores.rol).toBeTruthy()
  })
})

describe.skipIf(!process.env.DATABASE_URL)('historial de cambios y tokens de agente', () => {
  let pool, servidor, base, cookie

  beforeAll(async () => {
    ;({ pool, servidor, base } = await prepararEntorno())
    const res = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: PASSWORD }),
    })
    cookie = res.headers.get('set-cookie').split(';')[0]
  })

  afterAll(async () => {
    servidor?.close()
    await pool?.end()
  })

  const api = async (metodo, ruta, body) => {
    const res = await fetch(`${base}/api/admin${ruta}`, {
      method: metodo,
      headers: { Cookie: cookie, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body && JSON.stringify(body),
    })
    return { status: res.status, body: res.status === 204 ? null : await res.json() }
  }

  async function bancExpedient() {
    const { rows } = await pool.query("SELECT id::int FROM bancos WHERE slug = 'medi-expedient-1492-6'")
    return rows[0].id
  }

  it('el banco de Expedient 1492 llega con sus apartados con nombre', async () => {
    const { body } = await api('GET', `/bancs/${await bancExpedient()}`)
    expect(body.apartats).toHaveLength(8)
    expect(body.apartats[2]).toEqual({ num: 3, nom: 'Ruta de la Seda i Marco Polo' })
  })

  it('editar una pregunta deja en el historial el antes y el después, con el autor "consola"', async () => {
    const bancoId = await bancExpedient()
    const { body: banc } = await api('GET', `/bancs/${bancoId}`)
    const pregunta = banc.preguntas[0]
    const { status } = await api('PATCH', `/preguntes/${pregunta.id}`, { activo: false })
    expect(status).toBe(200)

    const { body: canvis } = await api('GET', `/canvis?bancoId=${bancoId}`)
    expect(canvis[0]).toMatchObject({ autor: 'consola', entitat: 'pregunta', entitatId: pregunta.id, accio: 'edita', bancoId })
    expect(canvis[0].abans.activo).toBe(true)
    expect(canvis[0].despres.activo).toBe(false)
    await api('PATCH', `/preguntes/${pregunta.id}`, { activo: true })
  })

  it('crear, importar y borrar preguntas también queda apuntado', async () => {
    const bancoId = await bancExpedient()
    const nova = await api('POST', `/bancs/${bancoId}/preguntes`, {
      enunciado: 'Pregunta de prova del historial?',
      respuesta: 'Sí',
      opciones: ['Sí', 'No', 'Potser', 'Mai', 'Sempre'],
    })
    expect(nova.status).toBe(201)
    await api('DELETE', `/preguntes/${nova.body.id}`)
    const imp = await api('POST', `/bancs/${bancoId}/importa`, { texto: 'Una altra prova?;A;B;C;D;E', importar: true })
    expect(imp.body.importadas).toBe(1)

    const { body: canvis } = await api('GET', `/canvis?bancoId=${bancoId}&limit=3`)
    expect(canvis.map((c) => [c.entitat, c.accio])).toEqual([
      ['banco', 'importa'],
      ['pregunta', 'borra'],
      ['pregunta', 'crea'],
    ])
    expect(canvis[0].despres.importadas).toBe(1)
    expect(canvis[1].abans.enunciado).toBe('Pregunta de prova del historial?')
  })

  it('los apartados de un banco se cambian por la API, se validan y quedan en el historial', async () => {
    const bancoId = await bancExpedient()
    const mal = await api('PATCH', `/bancs/${bancoId}`, { apartats: [{ num: 1, nom: '' }] })
    expect(mal.status).toBe(400)
    expect(mal.body.camps.apartats).toBeTruthy()

    const { body: abans } = await api('GET', `/bancs/${bancoId}`)
    const { status, body } = await api('PATCH', `/bancs/${bancoId}`, { apartats: [{ num: 1, nom: 'Etapes' }] })
    expect(status).toBe(200)
    expect(body).toMatchObject({ nombre: abans.nombre, apartats: [{ num: 1, nom: 'Etapes' }] })
    const { body: canvis } = await api('GET', `/canvis?entitat=banco&entitatId=${bancoId}&limit=1`)
    expect(canvis[0].abans.apartats).toHaveLength(8)
    await api('PATCH', `/bancs/${bancoId}`, { apartats: abans.apartats })
  })

  it('editar un modo y una asignatura queda en el historial', async () => {
    const { rows } = await pool.query(
      "SELECT m.id::int AS modo, m.asignatura_id::int AS asig FROM modos m WHERE m.slug = 'expedient-1492'",
    )
    const { modo, asig } = rows[0]
    await api('PATCH', `/modes/${modo}`, { descripcio: 'Text de prova' })
    await api('PATCH', `/assignatures/${asig}`, { nombre: 'Medi natural' })
    const { body: canvisModo } = await api('GET', `/canvis?entitat=modo&entitatId=${modo}&limit=1`)
    expect(canvisModo[0].despres.descripcio).toBe('Text de prova')
    const { body: canvisAsig } = await api('GET', `/canvis?entitat=asignatura&entitatId=${asig}&limit=1`)
    expect(canvisAsig[0]).toMatchObject({ accio: 'edita', abans: { nombre: 'Medi' }, despres: { nombre: 'Medi natural' } })
  })

  it('un token se enseña solo al crearlo; en la BD queda su hash; se puede revocar', async () => {
    const { comprovarToken } = await import('../src/db/tokens.js')
    const { rows } = await pool.query("SELECT id::int FROM asignaturas WHERE slug = 'medi' ORDER BY id LIMIT 1")
    const medi = rows[0].id

    const sense = await api('POST', '/tokens', { nom: 'Profe Medi', rol: 'professor', assignatures: [] })
    expect(sense.status).toBe(400)
    const { status, body } = await api('POST', '/tokens', { nom: 'Profe Medi', rol: 'professor', assignatures: [medi] })
    expect(status).toBe(201)
    expect(body.token).toMatch(/^pa_[\w-]{40,}$/)
    expect(body.fila).toMatchObject({ nom: 'Profe Medi', rol: 'professor', assignatures: [medi], revocatEn: null })

    const { body: llista } = await api('GET', '/tokens')
    expect(JSON.stringify(llista)).not.toContain(body.token)
    const { rows: hashes } = await pool.query('SELECT hash FROM tokens_agent')
    expect(hashes.map((h) => h.hash)).not.toContain(body.token)

    expect(await comprovarToken(body.token)).toMatchObject({ nom: 'Profe Medi', rol: 'professor', assignatures: [medi] })
    expect(await comprovarToken(body.token + 'x')).toBeNull()
    expect(await comprovarToken('qualsevol cosa')).toBeNull()

    const revocat = await api('POST', `/tokens/${body.fila.id}/revoca`)
    expect(revocat.body.revocatEn).toBeTruthy()
    expect(await comprovarToken(body.token)).toBeNull()
  })

  it('sin sesión de la consola no se pueden ver ni crear tokens ni el historial', async () => {
    for (const [metodo, ruta] of [['GET', '/tokens'], ['POST', '/tokens'], ['GET', '/canvis']]) {
      const res = await fetch(`${base}/api/admin${ruta}`, { method: metodo })
      expect(res.status).toBe(401)
    }
  })
})
