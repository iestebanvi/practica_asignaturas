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

  it('asistente: crear un tema de preguntas tipo test, en borrador, con banco y apartados', async () => {
    const { rows } = await pool.query("SELECT a.id::int FROM asignaturas a JOIN cursos c ON c.id = a.curso_id WHERE c.slug = '6-primaria' AND a.slug = 'medi'")
    const { status, body } = await post('/temes', {
      assignatura_id: rows[0].id,
      nom: 'El cos humà',
      slug: 'cos-huma',
      tipus: ['medi-test'],
      apartats: [{ num: 1, nom: 'Ossos' }, { num: 2, nom: 'Músculs' }],
    })
    expect(status).toBe(201)
    expect(body).toMatchObject({ nom: 'El cos humà', actiu: false, banc: { slug: 'medi-cos-huma-6', format: 'opcio_multiple' } })
    expect(body.banc.apartats.map((a) => a.nom)).toEqual(['Ossos', 'Músculs'])
    const { rows: canvis } = await pool.query("SELECT autor FROM canvis WHERE entitat = 'modo' AND entitat_id = $1", [body.id])
    expect(canvis[0].autor).toBe('consola')

    // Errores por campo (para enseñarlos bajo cada campo)
    const repetit = await post('/temes', { assignatura_id: rows[0].id, nom: 'Altre', slug: 'cos-huma', tipus: ['medi-test'] })
    expect(repetit.status).toBe(400)
    expect(repetit.body.camps.slug).toBeTruthy()
    const sensNom = await post('/temes', { assignatura_id: rows[0].id, nom: '', slug: 'x', tipus: ['suma'] })
    expect(sensNom.body.camps.nom).toBeTruthy()
    expect((await post('/temes', { assignatura_id: 999999, nom: 'X', slug: 'x', tipus: ['suma'] })).status).toBe(404)
  })

  it('copiar un tema: mismos niveles y una copia independiente de las preguntas y los apartados', async () => {
    const { rows } = await pool.query(
      `SELECT m.id::int, m.banco_id::int AS b, m.asignatura_id::int AS a,
              (SELECT count(*)::int FROM preguntas p WHERE p.banco_id = m.banco_id) AS n
         FROM modos m WHERE m.slug = 'expedient-1492'`,
    )
    const origen = rows[0]
    const { status, body } = await post(`/temes/${origen.id}/copia`, { assignatura_id: origen.a, nom: 'Expedient (còpia)', slug: 'expedient-copia' })
    expect(status).toBe(201)
    expect(body).toMatchObject({ nom: 'Expedient (còpia)', actiu: false })
    expect(body.nivells).toHaveLength(3)
    expect(body.banc.id).not.toBe(origen.b)
    expect(body.banc.preguntes).toBe(origen.n)
    expect(body.banc.apartats.filter((a) => a.nom && a.num).length).toBe(8)

    // Cambiar una pregunta de la copia no toca el original
    const { rows: q } = await pool.query('SELECT id::int, enunciado FROM preguntas WHERE banco_id = $1 ORDER BY orden LIMIT 1', [body.banc.id])
    await pool.query("UPDATE preguntas SET enunciado = 'Canviada a la còpia' WHERE id = $1", [q[0].id])
    const { rows: orig } = await pool.query("SELECT count(*)::int AS n FROM preguntas WHERE banco_id = $1 AND enunciado = 'Canviada a la còpia'", [origen.b])
    expect(orig[0].n).toBe(0)

    expect((await post(`/temes/${origen.id}/copia`, { assignatura_id: origen.a, nom: 'Una altra', slug: 'expedient-copia' })).body.camps.slug).toBeTruthy()
  })

  it('quién dejó los borradores de un tema (esborranysDe)', async () => {
    const { rows } = await pool.query("SELECT m.banco_id::int AS b, a.curso_id::int AS c FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id WHERE m.slug = 'cos-huma'")
    const { crearPreguntes } = await import('../src/db/preguntas.js')
    await crearPreguntes(rows[0].b, [{ enunciado: 'Quants ossos?', respuesta: '206', opciones: ['206', '100'] }], { autor: 'token:Ismael', esborrany: true })
    const { body } = await get(`/temes?curs=${rows[0].c}`)
    const tema = body.assignatures.flatMap((a) => a.temes).find((t) => t.slug === 'cos-huma')
    expect(tema.banc).toMatchObject({ esborranys: 1, esborranysDe: ['token:Ismael'] })
  })

  const esborra = async (ruta) => {
    const res = await fetch(`${base}/api/admin${ruta}`, { method: 'DELETE', headers: { Cookie: cookie } })
    return { status: res.status }
  }

  it('bancos (Administració): preguntas y temas que los usan; borrar uno sin temas con sus preguntas', async () => {
    // Un banco que ya no usa ningún tema: el del tema "cos-huma", que se borra
    const { rows: m } = await pool.query("SELECT id::int, banco_id::int AS b FROM modos WHERE slug = 'cos-huma'")
    const banc = m[0].b
    const enUs = await get('/bancs')
    expect(enUs.status).toBe(200)
    expect(enUs.body.find((b) => b.id === banc)).toMatchObject({ preguntes: 1, temes: [{ id: m[0].id, nom: 'El cos humà', curs: '6è de primària', assignatura: 'Medi' }] })
    // En uso: no se borra, ni con sus preguntas
    expect((await esborra(`/bancs/${banc}?ambPreguntes=1`)).status).toBe(409)

    await esborra(`/modes/${m[0].id}`)
    const sensUs = (await get('/bancs')).body.find((b) => b.id === banc)
    expect(sensUs).toMatchObject({ preguntes: 1, temes: [] })
    // Sin "ambPreguntes", con preguntas no se borra (lo de siempre)
    expect((await esborra(`/bancs/${banc}`)).status).toBe(409)
    expect((await esborra(`/bancs/${banc}?ambPreguntes=1`)).status).toBe(204)
    const { rows: q } = await pool.query('SELECT count(*)::int AS n FROM preguntas WHERE banco_id = $1', [banc])
    expect(q[0].n).toBe(0)
    // Las preguntas quedan en el historial
    const { rows: c } = await pool.query("SELECT abans FROM canvis WHERE entitat = 'banco' AND entitat_id = $1 AND accio = 'borra'", [banc])
    expect(c[0].abans.preguntes.map((p) => p.enunciado)).toEqual(['Quants ossos?'])
    expect((await esborra(`/bancs/${banc}?ambPreguntes=1`)).status).toBe(404)
  })

  it('historial de todo (Administració): con los temas que toca, el curso y "Desfés"; de página en página', async () => {
    const { status, body } = await get('/historial?limit=5')
    expect(status).toBe(200)
    expect(body).toHaveLength(5)
    for (const c of body) expect(c).toHaveProperty('potDesfer')
    // Del más nuevo al más viejo; el borrado del banco de antes, sin temas
    expect(body[0]).toMatchObject({ entitat: 'banco', accio: 'borra', temes: [], potDesfer: false })
    // El tema copiado (Expedient còpia) se enlaza con su curso
    const { rows } = await pool.query("SELECT id::int FROM modos WHERE slug = 'expedient-copia'")
    const tot = (await get('/historial?limit=200')).body
    const delTema = tot.find((c) => c.entitat === 'modo' && c.entitatId === rows[0].id)
    expect(delTema.temes).toMatchObject([{ id: rows[0].id, nom: 'Expedient (còpia)', assignatura: 'Medi' }])
    expect(delTema.temes[0].cursId).toBeGreaterThan(0)

    const seguents = (await get(`/historial?limit=5&abans=${body.at(-1).id}`)).body
    expect(seguents[0].id).toBeLessThan(body.at(-1).id)
    expect((await get('/historial', false)).status).toBe(401)
  })

  it('un curso que no existe: 404', async () => {
    expect((await get('/temes?curs=999999')).status).toBe(404)
    expect((await get('/temes?curs=abc')).status).toBe(404)
  })
})
