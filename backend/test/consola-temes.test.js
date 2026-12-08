import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prepararEntorno } from './preparar.js'

const PASSWORD = 'contrasenya-de-prova' // la de vitest.config.js

// Consola nueva (C2): lecturas por temas, sobre la misma capa que el MCP.
describe.skipIf(!process.env.DATABASE_URL)('consola nova: cursos i temes', () => {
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

  const get = async (ruta, ambSessio = true) => {
    const res = await fetch(`${base}/api/admin${ruta}`, { headers: ambSessio ? { Cookie: cookie } : {} })
    return { status: res.status, body: await res.json() }
  }

  it('sin sesión: 401', async () => {
    expect((await get('/temes/cursos', false)).status).toBe(401)
    expect((await get('/temes?curs=1', false)).status).toBe(401)
  })

  it('cursos: todos, también los que no tienen asignaturas', async () => {
    const { body } = await get('/temes/cursos')
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM cursos')
    expect(body).toHaveLength(rows[0].n)
    expect(body.some((c) => c.assignatures.length === 0)).toBe(true)
    expect(body.find((c) => c.slug === '6-primaria').assignatures.map((a) => a.nom)).toContain('Medi')
  })

  it('temas de un curso, agrupados por asignatura (también las vacías), con estado, borradores y niveles', async () => {
    const { rows } = await pool.query("SELECT id::int FROM cursos WHERE slug = '6-primaria'")
    // Un borrador en Expedient 1492 y el nivel 3 cerrado
    const { rows: m } = await pool.query("SELECT id::int, banco_id::int AS b, nivells FROM modos WHERE slug = 'expedient-1492'")
    const nivells = m[0].nivells.map((n, i) => (i === 1 ? { ...n, obert: false } : n))
    await pool.query('UPDATE modos SET nivells = $2 WHERE id = $1', [m[0].id, JSON.stringify(nivells)])
    await pool.query(
      `INSERT INTO preguntas (banco_id, enunciado, respuesta, opciones, activo, esborrany, orden)
       VALUES ($1, 'Esborrany?', 'Sí', '["Sí","No"]', false, true, 999)`,
      [m[0].b],
    )

    const { status, body } = await get(`/temes?curs=${rows[0].id}`)
    expect(status).toBe(200)
    expect(body).toMatchObject({ slug: '6-primaria', actiu: true })
    const medi = body.assignatures.find((a) => a.slug === 'medi')
    const exp = medi.temes.find((t) => t.slug === 'expedient-1492')
    expect(exp).toMatchObject({ actiu: true, nivells: 3, nivellsTancats: [3], banc: { esborranys: 1 } })
    expect(body.assignatures.find((a) => a.slug === 'reptes')).toMatchObject({ activa: false, temes: [] })
    const mates = body.assignatures.find((a) => a.slug === 'matematiques')
    expect(mates.temes.some((t) => t.banc === null)).toBe(true)
  })

  const post = async (ruta, body) => {
    const res = await fetch(`${base}/api/admin${ruta}`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    })
    return { status: res.status, body: await res.json() }
  }

  it('ficha del tema: niveles, banco con apartados, bloques jugados y último cambio', async () => {
    const { rows } = await pool.query("SELECT id::int FROM modos WHERE slug = 'expedient-1492'")
    // Un cambio desde la consola, para que haya "último cambio"
    await fetch(`${base}/api/admin/modes/${rows[0].id}`, {
      method: 'PATCH',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ descripcio: 'Tot el tema' }),
    })
    const { status, body } = await get(`/temes/${rows[0].id}`)
    expect(status).toBe(200)
    expect(body).toMatchObject({
      nom: 'Expedient 1492',
      ruta: '/6-primaria/medi/expedient-1492',
      assignatura: { nom: 'Medi', activa: true },
      curs: { actiu: true, nivell: expect.stringMatching(/^(facil|medio|dificil)$/) },
      color: expect.stringMatching(/^#[0-9a-f]{6}$/),
      blocsJugats: expect.any(Number),
      ultimCanvi: { autor: 'consola', entitat: 'modo', accio: 'edita' },
    })
    expect(body.banc.apartats.length).toBeGreaterThanOrEqual(8)
    expect((await get('/temes/999999')).status).toBe(404)
    expect((await get('/temes/abc')).status).toBe(404)
  })

  it('despublicar y publicar un tema (con sus borradores), con el autor "consola"', async () => {
    const { rows } = await pool.query("SELECT id::int, banco_id::int AS b FROM modos WHERE slug = 'expedient-1492'")
    const { id, b } = rows[0]
    expect((await post(`/temes/${id}/despublica`)).body).toEqual({ actiu: false })
    expect((await get(`/temes/${id}`)).body.actiu).toBe(false)

    const { rows: esb } = await pool.query('SELECT count(*)::int AS n FROM preguntas WHERE banco_id = $1 AND esborrany', [b])
    const { status, body } = await post(`/temes/${id}/publica`)
    expect(status).toBe(200)
    expect(body).toMatchObject({ actiu: true, preguntesPublicades: esb[0].n })
    const { rows: canvis } = await pool.query(
      "SELECT autor FROM canvis WHERE entitat = 'modo' AND entitat_id = $1 ORDER BY id DESC LIMIT 1",
      [id],
    )
    expect(canvis[0].autor).toBe('consola')
    expect((await post(`/temes/${id}/publica`, { preguntes: 'tot' })).status).toBe(400)
  })

  it('un curso que no existe: 404', async () => {
    expect((await get('/temes?curs=999999')).status).toBe(404)
    expect((await get('/temes?curs=abc')).status).toBe(404)
  })
})
