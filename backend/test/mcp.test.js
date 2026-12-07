import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { prepararEntorno } from './preparar.js'

// Servidor MCP (/mcp) con el cliente oficial del SDK, como lo usaría Claude
// Code: token de administrador (todo) y de profesor (solo Medi de 6è).
describe.skipIf(!process.env.DATABASE_URL)('servidor MCP: lectura', () => {
  let pool, servidor, base, admin, profe, ids

  beforeAll(async () => {
    ;({ pool, servidor, base } = await prepararEntorno())
    const { crearToken } = await import('../src/db/tokens.js')
    const { rows } = await pool.query(
      `SELECT m.id::int AS expedient, a.id::int AS medi, c.id::int AS curs,
              (SELECT m2.id::int FROM modos m2 JOIN asignaturas a2 ON a2.id = m2.asignatura_id
                WHERE a2.curso_id = c.id AND a2.slug = 'matematiques' ORDER BY m2.orden LIMIT 1) AS mates
         FROM modos m JOIN asignaturas a ON a.id = m.asignatura_id JOIN cursos c ON c.id = a.curso_id
        WHERE m.slug = 'expedient-1492'`,
    )
    ids = rows[0]
    admin = (await crearToken({ nom: 'Admin MCP', rol: 'admin' })).token
    profe = (await crearToken({ nom: 'Profe Medi', rol: 'professor', assignatures: [ids.medi] })).token
  })

  afterAll(async () => {
    servidor?.close()
    await pool?.end()
  })

  async function connectar(token) {
    const client = new Client({ name: 'test', version: '1.0.0' })
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { Authorization: `Bearer ${token}` } } }),
    )
    return client
  }

  async function crida(client, name, args = {}) {
    const res = await client.callTool({ name, arguments: args })
    return { error: res.isError ?? false, text: res.content[0].text, dades: res.isError ? null : JSON.parse(res.content[0].text) }
  }

  it('sin token, con un token falso o revocado: 401', async () => {
    const cos = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }
    expect((await fetch(`${base}/mcp`, { method: 'POST', headers, body: cos })).status).toBe(401)
    const fals = await fetch(`${base}/mcp`, { method: 'POST', headers: { ...headers, Authorization: 'Bearer pa_fals' }, body: cos })
    expect(fals.status).toBe(401)

    const { crearToken, revocarToken } = await import('../src/db/tokens.js')
    const { token, fila } = await crearToken({ nom: 'Revocat', rol: 'admin' })
    await revocarToken(fila.id)
    await expect(connectar(token)).rejects.toThrow()
  })

  it('ofrece seis herramientas de lectura (marcadas como tales) y nueve de escritura', async () => {
    const client = await connectar(admin)
    const { tools } = await client.listTools()
    const lectura = tools.filter((t) => t.annotations?.readOnlyHint).map((t) => t.name)
    expect(lectura.sort()).toEqual(
      ['cataleg_tipus', 'historial', 'llista_cursos', 'llista_preguntes', 'llista_temes', 'veure_tema'].sort(),
    )
    expect(tools).toHaveLength(15)
    expect(tools.find((t) => t.name === 'publica').description).toMatch(/NOMÉS SI EL PROFESSOR HO HA DEMANAT/)
    expect(client.getInstructions()).toMatch(/curs .*assignatura .*tema/)
    await client.close()
  })

  it('administrador: ve todos los cursos; profesor: solo el curso y la asignatura que lleva', async () => {
    const a = await connectar(admin)
    const { dades: tots } = await crida(a, 'llista_cursos')
    expect(tots.length).toBeGreaterThan(1)
    const p = await connectar(profe)
    const { dades: seus } = await crida(p, 'llista_cursos')
    expect(seus).toHaveLength(1)
    expect(seus[0].assignatures).toEqual([expect.objectContaining({ id: ids.medi, nom: 'Medi', temes: expect.any(Number) })])
    await Promise.all([a.close(), p.close()])
  })

  it('llista_temes y veure_tema: Expedient 1492 con sus niveles, apartados con nombre y ruta', async () => {
    const p = await connectar(profe)
    const { dades: temes } = await crida(p, 'llista_temes', { assignatura_id: ids.medi })
    const exp = temes.find((t) => t.id === ids.expedient)
    expect(exp).toMatchObject({ nom: 'Expedient 1492', ruta: '/6-primaria/medi/expedient-1492', nivells: 3 })
    expect(exp.banc.preguntes).toBeGreaterThan(100)

    const { dades: tema } = await crida(p, 'veure_tema', { tema_id: ids.expedient })
    expect(tema.nivells.map((n) => n.num)).toEqual([1, 2, 3])
    expect(tema.nivells[0].tipus[0]).toEqual({ id: expect.any(String), nom: expect.any(String) })
    expect(tema.banc.format).toBe('opcio_multiple')
    expect(tema.banc.apartats[2]).toMatchObject({ num: 3, nom: 'Ruta de la Seda i Marco Polo' })
    expect(tema.banc.apartats.reduce((s, ap) => s + ap.preguntes, 0)).toBe(tema.banc.preguntes)
    await p.close()
  })

  it('un profesor no ve los temas de otras asignaturas (ni sabe si existen)', async () => {
    const p = await connectar(profe)
    const altre = await crida(p, 'veure_tema', { tema_id: ids.mates })
    expect(altre.error).toBe(true)
    expect(altre.text).toMatch(/no existeix o no hi tens accés/)
    const inexistent = await crida(p, 'veure_tema', { tema_id: 999999 })
    expect(inexistent.text).toBe(altre.text)
    const { dades: temes } = await crida(p, 'llista_temes', {})
    expect(temes.every((t) => t.assignaturaId === ids.medi)).toBe(true)
    expect((await crida(p, 'llista_preguntes', { tema_id: ids.mates })).error).toBe(true)
    expect((await crida(p, 'historial', {})).text).toMatch(/Indica de quin tema/)
    await p.close()
  })

  it('llista_preguntes filtra por apartado y texto, y pagina', async () => {
    const a = await connectar(admin)
    const { dades: ap3 } = await crida(a, 'llista_preguntes', { tema_id: ids.expedient, apartat: 3, limit: 5 })
    expect(ap3.total).toBeGreaterThan(5)
    expect(ap3.preguntes).toHaveLength(5)
    expect(ap3.preguntes.every((q) => q.apartat === 3 && q.opcions.includes(q.resposta))).toBe(true)

    const { dades: seg } = await crida(a, 'llista_preguntes', { tema_id: ids.expedient, apartat: 3, limit: 5, offset: 5 })
    expect(seg.preguntes[0].id).not.toBe(ap3.preguntes[0].id)

    const { dades: polo } = await crida(a, 'llista_preguntes', { tema_id: ids.expedient, text: 'marco polo' })
    expect(polo.total).toBeGreaterThan(0)
    expect(polo.preguntes.every((q) => JSON.stringify(q).toLowerCase().includes('marco polo'))).toBe(true)

    const massa = await a.callTool({ name: 'llista_preguntes', arguments: { tema_id: ids.expedient, limit: 500 } })
    expect(massa.isError).toBe(true)
    await a.close()
  })

  it('cataleg_tipus: grupos, formato de banco y parámetros; se puede buscar', async () => {
    const a = await connectar(admin)
    const { dades: tot } = await crida(a, 'cataleg_tipus')
    expect(tot.grups.flatMap((g) => g.tipus).length).toBe(119)
    const { dades: fr } = await crida(a, 'cataleg_tipus', { cerca: 'fraccions' })
    expect(fr.grups.map((g) => g.grup)).toEqual(['Fraccions'])
    expect(fr.grups[0].tipus.find((t) => t.id === 'fraccio-suma').params.denominadorMax).toMatchObject({ tipus: 'enter' })
    const { dades: test } = await crida(a, 'cataleg_tipus', { cerca: 'medi-test' })
    expect(test.grups[0].tipus[0].banc).toMatchObject({ format: 'opcio_multiple' })
    await a.close()
  })

  it('historial de un tema: los cambios de su banco y sus preguntas, con el autor', async () => {
    const { actualizarBanco } = await import('../src/db/modos.js')
    const { rows } = await pool.query('SELECT banco_id::int AS b, (SELECT apartats FROM bancos WHERE id = banco_id) AS ap FROM modos WHERE id = $1', [ids.expedient])
    await actualizarBanco(rows[0].b, { apartats: rows[0].ap }, { autor: 'script-test' })

    const p = await connectar(profe)
    const { dades } = await crida(p, 'historial', { tema_id: ids.expedient, limit: 1 })
    expect(dades[0]).toMatchObject({ autor: 'script-test', entitat: 'banco', accio: 'edita' })
    await p.close()
  })

  it('el token apunta su último uso y GET /mcp no se admite (sin estado)', async () => {
    const { rows } = await pool.query("SELECT ultim_us FROM tokens_agent WHERE nom = 'Profe Medi'")
    expect(rows[0].ultim_us).not.toBeNull()
    const res = await fetch(`${base}/mcp`, { headers: { Authorization: `Bearer ${admin}` } })
    expect(res.status).toBe(405)
  })
})
