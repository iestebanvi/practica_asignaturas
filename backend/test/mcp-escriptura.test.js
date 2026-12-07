import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { prepararEntorno } from './preparar.js'

// Escritura por MCP (M2): todo nace en borrador, "publica" lo enseña, las
// correcciones se aplican al momento, y un profesor solo toca lo suyo.
describe.skipIf(!process.env.DATABASE_URL)('servidor MCP: escritura', () => {
  let pool, servidor, base, admin, profe, ids

  beforeAll(async () => {
    ;({ pool, servidor, base } = await prepararEntorno())
    const { crearToken } = await import('../src/db/tokens.js')
    const { rows } = await pool.query(
      `SELECT m.id::int AS expedient, m.banco_id::int AS banc, a.id::int AS medi, c.id::int AS curs,
              (SELECT a2.id::int FROM asignaturas a2 WHERE a2.curso_id = c.id AND a2.slug = 'matematiques') AS mates
         FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
        WHERE m.slug = 'expedient-1492'`,
    )
    ids = rows[0]
    admin = (await crearToken({ nom: 'Admin', rol: 'admin' })).token
    profe = (await crearToken({ nom: 'Profe Medi', rol: 'professor', assignatures: [ids.medi] })).token
  })

  afterAll(async () => {
    servidor?.close()
    await pool?.end()
  })

  const clients = []
  async function connectar(token) {
    const client = new Client({ name: 'test', version: '1.0.0' })
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { Authorization: `Bearer ${token}` } } }),
    )
    clients.push(client)
    return client
  }
  afterAll(() => Promise.all(clients.map((c) => c.close())))

  async function crida(client, name, args = {}) {
    const res = await client.callTool({ name, arguments: args })
    return { error: res.isError ?? false, text: res.content[0].text, dades: res.isError ? null : JSON.parse(res.content[0].text) }
  }

  // Lo que ve un alumno: la API pública del curso.
  async function temesPublics() {
    const { rows } = await pool.query('SELECT slug FROM cursos WHERE id = $1', [ids.curs])
    const curs = await (await fetch(`${base}/api/cursos/${rows[0].slug}`)).json()
    return curs.asignaturas.flatMap((a) => a.modos.map((m) => m.id))
  }

  let temaId
  it('crea_tema: un tema nuevo en borrador, con su banco y sus apartados; los alumnos no lo ven', async () => {
    const p = await connectar(profe)
    const { dades, error, text } = await crida(p, 'crea_tema', {
      assignatura_id: ids.medi,
      nom: 'El cos humà',
      slug: 'cos-huma',
      tipus: ['medi-test'],
      descripcio: 'Tots els apartats',
      nivells: [{ tipus: ['medi-test'], params: { 'medi-test': { temes: [1] } }, descripcio: 'Només els ossos', obert: false }],
      banc: { nou: { apartats: [{ num: 1, nom: 'Els ossos' }, { num: 2, nom: 'Els músculs' }] } },
    })
    expect(error, text).toBe(false)
    expect(dades.avís).toMatch(/esborrany/)
    expect(dades.tema).toMatchObject({ nom: 'El cos humà', actiu: false, ruta: '/6-primaria/medi/cos-huma' })
    expect(dades.tema.nivells[1]).toMatchObject({ num: 2, obert: false, descripcio: 'Només els ossos' })
    expect(dades.tema.banc).toMatchObject({ slug: 'medi-cos-huma-6', format: 'opcio_multiple', preguntes: 0 })
    expect(dades.tema.banc.apartats.map((a) => a.nom)).toEqual(['Els ossos', 'Els músculs'])
    temaId = dades.tema.id
    expect(await temesPublics()).not.toContain('cos-huma')

    const { rows } = await pool.query("SELECT autor FROM canvis WHERE entitat = 'modo' AND entitat_id = $1", [temaId])
    expect(rows[0].autor).toBe('token:Profe Medi')
  })

  it('crea_tema rechaza tipos inexistentes, slugs repetidos y asignaturas ajenas, sin dejar bancos sueltos', async () => {
    const p = await connectar(profe)
    const { rows: abans } = await pool.query('SELECT count(*)::int AS n FROM bancos')
    expect((await crida(p, 'crea_tema', { assignatura_id: ids.medi, nom: 'X', slug: 'x', tipus: ['no-existeix'] })).text).toMatch(/tipus: .*no existeix/)
    expect((await crida(p, 'crea_tema', { assignatura_id: ids.medi, nom: 'Repetit', slug: 'cos-huma', tipus: ['medi-test'] })).text).toMatch(/slug/)
    expect((await crida(p, 'crea_tema', { assignatura_id: ids.mates, nom: 'Y', slug: 'y', tipus: ['suma'] })).text).toMatch(/no hi tens accés/)
    const { rows: despres } = await pool.query('SELECT count(*)::int AS n FROM bancos')
    expect(despres[0].n).toBe(abans[0].n)
  })

  it('crea_preguntes: todas o ninguna; entran en borrador', async () => {
    const p = await connectar(profe)
    const mal = await crida(p, 'crea_preguntes', {
      tema_id: temaId,
      preguntes: [
        { enunciat: 'Quants ossos té el cos humà adult?', resposta: '206', opcions: ['206', '150', '300'], apartat: 1 },
        { enunciat: 'Pregunta dolenta', resposta: 'Z', opcions: ['A', 'B'] },
      ],
    })
    expect(mal.text).toMatch(/No s'ha creat cap pregunta.*#1: resposta/)

    const { dades } = await crida(p, 'crea_preguntes', {
      tema_id: temaId,
      preguntes: [
        { enunciat: 'Quants ossos té el cos humà adult?', resposta: '206', opcions: ['206', '150', '300'], apartat: 1 },
        { enunciat: "Quin és l'os més llarg?", resposta: 'El fèmur', opcions: ['El fèmur', "L'húmer", 'La tíbia'], apartat: 1 },
        { enunciat: 'Quin múscul bomba la sang?', resposta: 'El cor', opcions: ['El cor', 'El bíceps'], apartat: 3 },
      ],
    })
    expect(dades).toMatchObject({ creades: 3, apartatsSenseNom: [3] })
    const { dades: llista } = await crida(p, 'llista_preguntes', { tema_id: temaId, estat: 'esborranys' })
    expect(llista.total).toBe(3)
    expect(llista.preguntes.every((q) => !q.activa && q.esborrany)).toBe(true)
  })

  it('publica: el tema y sus borradores pasan a los alumnos; no reactiva lo desactivado a propósito', async () => {
    const p = await connectar(profe)
    const { dades: llista } = await crida(p, 'llista_preguntes', { tema_id: temaId })
    const [primera, segona] = llista.preguntes
    // Una se publica sola antes y después se desactiva: no es borrador.
    const una = await crida(p, 'publica', { tema_id: temaId, preguntes: [primera.id] })
    expect(una.dades).toMatchObject({ preguntesPublicades: 1, actiu: false })
    expect((await crida(p, 'desactiva_preguntes', { preguntes: [primera.id] })).dades.desactivades).toBe(1)

    const { dades } = await crida(p, 'publica', { tema_id: temaId })
    expect(dades).toMatchObject({ actiu: true, preguntesPublicades: 2 })
    expect(await temesPublics()).toContain('cos-huma')
    const { dades: despres } = await crida(p, 'llista_preguntes', { tema_id: temaId })
    expect(despres.preguntes.find((q) => q.id === primera.id).activa).toBe(false)
    expect(despres.preguntes.find((q) => q.id === segona.id)).toMatchObject({ activa: true, esborrany: false })
  })

  it('corregir lo publicado se aplica al momento y queda en el historial', async () => {
    const p = await connectar(profe)
    const { dades: llista } = await crida(p, 'llista_preguntes', { tema_id: temaId, estat: 'actives', limit: 1 })
    const q = llista.preguntes[0]
    const { dades, error, text } = await crida(p, 'edita_pregunta', { pregunta_id: q.id, enunciat: q.enunciat.replace('?', ' del cos?') })
    expect(error, text).toBe(false)
    expect(dades.pregunta).toMatchObject({ activo: true, enunciado: expect.stringContaining('del cos?') })
    expect((await crida(p, 'edita_pregunta', { pregunta_id: q.id, resposta: 'No és cap opció' })).text).toMatch(/resposta/)

    const { dades: tema } = await crida(p, 'edita_tema', { tema_id: temaId, apartats: [{ num: 1, nom: 'Els ossos' }, { num: 3, nom: 'El cor' }], bloc: 10 })
    expect(tema.tema).toMatchObject({ preguntesPerBloc: 10 })
    expect(tema.tema.banc.apartats.find((a) => a.num === 3).nom).toBe('El cor')

    const { dades: niv } = await crida(p, 'configura_nivells', { tema_id: temaId, nivells: [] })
    expect(niv.tema.nivells).toHaveLength(1)

    const { dades: hist } = await crida(p, 'historial', { tema_id: temaId, limit: 3 })
    expect(hist.map((c) => [c.entitat, c.autor])).toEqual([
      ['modo', 'token:Profe Medi'],
      ['modo', 'token:Profe Medi'],
      ['banco', 'token:Profe Medi'],
    ])
  })

  it('importa_csv: vista previa sin guardar, y después en borrador', async () => {
    const p = await connectar(profe)
    const text = "1;Com es diu l'os del crani?;Crani;Fèmur;Ròtula\nlínia sense opcions"
    const previ = await crida(p, 'importa_csv', { tema_id: temaId, text })
    expect(previ.dades).toMatchObject({ importades: 0, resum: { ok: 1, error: 1 } })
    expect(previ.dades.problemes[0]).toMatchObject({ linia: 2, estat: 'error' })
    const { dades } = await crida(p, 'importa_csv', { tema_id: temaId, text, importa: true })
    expect(dades.importades).toBe(1)
    const { dades: esb } = await crida(p, 'llista_preguntes', { tema_id: temaId, estat: 'esborranys' })
    expect(esb.preguntes.map((q) => q.enunciat)).toEqual(["Com es diu l'os del crani?"])

    // Activarla desde la consola también la publica (deja de ser borrador).
    const { actualizarPregunta } = await import('../src/db/preguntas.js')
    const { pregunta } = await actualizarPregunta(esb.preguntes[0].id, { activo: true })
    expect(pregunta).toMatchObject({ activo: true, esborrany: false })
  })

  it('un banco compartido con otra asignatura solo lo cambia quien las lleva todas', async () => {
    const a = await connectar(admin)
    // El administrador crea en Mates un tema que reutiliza el banco de Expedient 1492.
    const comp = await crida(a, 'crea_tema', {
      assignatura_id: ids.mates,
      nom: 'Repàs compartit',
      slug: 'repas-compartit',
      tipus: ['medi-test'],
      banc: { banc_id: ids.banc },
    })
    expect(comp.error, comp.text).toBe(false)
    expect(comp.dades.tema.banc.id).toBe(ids.banc)

    const p = await connectar(profe)
    const { dades: llista } = await crida(p, 'llista_preguntes', { tema_id: ids.expedient, limit: 1 })
    const editar = await crida(p, 'edita_pregunta', { pregunta_id: llista.preguntes[0].id, enunciat: 'Canvi' })
    expect(editar.text).toMatch(/comparteixen temes d'assignatures que no són teves/)
    expect((await crida(p, 'crea_preguntes', { tema_id: ids.expedient, preguntes: [{ enunciat: 'a', resposta: 'b', opcions: ['b', 'c'] }] })).error).toBe(true)
    // Pero sí puede editar el propio tema (nombre, niveles): no toca el banco.
    expect((await crida(p, 'edita_tema', { tema_id: ids.expedient, descripcio: 'Tot el tema' })).error).toBe(false)
    // Y el administrador sí cambia el banco.
    expect((await crida(a, 'edita_pregunta', { pregunta_id: llista.preguntes[0].id, apartat: 1 })).error).toBe(false)
  })

  it('crear y publicar asignaturas: solo el administrador crea; publica avisa de lo que falta', async () => {
    const p = await connectar(profe)
    expect((await crida(p, 'crea_assignatura', { curs_id: ids.curs, nom: 'Música', slug: 'musica' })).text).toMatch(/administrador/)

    const a = await connectar(admin)
    const { dades, error, text } = await crida(a, 'crea_assignatura', { curs_id: ids.curs, nom: 'Música', slug: 'musica', icona: '🎵' })
    expect(error, text).toBe(false)
    expect(dades.assignatura).toMatchObject({ nombre: 'Música', activo: false })
    const tema = await crida(a, 'crea_tema', { assignatura_id: dades.assignatura.id, nom: 'Sumes musicals', slug: 'sumes', tipus: ['suma'] })
    expect(tema.dades.tema.banc).toBeNull()
    const pub = await crida(a, 'publica', { tema_id: tema.dades.tema.id })
    expect(pub.dades.avisos).toEqual([expect.stringMatching(/assignatura encara no està publicada/)])
    expect((await crida(a, 'publica', { assignatura_id: dades.assignatura.id })).dades.publicada).toBe(true)
    expect(await temesPublics()).toContain('sumes')
  })
})
