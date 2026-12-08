import { test, expect } from '@playwright/test'
import { PASSWORD_E2E as PASSWORD } from './entorno.js'

// Consola nueva (por temas), C2a: secciones, selector de curso y la lista de
// temas por asignatura. Convive con la antigua.
test.describe('Consola nova: Contingut', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'solo contra el entorno e2e local')

  async function entrar(page) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    await page.getByRole('link', { name: 'Consola nova' }).click()
    await expect(page.getByRole('navigation', { name: 'Seccions de la consola' })).toBeVisible()
  }

  // Las opciones llevan el icono del curso delante
  async function triaCurs(page, nom) {
    const valor = await page.getByLabel('Curs').getByRole('option', { name: nom }).getAttribute('value')
    await page.getByLabel('Curs').selectOption(valor)
  }

  test('desde la antigua se vuelve a la nueva, se elige curso y se recuerda', async ({ page }) => {
    await entrar(page)
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+$/)
    await triaCurs(page, /6è de primària/)
    const contingut = page.getByRole('region', { name: 'Contingut de 6è de primària' })
    await expect(contingut.getByRole('button', { name: /Matemàtiques/ })).toBeVisible()

    await page.goto('/profesorat/c')
    await expect(page.getByLabel('Curs')).toHaveValue(/\d+/)
    await expect(page.getByRole('region', { name: 'Contingut de 6è de primària' })).toBeVisible()

    // Y de vuelta a la antigua
    await page.getByRole('link', { name: 'Consola antiga' }).click()
    await expect(page).toHaveURL(/\/profesorat\/consola$/)
  })

  test('asignaturas plegables con sus temas: estado, preguntas o generado, niveles', async ({ page }) => {
    await entrar(page)
    await triaCurs(page, /6è de primària/)
    const contingut = page.getByRole('region', { name: 'Contingut de 6è de primària' })
    const medi = contingut.getByRole('button', { name: /Medi/ })
    await expect(medi).toHaveAttribute('aria-expanded', 'false')
    await expect(contingut.getByRole('link', { name: /Expedient 1492/ })).toHaveCount(0)

    await medi.click()
    await expect(medi).toHaveAttribute('aria-expanded', 'true')
    const exp = contingut.getByRole('link', { name: /Expedient 1492/ })
    await expect(exp).toContainText('publicat')
    await expect(exp).toContainText(/\d+ preguntes/)
    await expect(exp).toContainText('nivells 1·2·3')

    // Se recuerda abierta
    await page.reload()
    await expect(contingut.getByRole('link', { name: /Expedient 1492/ })).toBeVisible()

    // Un tema generado (sin banco)
    await contingut.getByRole('button', { name: /Matemàtiques/ }).click()
    await expect(contingut.getByRole('link', { name: /Potències/ })).toContainText('generat')

    // Las asignaturas inactivas salen marcadas
    await expect(contingut.getByRole('button', { name: /Reptes/ })).toContainText('no publicada')

    // El tema se abre en su ficha, dentro de la consola nueva
    await exp.click()
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+\/tema\/\d+$/)
    await expect(page.getByRole('heading', { name: /Expedient 1492/ })).toBeVisible()
  })

  test('Alumnes es una sección de la nueva; al cambiar de curso se queda en Alumnes', async ({ page }) => {
    await entrar(page)
    await triaCurs(page, /6è de primària/)
    const seccions = page.getByRole('navigation', { name: 'Seccions de la consola' })
    await seccions.getByRole('link', { name: 'Alumnes' }).click()
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+\/alumnes$/)
    await expect(page.getByRole('region', { name: 'Àlies dels alumnes' })).toBeVisible()
    await expect(seccions.getByRole('link', { name: 'Alumnes' })).toHaveClass(/active/)
    await expect(seccions.getByRole('link', { name: 'Contingut' })).not.toHaveClass(/active/)

    await triaCurs(page, /1r de primària/)
    await expect(page.getByRole('region', { name: 'Alumnes de 1r de primària' })).toBeVisible()
    await seccions.getByRole('link', { name: 'Contingut' }).click()
    await expect(page.getByRole('region', { name: 'Contingut de 1r de primària' })).toBeVisible()
  })

  test('asignaturas: crear, editar, ordenar los temas y borrar', async ({ page }) => {
    const NOM = `Assignatura C5 ${Date.now()}`
    await entrar(page)
    await triaCurs(page, /6è de primària/)
    const contingut = page.getByRole('region', { name: 'Contingut de 6è de primària' })

    // Crear: se abre sola, sin temas
    await contingut.getByRole('button', { name: '+ Nova assignatura' }).click()
    await contingut.getByLabel('Nom', { exact: true }).fill(NOM)
    await contingut.getByLabel('Icona').fill('🧪')
    await contingut.getByRole('button', { name: 'Crea', exact: true }).click()
    const capcalera = contingut.getByRole('button', { name: new RegExp(NOM) })
    await expect(capcalera).toHaveAttribute('aria-expanded', 'true')
    await expect(capcalera).toContainText('no publicada')
    // (el locator de "has" se busca dentro de cada bloque)
    const bloc = contingut.locator('.assignatura-temes', { has: page.getByRole('button', { name: new RegExp(NOM) }) })
    await expect(bloc).toContainText('Encara no hi ha cap tema.')

    // Editar: el nombre y "Actiu"
    await bloc.getByRole('button', { name: 'Edita l’assignatura' }).click()
    await bloc.getByLabel('Nom', { exact: true }).fill(`${NOM} bis`)
    await bloc.getByLabel('Actiu (visible per als alumnes)').check()
    await bloc.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(bloc.getByRole('status')).toHaveText('Desat.')
    await expect(capcalera).toContainText(`${NOM} bis`)
    await expect(capcalera).not.toContainText('no publicada')
    // Es la última: no puede bajar
    await expect(bloc.getByRole('button', { name: '↓ Baixa' })).toBeDisabled()
    await bloc.getByRole('button', { name: '↑ Puja' }).click()
    await expect(contingut.locator('.assignatura-temes').last()).not.toContainText(`${NOM} bis`)
    await expect(bloc.getByRole('button', { name: '↓ Baixa' })).toBeEnabled()

    // Dos temas para ordenar (generados, desde el asistente)
    for (const nom of ['Primer', 'Segon']) {
      await bloc.getByRole('link', { name: '+ Nou tema' }).click()
      await page.getByLabel('Nom del tema').fill(nom)
      await page.getByText('Exercicis que es generen sols', { exact: true }).click()
      await page.getByRole('button', { name: '+ Afegeix un tipus' }).click()
      await page.getByRole('searchbox').fill('sumes')
      await page.getByRole('button', { name: 'Afegeix Sumes' }).click()
      await page.getByRole('button', { name: "Crea l'esborrany" }).click()
      await expect(page.getByRole('heading', { name: new RegExp(nom) })).toBeVisible()
      await page.getByRole('link', { name: '← Contingut' }).click()
    }
    const temes = bloc.locator('.llista-temes .tema-nom')
    await expect(temes).toHaveText(['Primer', 'Segon'])
    await bloc.getByRole('button', { name: 'Ordena' }).click()
    await expect(bloc.getByRole('button', { name: 'Puja «Primer»' })).toBeDisabled()
    await bloc.getByRole('button', { name: 'Baixa «Primer»' }).click()
    await expect(temes).toHaveText(['Segon', 'Primer'])
    await bloc.getByRole('button', { name: 'Fet' }).click()
    await expect(bloc.getByRole('button', { name: 'Baixa «Primer»' })).toHaveCount(0)

    // Con temas no se puede borrar; sin ellos, sí
    await bloc.getByRole('button', { name: 'Edita l’assignatura' }).click()
    await expect(bloc.getByRole('button', { name: 'Esborra l’assignatura' })).toBeDisabled()
    for (const nom of ['Primer', 'Segon']) {
      await bloc.getByRole('link', { name: new RegExp(nom) }).click()
      await page.getByRole('navigation', { name: 'Pestanyes del tema' }).getByRole('link', { name: 'Avançat' }).click()
      await page.getByRole('button', { name: 'Esborra el tema' }).click()
      await page.getByRole('button', { name: 'Sí, esborra' }).click()
      await expect(page.getByRole('region', { name: 'Contingut de 6è de primària' })).toBeVisible()
    }
    await bloc.getByRole('button', { name: 'Edita l’assignatura' }).click()
    await bloc.getByRole('button', { name: 'Esborra l’assignatura' }).click()
    await bloc.getByRole('button', { name: 'Sí, esborra' }).click()
    await expect(contingut.getByRole('button', { name: new RegExp(NOM) })).toHaveCount(0)
  })
})

// C2b: ficha del tema (Resum, Preguntes, publicar). Sobre un tema propio
// (creado aquí, sin publicar) para no tocar los que usan otros tests.
test.describe('Consola nova: fitxa del tema', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'solo contra el entorno e2e local')
  test.describe.configure({ mode: 'serial' })

  const sufix = Date.now()
  const NOM = `Tema C2b ${sufix}`

  async function entrar(page) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
  }

  async function obrirTema(page) {
    await entrar(page)
    await page.goto('/profesorat/c')
    const valor = await page.getByLabel('Curs').getByRole('option', { name: /6è de primària/ }).getAttribute('value')
    await page.getByLabel('Curs').selectOption(valor)
    const contingut = page.getByRole('region', { name: 'Contingut de 6è de primària' })
    const medi = contingut.getByRole('button', { name: /Medi/ })
    if ((await medi.getAttribute('aria-expanded')) === 'false') await medi.click()
    await contingut.locator('.llista-temes').getByRole('link', { name: new RegExp(NOM) }).click()
    await expect(page.getByRole('heading', { name: new RegExp(NOM) })).toBeVisible()
    return page.locator('.fitxa-tema')
  }

  test('preparar: tema sin publicar con dos apartados, dos preguntas y un borrador de un agente', async ({ page }) => {
    await entrar(page)
    const api = page.request
    const contingut = await (await api.get('/api/admin/contingut')).json()
    const medi = contingut.cursos.find((c) => c.slug === '6-primaria').asignaturas.find((a) => a.slug === 'medi')
    const banc = await (
      await api.post('/api/admin/bancs', {
        data: { slug: `e2e-c2b-${sufix}`, nombre: `Banc C2b ${sufix}`, formato: 'opcio_multiple', apartats: [{ num: 1, nom: 'Ossos' }, { num: 2, nom: 'Músculs' }] },
      })
    ).json()
    const mode = await api.post(`/api/admin/assignatures/${medi.id}/modes`, {
      data: { nombre: NOM, slug: `tema-c2b-${sufix}`, color: '#2e7d32', operaciones: ['medi-test'], bancoId: banc.id, activo: false },
    })
    expect(mode.status()).toBe(201)
    for (const [tema, enunciado, respuesta, opciones] of [
      [1, 'Quants ossos té el cos?', '206', ['206', '100', '50']],
      [2, 'Quin múscul bomba la sang?', 'El cor', ['El cor', 'El bíceps']],
    ]) {
      await api.post(`/api/admin/bancs/${banc.id}/preguntes`, { data: { tema, enunciado, respuesta, opciones } })
    }
    // El borrador, como lo haría un agente: token de la consola y herramienta MCP
    const { token } = await (await api.post('/api/admin/tokens', { data: { nom: `E2E C2b ${sufix}`, rol: 'admin' } })).json()
    const temaId = (await mode.json()).id
    const mcp = await api.post('/mcp', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json, text/event-stream' },
      data: {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'crea_preguntes',
          arguments: { tema_id: temaId, preguntes: [{ enunciat: "Com es diu l'os de la cuixa?", resposta: 'Fèmur', opcions: ['Fèmur', 'Húmer'], apartat: 1 }] },
        },
      },
    })
    expect(JSON.stringify(await mcp.json())).toContain('esborrany')
  })

  test('Resum: estado, borradores, editar la descripción y enlace para los alumnos', async ({ page }) => {
    const fitxa = await obrirTema(page)
    await expect(fitxa.locator('.capcalera-tema')).toContainText('no publicat')
    await expect(fitxa.getByText('2 preguntes actives de 3 en 2 apartats')).toBeVisible()
    await expect(fitxa.getByRole('link', { name: '1 esborrany per publicar' })).toBeVisible()

    await fitxa.getByLabel('Descripció per als alumnes').fill('El cos humà: ossos i músculs')
    await fitxa.getByRole('button', { name: 'Desa' }).click()
    await expect(fitxa.getByRole('status')).toHaveText('Desat.')
    await page.reload()
    await expect(fitxa.getByLabel('Descripció per als alumnes')).toHaveValue('El cos humà: ossos i músculs')
    await expect(fitxa.getByText(`/6-primaria/medi/tema-c2b-${sufix}`)).toBeVisible()
  })

  test('Preguntes: por apartado, filtros, editar una pregunta y el borrador resaltado', async ({ page }) => {
    const fitxa = await obrirTema(page)
    await fitxa.getByRole('link', { name: 'Preguntes (3)' }).click()
    const ossos = fitxa.getByRole('region', { name: '1 · Ossos' })
    await expect(ossos.getByRole('button', { name: /1 · Ossos/ })).toHaveAttribute('aria-expanded', 'false')
    await ossos.getByRole('button', { name: /1 · Ossos/ }).click()
    await expect(ossos.locator('.pregunta-item')).toHaveCount(2)
    await expect(ossos.locator('.es-esborrany')).toContainText("Com es diu l'os de la cuixa?")

    // Filtro por estado: solo el borrador
    await fitxa.getByLabel('Filtra per estat').selectOption('esborranys')
    await expect(fitxa.locator('.pregunta-item')).toHaveCount(1)
    await fitxa.getByLabel('Filtra per estat').selectOption('totes')
    // Búsqueda sin acentos
    await fitxa.getByRole('searchbox', { name: 'Cerca' }).fill('MUSCUL')
    await expect(fitxa.locator('.pregunta-item')).toHaveCount(1)
    await fitxa.getByRole('searchbox', { name: 'Cerca' }).fill('')

    // Editar una pregunta
    const item = fitxa.locator('.pregunta-item', { hasText: 'Quants ossos té el cos?' })
    await item.getByRole('button', { name: 'Edita' }).click()
    await fitxa.getByLabel('Enunciat').fill('Quants ossos té el cos humà adult?')
    await fitxa.getByRole('button', { name: 'Desa', exact: true }).first().click()
    await expect(fitxa.locator('.pregunta-item', { hasText: 'Quants ossos té el cos humà adult?' })).toBeVisible()
  })

  test('publicar el tema (con su borrador) y despublicarlo; los alumnos lo ven o no', async ({ page }) => {
    const fitxa = await obrirTema(page)
    const publics = async () => {
      const curs = await (await page.request.get('/api/cursos/6-primaria')).json()
      return curs.asignaturas.find((a) => a.id === 'medi').modos.map((m) => m.id)
    }
    expect(await publics()).not.toContain(`tema-c2b-${sufix}`)

    await fitxa.getByRole('button', { name: 'Publica', exact: true }).click()
    await expect(fitxa.getByText("Els alumnes el veuran, i també l'esborrany. Segur?")).toBeVisible()
    await fitxa.getByRole('button', { name: 'Sí, publica' }).click()
    await expect(fitxa.locator('.capcalera-tema h2')).toContainText('publicat')
    await expect(fitxa.locator('.capcalera-tema h2')).not.toContainText('no publicat')
    await expect(fitxa.getByText('3 preguntes actives en 2 apartats')).toBeVisible()
    expect(await publics()).toContain(`tema-c2b-${sufix}`)

    await fitxa.getByRole('button', { name: 'Despublica' }).click()
    await fitxa.getByRole('button', { name: 'Sí, despublica' }).click()
    await expect(fitxa.locator('.capcalera-tema h2')).toContainText('no publicat')
    expect(await publics()).not.toContain(`tema-c2b-${sufix}`)
  })

  test('Historial: los cambios en catalán, con quién; "Desfés" vuelve atrás el último', async ({ page }) => {
    const fitxa = await obrirTema(page)
    await fitxa.getByRole('link', { name: 'Historial' }).click()
    const canvis = fitxa.locator('.llista-canvis > li')
    // El último: despublicar (consola); más abajo, el borrador del agente
    await expect(canvis.first()).toContainText('ha despublicat el tema')
    await expect(canvis.first()).toContainText('consola')
    await expect(fitxa.locator('.llista-canvis')).toContainText(`agent (E2E C2b ${sufix})`)
    await expect(fitxa.locator('.llista-canvis')).toContainText("ha afegit la pregunta «Com es diu l'os de la cuixa?» (esborrany)")

    // Detalle de la pregunta editada
    const editada = canvis.filter({ hasText: "ha canviat l'enunciat" })
    await editada.getByText('Què ha canviat').click()
    await expect(editada.locator('ins')).toHaveText('Quants ossos té el cos humà adult?')

    // Desfer el despublicar → vuelve a estar publicado
    await canvis.first().getByRole('button', { name: 'Desfés' }).click()
    await canvis.first().getByRole('button', { name: 'Sí, desfés' }).click()
    await expect(fitxa.getByRole('status')).toHaveText('Canvi desfet.')
    await expect(canvis.first()).toContainText('ha desfet: ha despublicat el tema')
    await expect(canvis.nth(1)).toContainText('desfet')
    await expect(fitxa.locator('.capcalera-tema h2')).not.toContainText('no publicat')
    // Lo ya desfet y el propio desfés no ofrecen "Desfés"
    await expect(canvis.nth(0).getByRole('button', { name: 'Desfés' })).toHaveCount(0)
    await expect(canvis.nth(1).getByRole('button', { name: 'Desfés' })).toHaveCount(0)
  })

  test('Nivells: ejemplo, descripción, nuevo nivel cerrado con un apartado; Desa y Descarta', async ({ page }) => {
    const fitxa = await obrirTema(page)
    await fitxa.getByRole('navigation', { name: 'Pestanyes del tema' }).getByRole('link', { name: 'Nivells' }).click()
    const n1 = fitxa.getByRole('article', { name: 'Nivell 1' })
    await expect(n1).toContainText('Medi: preguntes tipus test')
    await n1.getByRole('button', { name: "Mostra'n un exemple" }).click()
    await expect(n1.getByLabel('Exemple')).toContainText('→')

    // Descarta deja todo como estaba
    await n1.getByLabel("Què inclou (ho llegeix l'alumne)").fill('Canvi que es descarta')
    await expect(fitxa.getByRole('region', { name: 'Hi ha canvis sense desar.' })).toBeVisible()
    await fitxa.getByRole('button', { name: 'Descarta' }).click()
    await expect(n1.getByLabel("Què inclou (ho llegeix l'alumne)")).toHaveValue('El cos humà: ossos i músculs')
    await expect(fitxa.getByRole('region', { name: 'Hi ha canvis sense desar.' })).toHaveCount(0)

    // Nivel 2: copia del 1, cerrado; solo el apartado 1
    await fitxa.getByRole('button', { name: '+ Afegeix el nivell 2' }).click()
    const n2 = fitxa.getByRole('article', { name: 'Nivell 2' })
    await expect(n2).toContainText('tancat')
    await expect(n2.getByLabel('Obert als alumnes')).not.toBeChecked()
    await n2.getByLabel("Què inclou (ho llegeix l'alumne)").fill('Només els ossos')
    await n2.getByLabel('1 · Ossos').check()
    await expect(n2.getByText('Només aquest apartat.')).toBeVisible()
    await fitxa.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(fitxa.getByRole('region', { name: 'Hi ha canvis sense desar.' })).toHaveCount(0)

    await page.reload()
    await expect(n2.getByLabel('1 · Ossos')).toBeChecked()
    await expect(n2.getByLabel("Què inclou (ho llegeix l'alumne)")).toHaveValue('Només els ossos')
    await expect(n2.getByRole('link', { name: 'Prova el nivell' })).toHaveAttribute('href', /\?nivell=2$/)
    const temaId = page.url().match(/tema\/(\d+)/)[1]
    const tema = await (await page.request.get(`/api/admin/temes/${temaId}`)).json()
    expect(tema.nivells[1]).toMatchObject({ num: 2, obert: false, descripcio: 'Només els ossos', params: { 'medi-test': { temes: [1] } } })

    // Y queda en el historial
    await fitxa.getByRole('link', { name: 'Historial' }).click()
    await expect(fitxa.locator('.llista-canvis > li').first()).toContainText('ha canviat els nivells del tema')
  })

  test('Opcions avançades: solo tipos que caben en el banco, añadir y quitar tipos, dificultad', async ({ page }) => {
    const fitxa = await obrirTema(page)
    await fitxa.getByRole('navigation', { name: 'Pestanyes del tema' }).getByRole('link', { name: 'Nivells' }).click()
    await fitxa.getByText(/^Opcions avançades/).click()
    const av1 = fitxa.getByRole('group', { name: 'Opcions avançades del nivell 1' })
    await av1.getByRole('button', { name: '+ Afegeix un tipus' }).click()
    // Un tipo de otro formato de banco (vocabulario) no se ofrece
    await av1.getByRole('searchbox').fill('vocabulari')
    await expect(av1.getByRole('button', { name: /^Afegeix Vocabulari/ })).toHaveCount(0)
    // Un tipo generado: con ejemplo, se añade y sale su dificultad
    await av1.getByRole('searchbox').fill('sumes')
    await av1.getByRole('button', { name: 'Afegeix Sumes' }).click()
    await expect(av1.locator('.tipus-marcats').first()).toContainText('Sumes')
    await av1.getByRole('button', { name: 'Tanca' }).click()
    await av1.locator('.tipus-marcats li', { hasText: 'Sumes' }).getByRole('button', { name: 'Exemple' }).click()
    await expect(av1.locator('.exemple-tipus')).toContainText('+')
    await av1.getByLabel('Sumes: Nombre màxim').fill('20')
    // La tarjeta del nivel 1 ya lo enseña
    await expect(fitxa.getByRole('article', { name: 'Nivell 1' })).toContainText('Sumes')
    await fitxa.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(fitxa.getByRole('region', { name: 'Hi ha canvis sense desar.' })).toHaveCount(0)

    const temaId = page.url().match(/tema\/(\d+)/)[1]
    let tema = await (await page.request.get(`/api/admin/temes/${temaId}`)).json()
    expect(tema.nivells[0].tipus.map((t) => t.id)).toEqual(['medi-test', 'suma'])
    expect(tema.nivells[0].params.suma).toEqual({ max: 20 })

    // Quitar el tipo (y su dificultad)
    await fitxa.getByText(/^Opcions avançades/).click()
    await av1.getByRole('button', { name: 'Treu Sumes' }).click()
    await fitxa.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(fitxa.getByRole('region', { name: 'Hi ha canvis sense desar.' })).toHaveCount(0)
    tema = await (await page.request.get(`/api/admin/temes/${temaId}`)).json()
    expect(tema.nivells[0].tipus.map((t) => t.id)).toEqual(['medi-test'])
    expect(tema.nivells[0].params.suma).toBeUndefined()
  })

  test('Avançat: preguntas por bloque y borrar el tema (nadie lo ha jugado)', async ({ page }) => {
    const fitxa = await obrirTema(page)
    await fitxa.getByRole('link', { name: 'Avançat' }).click()
    await expect(fitxa.getByText(`/6-primaria/medi/tema-c2b-${sufix}`)).toBeVisible()
    await fitxa.getByLabel('Preguntes per bloc (opcional)').fill('10')
    await fitxa.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(fitxa.getByRole('status')).toHaveText('Desat.')
    await expect(fitxa.getByLabel('Preguntes per bloc (opcional)')).toHaveValue('10')

    await fitxa.getByRole('button', { name: 'Esborra el tema' }).click()
    await fitxa.getByRole('button', { name: 'Sí, esborra' }).click()
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+$/)
    await page.getByRole('region', { name: 'Contingut de 6è de primària' }).getByRole('button', { name: /Medi/ }).waitFor()
    await expect(page.getByRole('link', { name: new RegExp(NOM) })).toHaveCount(0)
  })
})

// C4: asistente "Nou tema", "Següents passos" y "Pendent de revisar".
test.describe('Consola nova: nou tema', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'solo contra el entorno e2e local')
  test.describe.configure({ mode: 'serial' })

  const sufix = Date.now()
  const creats = []

  async function obrirAssistent(page) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    await page.waitForURL(/\/profesorat\/c\//)
    const valor = await page.getByLabel('Curs').getByRole('option', { name: /6è de primària/ }).getAttribute('value')
    await page.getByLabel('Curs').selectOption(valor)
    const contingut = page.getByRole('region', { name: 'Contingut de 6è de primària' })
    const medi = contingut.getByRole('button', { name: /Medi/ })
    if ((await medi.getAttribute('aria-expanded')) === 'false') await medi.click()
    await contingut.locator('.assignatura-temes', { hasText: 'Medi' }).getByRole('link', { name: '+ Nou tema' }).click()
    await expect(page.getByRole('heading', { name: 'Nou tema' })).toBeVisible()
    await expect(page.getByLabel('Assignatura')).toHaveValue(/\d+/)
  }

  const idDeLaUrl = (page) => Number(page.url().match(/tema\/(\d+)/)[1])

  test('preguntas tipo test con apartados: se crea en borrador y la ficha guía los pasos', async ({ page }) => {
    await obrirAssistent(page)
    // Sin elegir qué se practica, no se crea
    await page.getByLabel('Nom del tema').fill(`Tema C4 ${sufix}`)
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.getByText('Tria què es practica.')).toBeVisible()

    await page.getByText('Preguntes tipus test', { exact: true }).click()
    await page.getByLabel('Apartats (opcional)').fill('Ossos\nMúsculs')
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.getByRole('heading', { name: new RegExp(`Tema C4 ${sufix}`) })).toBeVisible()
    creats.push(idDeLaUrl(page))

    const passos = page.getByRole('region', { name: 'Següents passos' })
    await expect(passos).toContainText('Afegeix preguntes')
    await expect(passos.locator('li.fet')).toHaveCount(0)
    await passos.getByRole('button', { name: 'que ho faci un agent' }).click()
    await expect(passos.locator('pre')).toContainText(`al tema ${creats[0]} («Tema C4 ${sufix}», Medi de 6è de primària)`)
    await expect(passos.locator('pre')).toContainText('apartats: 1 Ossos, 2 Músculs.')

    // Añadir una pregunta marca el paso
    await page.getByRole('link', { name: 'Preguntes (0)' }).click()
    await page.getByRole('button', { name: '+ Afegeix pregunta' }).click()
    await page.getByLabel('Enunciat').fill('Quants ossos té el cos humà?')
    await page.getByLabel('Opció 1', { exact: true }).fill('206')
    await page.getByLabel('Opció 2', { exact: true }).fill('100')
    await page.getByRole('button', { name: 'Treu l’opció 4' }).click()
    await page.getByRole('button', { name: 'Treu l’opció 3' }).click()
    await page.getByRole('button', { name: 'Desa', exact: true }).first().click()
    await expect(page.getByRole('link', { name: 'Preguntes (1)' })).toBeVisible()
    await expect(passos.locator('li.fet')).toHaveCount(1)
  })

  test('Pendent de revisar en Contingut, con enlace a la ficha', async ({ page }) => {
    await obrirAssistent(page)
    await page.getByRole('link', { name: '← Contingut' }).click()
    const pendent = page.getByRole('region', { name: 'Pendent de revisar' })
    await expect(pendent).toContainText(`Medi › Tema C4 ${sufix} · no publicat`)
    await pendent.getByRole('link', { name: `Medi › Tema C4 ${sufix}` }).click()
    await expect(page.getByRole('heading', { name: new RegExp(`Tema C4 ${sufix}`) })).toBeVisible()
  })

  test('ejercicios generados: se eligen en el catálogo; la dirección repetida se avisa', async ({ page }) => {
    await obrirAssistent(page)
    await page.getByLabel('Nom del tema').fill(`Tema C4 ${sufix}`)
    await page.getByText('Exercicis que es generen sols', { exact: true }).click()
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.getByText('Tria almenys un tipus d’exercici.')).toBeVisible()
    await page.getByRole('button', { name: '+ Afegeix un tipus' }).click()
    await page.getByRole('searchbox').fill('sumes')
    await page.getByRole('button', { name: 'Afegeix Sumes' }).click()
    // Mismo nombre → misma dirección que el anterior: error en "Més opcions"
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.locator('.mes-opcions .camp-error')).toBeVisible()
    await page.getByLabel('Adreça a la web').fill(`tema-c4-gen-${sufix}`)
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.getByRole('heading', { name: new RegExp(`Tema C4 ${sufix}`) })).toBeVisible()
    creats.push(idDeLaUrl(page))
    await expect(page.getByRole('link', { name: /Preguntes/ })).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Pestanyes del tema' }).getByRole('link', { name: 'Nivells' }).click()
    await expect(page.getByRole('article', { name: 'Nivell 1' })).toContainText('Sumes')
  })

  test('copiar un tema: los mismos niveles y una copia de las preguntas', async ({ page }) => {
    await obrirAssistent(page)
    await page.getByLabel('Nom del tema').fill(`Còpia C4 ${sufix}`)
    await page.getByText('Copiar un tema que ja existeix', { exact: true }).click()
    const valor = await page.getByLabel('Tema que es copia').getByRole('option', { name: 'Expedient 1492' }).getAttribute('value')
    await page.getByLabel('Tema que es copia').selectOption(valor)
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.getByRole('heading', { name: new RegExp(`Còpia C4 ${sufix}`) })).toBeVisible()
    creats.push(idDeLaUrl(page))
    const [copia, original] = await Promise.all(
      [creats.at(-1), Number(valor)].map(async (id) => (await page.request.get(`/api/admin/temes/${id}`)).json()),
    )
    expect(copia.nivells).toHaveLength(original.nivells.length)
    expect(copia.banc.preguntes).toBe(original.banc.preguntes)
    expect(copia.banc.id).not.toBe(original.banc.id)
  })

  test.afterAll(async ({ browser }) => {
    // Se borran los temas de prueba (nadie los ha jugado). Contra producción
    // los tests se saltan y no hay nada que borrar (ni hay que entrar).
    if (creats.length === 0) return
    const page = await browser.newPage()
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    await page.waitForURL(/\/profesorat\/c\//)
    for (const id of creats) await page.request.delete(`/api/admin/modes/${id}`)
    await page.close()
  })
})

// C5b: Administració (Cursos, Bancs, Tokens, Historial, Còpia).
test.describe('Consola nova: Administració', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'solo contra el entorno e2e local')
  test.describe.configure({ mode: 'serial' })

  const sufix = Date.now()

  async function entrar(page, seccio) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    await page.waitForURL(/\/profesorat\/c\//)
    await anarA(page, seccio)
  }

  // Ya dentro de la consola
  async function anarA(page, seccio) {
    await page.getByRole('navigation', { name: 'Seccions de la consola' }).getByRole('link', { name: 'Administració' }).click()
    await expect(page.getByRole('navigation', { name: "Menú d'administració" })).toBeVisible()
    // Administració no es de un curso
    await expect(page.getByRole('combobox', { name: 'Curs', exact: true })).toHaveCount(0)
    if (seccio) await page.getByRole('navigation', { name: "Menú d'administració" }).getByRole('link', { name: seccio }).click()
  }

  test('menú: entra en Cursos; Tokens y Còpia; Contingut vuelve al curso', async ({ page }) => {
    await entrar(page)
    await expect(page).toHaveURL(/\/profesorat\/c\/admin\/cursos$/)
    await expect(page.getByRole('heading', { name: 'Cursos' })).toBeVisible()
    await page.getByRole('link', { name: "Tokens d'agent" }).click()
    await expect(page.getByRole('heading', { name: "Tokens d'agent (IA)" })).toBeVisible()
    await page.getByRole('link', { name: 'Còpia de seguretat' }).click()
    await expect(page.getByRole('link', { name: 'Descarrega còpia completa (JSON)' })).toHaveAttribute('href', '/api/admin/export')
    await page.getByRole('navigation', { name: 'Seccions de la consola' }).getByRole('link', { name: 'Contingut' }).click()
    await expect(page.getByRole('region', { name: /^Contingut de / })).toBeVisible()
  })

  test('Cursos: crear, editar, mover y borrar; el selector de curso se actualiza', async ({ page }) => {
    const NOM = `Curs C5 ${sufix}`
    await entrar(page)
    const pantalla = page.locator('.admin-pantalla')
    await pantalla.getByRole('button', { name: '+ Nou curs' }).click()
    await pantalla.getByLabel('Nom', { exact: true }).fill(NOM)
    await pantalla.getByRole('button', { name: 'Crea', exact: true }).click()
    // Se abre para editarlo; es el último
    const fila = pantalla.locator('.llista-admin > li', { hasText: NOM })
    await expect(fila.getByRole('button', { name: `Edita ${NOM}` })).toHaveAttribute('aria-expanded', 'true')
    await expect(fila).toContainText('inactiu')
    await expect(fila.getByRole('button', { name: '↓ Baixa' })).toBeDisabled()

    await fila.getByLabel('Preguntes per bloc').fill('12')
    await fila.getByLabel('Actiu (visible per als alumnes)').check()
    await fila.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(fila.getByRole('status')).toHaveText('Desat.')
    await expect(fila).not.toContainText('inactiu')

    await fila.getByRole('button', { name: '↑ Puja' }).click()
    await expect(pantalla.locator('.llista-admin > li').last()).not.toContainText(NOM)

    // Está en el selector de la consola (en Contingut)
    await fila.getByRole('link', { name: 'Contingut' }).click()
    await expect(page.getByRole('combobox', { name: 'Curs', exact: true })).toContainText(NOM)
    await expect(page.getByRole('region', { name: `Contingut de ${NOM}` })).toContainText('Aquest curs encara no té assignatures.')

    await anarA(page)
    await pantalla.getByRole('button', { name: `Edita ${NOM}` }).click()
    await fila.getByRole('button', { name: 'Esborra el curs' }).click()
    await fila.getByRole('button', { name: 'Sí, esborra' }).click()
    await expect(pantalla.locator('.llista-admin > li', { hasText: NOM })).toHaveCount(0)
  })

  test('Historial enlaza con el tema; Bancs: el de un tema borrado sale "sin tema" y se borra', async ({ page }) => {
    const TEMA = `Tema C5b ${sufix}`
    // Un tema de preguntas tipo test (con su banco) que se borra
    await entrar(page)
    await page.getByRole('navigation', { name: 'Seccions de la consola' }).getByRole('link', { name: 'Contingut' }).click()
    const valor = await page.getByLabel('Curs').getByRole('option', { name: /6è de primària/ }).getAttribute('value')
    await page.getByLabel('Curs').selectOption(valor)
    const contingut = page.getByRole('region', { name: 'Contingut de 6è de primària' })
    const medi = contingut.getByRole('button', { name: /Medi/ })
    if ((await medi.getAttribute('aria-expanded')) === 'false') await medi.click()
    await contingut.locator('.assignatura-temes', { hasText: 'Medi' }).getByRole('link', { name: '+ Nou tema' }).click()
    await page.getByLabel('Nom del tema').fill(TEMA)
    await page.getByText('Preguntes tipus test', { exact: true }).click()
    await page.getByRole('button', { name: "Crea l'esborrany" }).click()
    await expect(page.getByRole('heading', { name: new RegExp(TEMA) })).toBeVisible()
    const fitxa = page.url()

    // Historial: el tema recién creado, con enlace a su historial (otros
    // tests escriben a la vez: se busca el suyo)
    await anarA(page, 'Historial')
    const canvis = page.locator('.llista-canvis > li')
    const creat = canvis.filter({ hasText: 'ha creat el tema (sense publicar)' }).filter({ hasText: TEMA })
    await creat.getByRole('link', { name: `6è de primària › Medi › ${TEMA}` }).click()
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+\/tema\/\d+\/historial$/)

    // Se borra el tema: su banco se queda sin tema
    await page.goto(`${fitxa}/avancat`)
    await page.getByRole('button', { name: 'Esborra el tema' }).click()
    await page.getByRole('button', { name: 'Sí, esborra' }).click()
    await expect(contingut).toBeVisible()

    await anarA(page, 'Bancs de preguntes')
    const sensTema = page.getByRole('region', { name: 'Sense cap tema' })
    const fila = sensTema.locator('li', { hasText: `Medi: ${TEMA}` })
    await expect(fila).toContainText('0 preguntes')
    await fila.getByRole('button', { name: 'Esborra el banc' }).click()
    await expect(fila).toContainText('No es pot desfer')
    await fila.getByRole('button', { name: 'Sí, esborra' }).click()
    await expect(page.getByRole('status')).toHaveText(`S’ha esborrat «Medi: ${TEMA}».`)
    await expect(sensTema.locator('li', { hasText: `Medi: ${TEMA}` })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Compartits entre diversos temes' })).toBeVisible()

    // Historial: el banco y el tema borrados, con su nombre y sin enlace (ya no existen)
    await page.getByRole('link', { name: 'Historial' }).click()
    await expect(canvis.filter({ hasText: 'ha esborrat el banc de preguntes' }).filter({ hasText: `banc «Medi: ${TEMA}»` })).toHaveCount(1)
    const esborrat = canvis.filter({ hasText: 'ha esborrat el tema' }).filter({ hasText: `tema «${TEMA}»` })
    await expect(esborrat).toHaveCount(1)
    await expect(esborrat.getByRole('link')).toHaveCount(0)
  })
})
