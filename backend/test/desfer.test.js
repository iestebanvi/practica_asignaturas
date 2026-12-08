import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prepararEntorno } from './preparar.js'

const PASSWORD = 'contrasenya-de-prova' // la de vitest.config.js

// Historial del tema y "Desfés" (consola, C2c).
describe.skipIf(!process.env.DATABASE_URL)('historial i desfés', () => {
  let pool, servidor, base, cookie, tema, banc

  beforeAll(async () => {
    ;({ pool, servidor, base } = await prepararEntorno())
    const res = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: PASSWORD }),
    })
    cookie = res.headers.get('set-cookie').split(';')[0]
    const { rows } = await pool.query("SELECT id::int, banco_id::int AS b FROM modos WHERE slug = 'expedient-1492'")
    ;({ id: tema, b: banc } = rows[0])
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
  const historial = async () => (await api('GET', `/temes/${tema}/historial`)).body
  const desfes = (id) => api('POST', `/canvis/${id}/desfes`)
  const pregunta = async (id) => (await pool.query('SELECT enunciado, activo, esborrany, tema FROM preguntas WHERE id = $1', [id])).rows[0]

  it('editar una pregunta y deshacerlo: vuelve como estaba y el desfés queda en el historial', async () => {
    const { rows } = await pool.query('SELECT id::int, enunciado FROM preguntas WHERE banco_id = $1 ORDER BY orden LIMIT 1', [banc])
    const { id, enunciado } = rows[0]
    await api('PATCH', `/preguntes/${id}`, { enunciado: 'Canviat per la prova?' })

    const [canvi] = await historial()
    expect(canvi).toMatchObject({ entitat: 'pregunta', entitatId: id, accio: 'edita', potDesfer: true })
    const { status, body } = await desfes(canvi.id)
    expect(status).toBe(200)
    expect(body.despres.enunciado).toBe(enunciado)
    expect((await pregunta(id)).enunciado).toBe(enunciado)

    const [desfa, original] = await historial()
    expect(desfa).toMatchObject({ accio: 'desfa', desfa: canvi.id, autor: 'consola', potDesfer: false })
    expect(original).toMatchObject({ id: canvi.id, desfetPer: desfa.id, potDesfer: false })
    // Ni dos veces ni el propio desfés
    expect((await desfes(canvi.id)).body.missatge).toMatch(/ja està desfet/)
    expect((await desfes(desfa.id)).body.missatge).toMatch(/no es pot desfer/)
  })

  it('si después se ha vuelto a cambiar, no se deshace (para no pisar lo nuevo)', async () => {
    const { rows } = await pool.query('SELECT id::int FROM preguntas WHERE banco_id = $1 ORDER BY orden OFFSET 1 LIMIT 1', [banc])
    const id = rows[0].id
    await api('PATCH', `/preguntes/${id}`, { tema: 2 })
    await api('PATCH', `/preguntes/${id}`, { tema: 3 })
    const [darrer, primer] = await historial()
    expect(primer.potDesfer).toBe(false)
    expect(darrer.potDesfer).toBe(true)
    const { status, body } = await desfes(primer.id)
    expect(status).toBe(400)
    expect(body.missatge).toMatch(/s'hi n'han fet d'altres/)
    // El último sí; después, el anterior ya queda libre
    await desfes(darrer.id)
    expect((await desfes(primer.id)).status).toBe(200)
  })

  it('deshacer crear desactiva (no borra); deshacer borrar la vuelve a crear', async () => {
    const nova = await api('POST', `/bancs/${banc}/preguntes`, { enunciado: 'Nova per desfer?', respuesta: 'Sí', opciones: ['Sí', 'No'], tema: 4 })
    let [canvi] = await historial()
    await desfes(canvi.id)
    expect(await pregunta(nova.body.id)).toMatchObject({ activo: false })

    await api('DELETE', `/preguntes/${nova.body.id}`)
    ;[canvi] = await historial()
    expect(canvi).toMatchObject({ accio: 'borra', potDesfer: true })
    const { body } = await desfes(canvi.id)
    expect(body.despres).toMatchObject({ enunciado: 'Nova per desfer?', tema: 4, activo: false })
    expect(body.despres.id).not.toBe(nova.body.id)
  })

  it('deshacer publicar devuelve las preguntas a borrador; deshacer importar las desactiva', async () => {
    await pool.query(
      `INSERT INTO preguntas (banco_id, enunciado, respuesta, opciones, activo, esborrany, orden)
       VALUES ($1, 'Esborrany per publicar?', 'A', '["A","B"]', false, true, 900) `,
      [banc],
    )
    await api('POST', `/temes/${tema}/publica`)
    const [publicada] = (await historial()).filter((c) => c.entitat === 'pregunta')
    await desfes(publicada.id)
    expect(await pregunta(publicada.entitatId)).toMatchObject({ activo: false, esborrany: true })

    const imp = await api('POST', `/bancs/${banc}/importa`, { texto: 'Importada per desfer?;X;Y', importar: true })
    expect(imp.body.importadas).toBe(1)
    const [importacio] = await historial()
    expect(importacio).toMatchObject({ entitat: 'banco', accio: 'importa', potDesfer: true })
    const { body } = await desfes(importacio.id)
    expect(body.despres.desactivades).toHaveLength(1)
    expect(await pregunta(body.despres.desactivades[0])).toMatchObject({ activo: false })
  })

  it('deshacer cambios del tema (descripción, despublicar) y de los apartados del banco', async () => {
    const { body: abans } = await api('GET', `/temes/${tema}`)
    await api('PATCH', `/modes/${tema}`, { descripcio: 'Descripció de prova' })
    let [canvi] = await historial()
    await desfes(canvi.id)
    expect((await api('GET', `/temes/${tema}`)).body.nivells[0].descripcio).toBe(abans.nivells[0].descripcio)

    await api('POST', `/temes/${tema}/despublica`)
    ;[canvi] = await historial()
    await desfes(canvi.id)
    expect((await api('GET', `/temes/${tema}`)).body.actiu).toBe(true)

    await api('PATCH', `/bancs/${banc}`, { apartats: [{ num: 1, nom: 'Un sol apartat' }] })
    ;[canvi] = await historial()
    await desfes(canvi.id)
    expect((await api('GET', `/temes/${tema}`)).body.banc.apartats.filter((a) => a.nom && a.num).length).toBe(8)
  })

  it('un cambio que no existe: 404; sin sesión: 401', async () => {
    expect((await desfes(999999999)).status).toBe(404)
    expect((await fetch(`${base}/api/admin/canvis/1/desfes`, { method: 'POST' })).status).toBe(401)
  })
})
