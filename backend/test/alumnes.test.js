import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import { prepararEntorno } from './preparar.js'
import { validarAlies, normalizarAlies, generarPin, hashPin, pinCorrecto } from '../src/validacion/alies.js'
import { MAX_FALLOS } from '../src/auth/limitador.js'

describe('àlies y PIN (funciones)', () => {
  it('normaliza: sin mayúsculas, acentos ni espacios de más', () => {
    expect(normalizarAlies('  NÍL   Màster ')).toBe('nil master')
  })

  it('valida longitud y caracteres', () => {
    expect(validarAlies('  Nil   Màster ').alies).toBe('Nil Màster')
    expect(validarAlies('N').error).toMatch(/almenys/)
    expect(validarAlies('x'.repeat(21)).error).toMatch(/màxim/)
    expect(validarAlies('Nil<script>').error).toMatch(/només/)
    expect(validarAlies(undefined).error).toBeTruthy()
  })

  it('PIN de 4 cifras, guardado con sal (dos hashes del mismo PIN son distintos)', () => {
    for (let i = 0; i < 50; i++) expect(generarPin()).toMatch(/^\d{4}$/)
    const a = hashPin('0042')
    expect(a).not.toBe(hashPin('0042'))
    expect(pinCorrecto('0042', a)).toBe(true)
    expect(pinCorrecto('0043', a)).toBe(false)
    expect(pinCorrecto('42', a)).toBe(false)
    expect(pinCorrecto(42, a)).toBe(false)
  })
})

describe.skipIf(!process.env.DATABASE_URL)('alumnos: /api/alumnes', () => {
  let pool, servidor, base, limitadorPin

  beforeAll(async () => {
    ;({ pool, servidor, base } = await prepararEntorno())
    ;({ limitadorPin } = await import('../src/routes/alumnes.js'))
    // Estos tests usan bloques de 30 en 6è: se fija aquí para no depender de
    // lo que tenga el contenido real en cada momento.
    await pool.query(`UPDATE cursos SET config = config || '{"bloc": 30}' WHERE slug = '6-primaria'`)
  })

  afterAll(async () => {
    servidor?.close()
    await pool?.end()
  })

  beforeEach(() => limitadorPin.reiniciar())

  // Devuelve { status, body, cookie } (cookie = "nombre=valor" si la hay).
  async function pedir(metodo, ruta, body, cookie) {
    const res = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: body && JSON.stringify(body),
    })
    const setCookie = res.headers.get('set-cookie')
    return {
      status: res.status,
      body: res.status === 204 ? null : await res.json(),
      cookie: setCookie?.split(';')[0] ?? null,
      setCookie,
    }
  }
  const idCurso = async (slug) => (await pool.query('SELECT id::int FROM cursos WHERE slug = $1', [slug])).rows[0].id

  it('comprova: un àlies nuevo no existe; no crea nada', async () => {
    const { status, body } = await pedir('POST', '/api/alumnes/comprova', { curs: '6-primaria', alies: ' Nil ' })
    expect(status).toBe(200)
    expect(body).toEqual({ alies: 'Nil', existeix: false })
    expect((await pool.query('SELECT count(*)::int AS n FROM alumnes')).rows[0].n).toBe(0)
  })

  it('crea: devuelve el PIN una vez y abre sesión con una cookie de un año para ese curso', async () => {
    const { status, body, cookie, setCookie } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Nil' })
    expect(status).toBe(201)
    expect(body.alies).toBe('Nil')
    expect(body.pin).toMatch(/^\d{4}$/)
    expect(cookie).toMatch(new RegExp(`^alumne_${await idCurso('6-primaria')}=`))
    expect(setCookie).toMatch(/HttpOnly/)
    expect(setCookie).toMatch(/SameSite=Strict/)
    expect(setCookie).toMatch(/Path=\/api\/alumnes/)
    expect(setCookie).toMatch(/Max-Age=31536000/)

    const jo = await pedir('GET', '/api/alumnes/jo?curs=6-primaria', null, cookie)
    expect(jo.body).toEqual({ alumne: { alies: 'Nil' } })
    // En la BD no está el PIN en claro
    const { rows } = await pool.query("SELECT pin_hash FROM alumnes WHERE alies = 'Nil'")
    expect(rows[0].pin_hash).not.toContain(body.pin)
  })

  it('el mismo àlies (sin mayúsculas ni acentos) ya existe: comprova lo dice y crea da 409', async () => {
    expect((await pedir('POST', '/api/alumnes/comprova', { curs: '6-primaria', alies: 'NÍL' })).body).toEqual({
      alies: 'Nil',
      existeix: true,
    })
    expect((await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'nil' })).status).toBe(409)
    // En otro curso es un àlies distinto
    expect((await pedir('POST', '/api/alumnes/comprova', { curs: '1-primaria', alies: 'Nil' })).body.existeix).toBe(false)
  })

  it('entra: con el PIN correcto abre sesión; con uno incorrecto, 401', async () => {
    const { body: creat } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Pantera' })
    const mal = await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'pantera', pin: creat.pin === '0000' ? '0001' : '0000' })
    expect(mal.status).toBe(401)
    expect(mal.body.error).toBe('pin_incorrecte')
    expect(mal.cookie).toBeNull()

    const ok = await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'pantera', pin: creat.pin })
    expect(ok.status).toBe(200)
    expect(ok.body).toEqual({ alies: 'Pantera' })
    expect((await pedir('GET', '/api/alumnes/jo?curs=6-primaria', null, ok.cookie)).body.alumne.alies).toBe('Pantera')
  })

  it(`tras ${MAX_FALLOS} PIN incorrectos el àlies se bloquea (429) aunque luego acierte`, async () => {
    const { body: creat } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Bloquejat' })
    const malo = creat.pin === '0000' ? '0001' : '0000'
    for (let i = 0; i < MAX_FALLOS; i++) {
      expect((await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'Bloquejat', pin: malo })).status).toBe(401)
    }
    const r = await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'Bloquejat', pin: creat.pin })
    expect(r.status).toBe(429)
    expect(r.body.reintentarEnSegons).toBeGreaterThan(14 * 60)
    // Otro àlies no se ve afectado
    const { body: altre } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Altre' })
    expect((await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'Altre', pin: altre.pin })).status).toBe(200)
  })

  it('un àlies inexistente: 404 al entrar', async () => {
    expect((await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'Ningú', pin: '1234' })).status).toBe(404)
  })

  it('la sesión es por curso: la de 6è no sirve en 1r, y un dispositivo puede tener las dos', async () => {
    const seis = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Germà gran' })
    const u = await pedir('POST', '/api/alumnes/crea', { curs: '1-primaria', alies: 'Germà petit' })
    expect((await pedir('GET', '/api/alumnes/jo?curs=1-primaria', null, seis.cookie)).body.alumne).toBeNull()
    const ambdues = `${seis.cookie}; ${u.cookie}`
    expect((await pedir('GET', '/api/alumnes/jo?curs=6-primaria', null, ambdues)).body.alumne.alies).toBe('Germà gran')
    expect((await pedir('GET', '/api/alumnes/jo?curs=1-primaria', null, ambdues)).body.alumne.alies).toBe('Germà petit')
  })

  it('surt: cierra la sesión de ese curso', async () => {
    const { cookie } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Surto' })
    expect((await pedir('POST', '/api/alumnes/surt', { curs: '6-primaria' }, cookie)).status).toBe(204)
    expect((await pedir('GET', '/api/alumnes/jo?curs=6-primaria', null, cookie)).body.alumne).toBeNull()
  })

  it('cursos inactivos o inexistentes: 404', async () => {
    await pool.query("UPDATE cursos SET activo = false WHERE slug = '2-primaria'")
    try {
      expect((await pedir('POST', '/api/alumnes/comprova', { curs: '2-primaria', alies: 'Nil' })).status).toBe(404)
    } finally {
      await pool.query("UPDATE cursos SET activo = true WHERE slug = '2-primaria'")
    }
    expect((await pedir('POST', '/api/alumnes/crea', { curs: 'no-existeix', alies: 'Nil' })).status).toBe(404)
    expect((await pedir('GET', '/api/alumnes/jo')).status).toBe(404)
  })

  it('àlies no válido: 400 con el mensaje', async () => {
    const r = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'N' })
    expect(r.status).toBe(400)
    expect(r.body.missatge).toMatch(/almenys/)
  })

  describe('bloques: POST /api/alumnes/blocs', () => {
    let cookie
    const bloc = (datos, c = cookie) =>
      pedir('POST', '/api/alumnes/blocs', { curs: '6-primaria', assignatura: 'matematiques', mode: 'aritmetica', ...datos }, c)

    beforeAll(async () => {
      cookie = (await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Bloquista' })).cookie
    })

    it('sin àlies no se guarda (401)', async () => {
      expect((await bloc({ puntos: 300, aciertos: 30, preguntas: 30 }, null)).status).toBe(401)
    })

    it('el primer bloque es récord; uno peor no; uno mejor sí', async () => {
      const primero = await bloc({ puntos: 240, aciertos: 20, preguntas: 30 })
      expect(primero.status).toBe(201)
      expect(primero.body).toEqual({ nouRecord: true, compta: true, millor: { puntos: 240, aciertos: 20, preguntas: 30, blocs: 1 } })
      expect((await bloc({ puntos: 200, aciertos: 18, preguntas: 30 })).body).toEqual({
        nouRecord: false,
        compta: true,
        millor: { puntos: 240, aciertos: 20, preguntas: 30, blocs: 2 },
      })
      // Con menos de la mitad de aciertos se guarda, pero no cuenta para el ranking ni para los blocs fets
      expect((await bloc({ puntos: 50, aciertos: 14, preguntas: 30 })).body).toMatchObject({ compta: false, millor: { blocs: 2 } })
      expect((await bloc({ puntos: 240, aciertos: 21, preguntas: 30 })).body.nouRecord).toBe(false)
      expect((await bloc({ puntos: 330, aciertos: 26, preguntas: 30 })).body.nouRecord).toBe(true)
    })

    it('el tamaño tiene que ser el del bloque (30 en 6è; el del modo si tiene uno propio)', async () => {
      expect((await bloc({ puntos: 100, aciertos: 10, preguntas: 10 })).status).toBe(400)
      await pool.query("UPDATE modos SET bloc = 10 WHERE slug = 'aritmetica'")
      try {
        expect((await bloc({ puntos: 100, aciertos: 10, preguntas: 10 })).status).toBe(201)
      } finally {
        await pool.query("UPDATE modos SET bloc = NULL WHERE slug = 'aritmetica'")
      }
    })

    it('rechaza resultados imposibles', async () => {
      for (const datos of [
        { puntos: 100, aciertos: 31, preguntas: 30 },
        { puntos: 601, aciertos: 30, preguntas: 30 },
        { puntos: -1, aciertos: 0, preguntas: 30 },
        { puntos: 50, aciertos: 0, preguntas: 30 },
        { puntos: '100', aciertos: 10, preguntas: 30 },
      ]) {
        expect((await bloc(datos)).status).toBe(400)
      }
    })

    it('modo inexistente o inactivo: 404', async () => {
      expect((await bloc({ mode: 'no-existeix', puntos: 0, aciertos: 0, preguntas: 30 })).status).toBe(404)
      await pool.query("UPDATE modos SET activo = false WHERE slug = 'aritmetica'")
      try {
        expect((await bloc({ puntos: 0, aciertos: 0, preguntas: 30 })).status).toBe(404)
      } finally {
        await pool.query("UPDATE modos SET activo = true WHERE slug = 'aritmetica'")
      }
    })

    it('los récords son de cada alumno: el de otro no cuenta', async () => {
      const altre = (await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Altre bloquista' })).cookie
      expect((await bloc({ puntos: 10, aciertos: 1, preguntas: 30 }, altre)).body.nouRecord).toBe(true)
    })

    it('1r usa su propio tamaño de bloque (config del curso)', async () => {
      const petit = (await pedir('POST', '/api/alumnes/crea', { curs: '1-primaria', alies: 'Petit bloquista' })).cookie
      const r = await pedir(
        'POST',
        '/api/alumnes/blocs',
        { curs: '1-primaria', assignatura: 'matematiques', mode: 'sumes', puntos: 100, aciertos: 10, preguntas: 10 },
        petit,
      )
      expect(r.status).toBe(201)
    })
  })

  describe('récords: /api/alumnes/records y /records-curs', () => {
    // Bloques en "Estimacions" de 6è (30 preguntas por bloque), que no usa ningún otro test.
    const bloc = (cookie, puntos, aciertos) =>
      pedir('POST', '/api/alumnes/blocs', { curs: '6-primaria', assignatura: 'matematiques', mode: 'estimacions', puntos, aciertos, preguntas: 30 }, cookie)
    const nou = async (alies) => (await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies })).cookie
    let ana, biel, carla, dani

    beforeAll(async () => {
      ana = await nou('Ana')
      biel = await nou('Biel')
      carla = await nou('Carla')
      dani = await nou('Dani')
      await bloc(ana, 300, 20)
      await bloc(ana, 200, 15) // justo la mitad de aciertos: cuenta
      await bloc(biel, 300, 22)
      await bloc(biel, 200, 16) // misma suma que Ana (500), con el mismo mejor bloque, pero más aciertos
      await bloc(carla, 400, 25)
      await bloc(carla, 500, 14) // menos de la mitad de aciertos: no cuenta para el curso
      for (const p of [100, 90, 80, 70]) await bloc(dani, p, 20) // solo suman los 3 mejores: 270
    })

    it('records: el mejor bloque del alumno identificado, con sus blocs fets y la suma; sin àlies, vacío', async () => {
      const { body } = await pedir('GET', '/api/alumnes/records?curs=6-primaria', null, ana)
      expect(body.records['matematiques/estimacions']).toEqual({ puntos: 300, aciertos: 20, preguntas: 30, blocs: 2, suma: 500 })
      // El récord personal es el mejor bloque aunque no cuente; blocs y suma, solo los válidos
      const deCarla = (await pedir('GET', '/api/alumnes/records?curs=6-primaria', null, carla)).body.records
      expect(deCarla['matematiques/estimacions']).toEqual({ puntos: 500, aciertos: 14, preguntas: 30, blocs: 1, suma: 400 })
      expect((await pedir('GET', '/api/alumnes/records?curs=6-primaria')).body).toEqual({ records: {} })
    })

    it('records-curs: por la suma de los 3 mejores bloques válidos; desempata el mejor bloque y los aciertos', async () => {
      const { status, body } = await pedir('GET', '/api/alumnes/records-curs?curs=6-primaria')
      expect(status).toBe(200)
      expect(body.records['matematiques/estimacions']).toEqual([
        { posicio: 1, alies: 'Biel', puntos: 500, millor: 300, aciertos: 22, preguntas: 30, blocs: 2 },
        { posicio: 2, alies: 'Ana', puntos: 500, millor: 300, aciertos: 20, preguntas: 30, blocs: 2 },
        { posicio: 3, alies: 'Carla', puntos: 400, millor: 400, aciertos: 25, preguntas: 30, blocs: 1 },
        { posicio: 4, alies: 'Dani', puntos: 270, millor: 100, aciertos: 20, preguntas: 30, blocs: 4 },
      ])
    })

    it('máximo 10 por modo', async () => {
      for (let i = 0; i < 11; i++) await bloc(await nou(`Massiu ${i}`), 500 + i, 25)
      const { body } = await pedir('GET', '/api/alumnes/records-curs?curs=6-primaria')
      const llista = body.records['matematiques/estimacions']
      expect(llista).toHaveLength(10)
      expect(llista[0]).toMatchObject({ posicio: 1, alies: 'Massiu 10', puntos: 510 })
    })

    it('un modo inactivo no sale; un àlies borrado tampoco', async () => {
      await pool.query("UPDATE modos SET activo = false WHERE slug = 'estimacions'")
      try {
        expect((await pedir('GET', '/api/alumnes/records-curs?curs=6-primaria')).body.records['matematiques/estimacions']).toBeUndefined()
      } finally {
        await pool.query("UPDATE modos SET activo = true WHERE slug = 'estimacions'")
      }
      await pool.query("DELETE FROM alumnes WHERE alies = 'Massiu 10'")
      const { body } = await pedir('GET', '/api/alumnes/records-curs?curs=6-primaria')
      expect(body.records['matematiques/estimacions'].map((r) => r.alies)).not.toContain('Massiu 10')
    })

    it('si el curso desactiva los récords del curso: 404 (los personales siguen)', async () => {
      await pool.query("UPDATE cursos SET config = config || '{\"recordsCurs\": false}' WHERE slug = '6-primaria'")
      try {
        const r = await pedir('GET', '/api/alumnes/records-curs?curs=6-primaria')
        expect(r.status).toBe(404)
        expect(r.body.error).toBe('records_desactivats')
        expect((await pedir('GET', '/api/alumnes/records?curs=6-primaria', null, ana)).body.records['matematiques/estimacions']).toBeTruthy()
      } finally {
        await pool.query("UPDATE cursos SET config = config || '{\"recordsCurs\": true}' WHERE slug = '6-primaria'")
      }
    })
  })

  describe('niveles de un modo: árbol público, bloques y récords', () => {
    // "Successions" de 6è con niveles 2 (abierto) y 3 (cerrado); ningún otro
    // test guarda bloques en él.
    const bloc = (cookie, puntos, nivell) =>
      pedir(
        'POST',
        '/api/alumnes/blocs',
        { curs: '6-primaria', assignatura: 'matematiques', mode: 'successions', puntos, aciertos: 20, preguntas: 30, ...(nivell ? { nivell } : {}) },
        cookie,
      )
    let cookie
    let originals

    beforeAll(async () => {
      // Se guardan los niveles que tenga en el contenido para dejarlos igual al acabar
      originals = (await pool.query(`SELECT nivells FROM modos WHERE slug = 'successions'`)).rows[0].nivells
      await pool.query(
        `UPDATE modos SET nivells = $1 WHERE slug = 'successions'`,
        [JSON.stringify([
          { operaciones: ['sucesion'], params: { sucesion: { pasMin: 10, pasMax: 50 } }, obert: true },
          { operaciones: ['sucesion'], params: {}, obert: false },
        ])],
      )
      cookie = (await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Nivellista' })).cookie
    })
    afterAll(async () => {
      await pool.query(`UPDATE modos SET nivells = $1 WHERE slug = 'successions'`, [JSON.stringify(originals)])
    })

    it('el árbol público solo trae los niveles abiertos, numerados y sin "obert"', async () => {
      const { body } = await pedir('GET', '/api/cursos/6-primaria')
      const modo = body.asignaturas.find((a) => a.id === 'matematiques').modos.find((m) => m.id === 'successions')
      expect(modo.nivells).toEqual([{ nivell: 2, operaciones: ['sucesion'], params: { sucesion: { pasMin: 10, pasMax: 50 } } }])
      // Un modo sin niveles (los de problemas no tienen) trae la lista vacía
      const altre = body.asignaturas.find((a) => a.id === 'matematiques').modos.find((m) => m.id === 'problemes')
      expect(altre.nivells).toEqual([])
    })

    it('bloques: nivel 1 (por defecto) y nivel abierto sí; cerrado o inexistente, 404', async () => {
      expect((await bloc(cookie, 100)).status).toBe(201)
      expect((await bloc(cookie, 50, 2)).status).toBe(201)
      expect((await bloc(cookie, 50, 3)).body.error).toBe('nivell_no_trobat')
      expect((await bloc(cookie, 50, 4)).status).toBe(404)
      expect((await bloc(cookie, 50, '2')).status).toBe(404)
    })

    it('cada nivel tiene su récord: uno de 50 en el nivel 2 es récord aunque en el 1 haya 100', async () => {
      const r = await bloc(cookie, 60, 2)
      expect(r.body).toEqual({ nouRecord: true, compta: true, millor: { puntos: 60, aciertos: 20, preguntas: 30, blocs: 2 } })
      const { body } = await pedir('GET', '/api/alumnes/records?curs=6-primaria', null, cookie)
      expect(body.records['matematiques/successions']).toEqual({ puntos: 100, aciertos: 20, preguntas: 30, blocs: 1, suma: 100 })
      expect(body.records['matematiques/successions/2']).toEqual({ puntos: 60, aciertos: 20, preguntas: 30, blocs: 2, suma: 110 })
      const curs = await pedir('GET', '/api/alumnes/records-curs?curs=6-primaria')
      expect(curs.body.records['matematiques/successions/2']).toEqual([
        { posicio: 1, alies: 'Nivellista', puntos: 110, millor: 60, aciertos: 20, preguntas: 30, blocs: 2 },
      ])
    })
  })

  describe('Per repassar: /api/alumnes/fallos', () => {
    let cookie
    const llista = async (c = cookie) => (await pedir('GET', '/api/alumnes/fallos?curs=6-primaria', null, c)).body.fallos
    const apunta = (datos, c = cookie) => pedir('POST', '/api/alumnes/fallos', { curs: '6-primaria', ...datos }, c)

    beforeAll(async () => {
      cookie = (await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Repassador' })).cookie
    })

    it('sin àlies: 401 al leer, apuntar o vaciar', async () => {
      expect((await pedir('GET', '/api/alumnes/fallos?curs=6-primaria')).status).toBe(401)
      expect((await apunta({ tipo: 'vocabulario', enunciado: 'A', respuesta: 'b' }, null)).status).toBe(401)
      expect((await pedir('DELETE', '/api/alumnes/fallos?curs=6-primaria')).status).toBe(401)
    })

    it('apuntar el mismo fallo suma veces; la lista va de más a menos veces', async () => {
      expect((await apunta({ tipo: 'vocabulario', enunciado: 'HOUSE', respuesta: 'casa' })).status).toBe(204)
      await apunta({ tipo: 'vocabulario', enunciado: 'TREE', respuesta: 'arbre' })
      await apunta({ tipo: 'vocabulario', enunciado: 'TREE', respuesta: 'arbre' })
      await apunta({ tipo: 'hora', enunciado: 'Les 9:15', respuesta: '9:15' })
      expect(await llista()).toEqual([
        { tipo: 'vocabulario', enunciado: 'TREE', respuesta: 'arbre', veces: 2 },
        expect.objectContaining({ veces: 1 }),
        expect.objectContaining({ veces: 1 }),
      ])
    })

    it('rechaza fallos no válidos', async () => {
      for (const datos of [{ tipo: 'Vocabulario!', enunciado: 'A', respuesta: 'b' }, { tipo: 'hora', enunciado: '', respuesta: 'b' }, { tipo: 'hora', enunciado: 'A' }]) {
        expect((await apunta(datos)).status).toBe(400)
      }
    })

    it('importar (los que guardaba el navegador): suma las veces y descarta los no válidos', async () => {
      const r = await pedir('POST', '/api/alumnes/fallos/importa', {
        curs: '6-primaria',
        fallos: [
          { tipo: 'vocabulario', enunciado: 'HOUSE', respuesta: 'casa', veces: 3 },
          { tipo: 'gramatica', enunciado: 'There ___ a cat.', respuesta: 'is', veces: 1 },
          { tipo: 'malament', enunciado: '', respuesta: 'x', veces: 1 },
        ],
      }, cookie)
      expect(r.body).toEqual({ importats: 2 })
      const fallos = await llista()
      expect(fallos[0]).toEqual({ tipo: 'vocabulario', enunciado: 'HOUSE', respuesta: 'casa', veces: 4 })
      expect(fallos.map((f) => f.enunciado)).toContain('There ___ a cat.')
      const massa = Array.from({ length: 501 }, (_, i) => ({ tipo: 'hora', enunciado: `x${i}`, respuesta: 'y' }))
      expect((await pedir('POST', '/api/alumnes/fallos/importa', { curs: '6-primaria', fallos: massa }, cookie)).status).toBe(400)
    })

    it('cada àlies tiene su lista; vaciar solo borra la propia', async () => {
      const altre = (await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Altre repassador' })).cookie
      expect(await llista(altre)).toEqual([])
      await apunta({ tipo: 'hora', enunciado: 'Les 3:00', respuesta: '3:00' }, altre)
      expect((await pedir('DELETE', '/api/alumnes/fallos?curs=6-primaria', null, cookie)).status).toBe(204)
      expect(await llista()).toEqual([])
      expect(await llista(altre)).toHaveLength(1)
    })
  })

  describe('consola: àlies del curso (con sesión de profesor)', () => {
    let profe
    beforeAll(async () => {
      const { reiniciarLimitador } = await import('../src/auth/limitador.js')
      reiniciarLimitador()
      profe = (await pedir('POST', '/api/admin/login', { password: process.env.TEACHER_PASSWD })).cookie
    })

    it('sin sesión de profesor no se puede ver ni tocar', async () => {
      const id = await idCurso('6-primaria')
      expect((await pedir('GET', `/api/admin/cursos/${id}/alumnes`)).status).toBe(401)
      expect((await pedir('POST', '/api/admin/alumnes/1/pin')).status).toBe(401)
    })

    it('lista los àlies del curso, sin PIN', async () => {
      const { status, body } = await pedir('GET', `/api/admin/cursos/${await idCurso('6-primaria')}/alumnes`, null, profe)
      expect(status).toBe(200)
      expect(body.map((a) => a.alies)).toContain('Nil')
      expect(Object.keys(body[0]).sort()).toEqual(['alies', 'creatEn', 'id', 'ultimAcces'])
    })

    it('renombrar (sin repetir dentro del curso)', async () => {
      const { body: a } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Lleig' })
      const id = (await pool.query("SELECT id::int FROM alumnes WHERE alies = 'Lleig'")).rows[0].id
      expect((await pedir('PATCH', `/api/admin/alumnes/${id}`, { alies: 'Net' }, profe)).body.alies).toBe('Net')
      const rep = await pedir('PATCH', `/api/admin/alumnes/${id}`, { alies: 'NIL' }, profe)
      expect(rep.status).toBe(400)
      expect(rep.body.camps.alies).toMatch(/Ja hi ha/)
      expect(a.pin).toBeTruthy()
    })

    it('PIN nuevo: el viejo deja de servir y se cierran sus sesiones', async () => {
      const { body: creat, cookie } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Oblidadís' })
      const id = (await pool.query("SELECT id::int FROM alumnes WHERE alies = 'Oblidadís'")).rows[0].id
      const { body } = await pedir('POST', `/api/admin/alumnes/${id}/pin`, null, profe)
      expect(body.pin).toMatch(/^\d{4}$/)
      expect((await pedir('GET', '/api/alumnes/jo?curs=6-primaria', null, cookie)).body.alumne).toBeNull()
      if (body.pin !== creat.pin) {
        expect((await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'Oblidadís', pin: creat.pin })).status).toBe(401)
      }
      expect((await pedir('POST', '/api/alumnes/entra', { curs: '6-primaria', alies: 'Oblidadís', pin: body.pin })).status).toBe(200)
    })

    it('borrar un àlies (y con él, sus sesiones)', async () => {
      const { cookie } = await pedir('POST', '/api/alumnes/crea', { curs: '6-primaria', alies: 'Esborrable' })
      const id = (await pool.query("SELECT id::int FROM alumnes WHERE alies = 'Esborrable'")).rows[0].id
      expect((await pedir('DELETE', `/api/admin/alumnes/${id}`, null, profe)).status).toBe(204)
      expect((await pedir('GET', '/api/alumnes/jo?curs=6-primaria', null, cookie)).body.alumne).toBeNull()
      expect((await pedir('DELETE', `/api/admin/alumnes/${id}`, null, profe)).status).toBe(404)
    })
  })
})
