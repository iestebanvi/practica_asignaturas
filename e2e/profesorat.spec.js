import { test, expect } from '@playwright/test'
import { PASSWORD_E2E as PASSWORD } from './entorno.js'

// Consola del profesorado: entrar y salir, las direcciones de la consola
// antigua (retirada en C5c), editar e importar preguntas en la pestaña
// Preguntes de un tema, cursos y asignaturas, montar un tema y jugarlo, y la
// vista previa. El backend de los e2e arranca con una contraseña de prueba
// (ver entorno.js); contra producción estos tests se saltan.
test.describe('Consola del professorat', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'solo contra el entorno e2e local')

  async function entrar(page) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    await page.waitForURL(/\/profesorat\/c\//)
  }

  const contingutAdmin = async (page) => (await page.request.get('/api/admin/contingut')).json()

  test('se llega desde el pie de inicio; login, consola y cerrar sesión', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Professorat' }).click()
    await expect(page).toHaveURL(/\/profesorat$/)

    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra en el último curso elegido
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+$/)
    await expect(page.getByRole('heading', { name: 'Consola del professorat' })).toBeVisible()
    await expect(page.getByText(/Sessió iniciada fins al/)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Consola antiga' })).toHaveCount(0)

    // La sesión se mantiene al recargar, y /profesorat redirige a la consola
    await page.reload()
    await expect(page.getByRole('button', { name: 'Tanca la sessió' })).toBeVisible()
    await page.goto('/profesorat')
    await expect(page).toHaveURL(/\/profesorat\/c\/curs\/\d+$/)

    await page.getByRole('button', { name: 'Tanca la sessió' }).click()
    await expect(page).toHaveURL(/\/profesorat$/)
    await page.goto('/profesorat/c')
    await expect(page).toHaveURL(/\/profesorat$/)
  })

  test('con una contraseña incorrecta muestra el error y no entra', async ({ page }) => {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill('no-es-aquesta')
    await page.getByRole('button', { name: 'Entra' }).click()
    await expect(page.getByRole('alert')).toHaveText('La contrasenya no és correcta.')
    await expect(page).toHaveURL(/\/profesorat$/)
    await expect(page.getByLabel('Contrasenya')).toHaveValue('')
  })

  test('sin sesión, cualquier ruta de la consola (también las antiguas) lleva al login', async ({ page }) => {
    for (const ruta of ['/profesorat/c/qualsevol-cosa', '/profesorat/c/admin/bancs', '/profesorat/consola/mode/1']) {
      await page.goto(ruta)
      await expect(page).toHaveURL(/\/profesorat$/)
      await expect(page.getByLabel('Contrasenya')).toBeVisible()
    }
  })

  test('la cookie de sesión no es accesible desde JavaScript', async ({ page, context }) => {
    await entrar(page)
    expect(await page.evaluate(() => document.cookie)).not.toContain('sessio_professorat')
    const cookie = (await context.cookies()).find((c) => c.name === 'sessio_professorat')
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/api/admin' })
  })

  test('las direcciones de la consola antigua llevan a su sitio en la nueva', async ({ page }) => {
    await entrar(page)
    const contingut = await contingutAdmin(page)
    const curs = contingut.cursos.find((c) => c.slug === '6-primaria')
    const medi = curs.asignaturas.find((a) => a.slug === 'medi')
    const tema = medi.modos.find((m) => m.slug === 'expedient-1492')
    const casos = [
      ['/profesorat/consola', /\/profesorat\/c\/curs\/\d+$/],
      [`/profesorat/consola/curs/${curs.id}`, new RegExp(`/profesorat/c/curs/${curs.id}$`)],
      [`/profesorat/consola/assignatura/${medi.id}`, new RegExp(`/profesorat/c/curs/${curs.id}$`)],
      [`/profesorat/consola/mode/${tema.id}`, new RegExp(`/profesorat/c/curs/${curs.id}/tema/${tema.id}$`)],
      [`/profesorat/consola/banc/${tema.bancoId}`, /\/profesorat\/c\/admin\/bancs$/],
      ['/profesorat/consola/tokens', /\/profesorat\/c\/admin\/tokens$/],
      ['/profesorat/consola/curs/nou', /\/profesorat\/c\/admin\/cursos$/],
      ['/profesorat/consola/mode/999999', /\/profesorat\/c\/curs\/\d+$/],
    ]
    for (const [antiga, nova] of casos) {
      await page.goto(antiga)
      await expect(page, antiga).toHaveURL(nova)
    }
    await expect(page.getByRole('region', { name: /^Contingut de / })).toBeVisible()

    // Un tema que no existe: aviso, sin romper la consola
    await page.goto(`/profesorat/c/curs/${curs.id}/tema/999999`)
    await expect(page.getByText('Aquest tema no existeix.')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Seccions de la consola' })).toBeVisible()
  })

  // Sobre los bancos de prueba E2E: cada uno, en un tema de un curso de prueba
  // (inactivo), y se edita en la pestaña Preguntes del tema.
  test.describe('editar e importar preguntas (bancos de prueba E2E)', () => {
    // En serie: comparten bancos y cuentan preguntas.
    test.describe.configure({ mode: 'serial' })
    const temes = {} // slug del banco → ruta de la pestaña Preguntes

    test('preparar: un tema para cada banco E2E', async ({ page }) => {
      await entrar(page)
      const api = async (ruta, data) => {
        const res = await page.request.post(`/api/admin${ruta}`, { data })
        expect(res.ok(), ruta).toBe(true)
        return res.json()
      }
      const contingut = await contingutAdmin(page)
      const banc = (slug) => contingut.bancos.find((b) => b.slug === slug).id
      const curs = await api('/cursos', { nombre: 'Preguntes E2E', slug: `preguntes-e2e-${Date.now()}` })
      const asig = await api(`/cursos/${curs.id}/assignatures`, { nombre: 'Bancs', slug: 'bancs' })
      for (const [slug, tipus] of [
        ['e2e-traduccio', 'vocabulario'],
        ['e2e-numerica', 'problema'],
        ['e2e-opcions', 'gramatica'],
        ['e2e-importar', 'gramatica'],
      ]) {
        const modo = await api(`/assignatures/${asig.id}/modes`, { nombre: slug, slug, operaciones: [tipus], bancoId: banc(slug) })
        temes[slug] = `/profesorat/c/curs/${curs.id}/tema/${modo.id}/preguntes`
      }
      // El vocabulario de 6è (157 palabras), para el buscador
      const curs6 = contingut.cursos.find((c) => c.slug === '6-primaria')
      const vocabulari = curs6.asignaturas.flatMap((a) => a.modos).find((m) => m.slug === 'vocabulari')
      temes.vocabulari = `/profesorat/c/curs/${curs6.id}/tema/${vocabulari.id}/preguntes`
    })

    async function obrir(page, clau) {
      await entrar(page)
      await page.goto(temes[clau])
      const fitxa = page.locator('.fitxa-tema')
      await expect(fitxa.locator('.preguntes-tema')).toBeVisible()
      return fitxa
    }
    const fila = (fitxa, texto) => fitxa.locator('.pregunta-item', { hasText: texto })
    const formulari = (fitxa) => fitxa.locator('.form-pregunta')
    const publicas = async (request, slug) => (await (await request.get(`/api/bancos/${slug}/preguntas`)).json()).preguntas

    test('traducción: añadir una palabra (con aviso si lleva "/") y verla en la API de alumnos', async ({ page, request }) => {
      const fitxa = await obrir(page, 'e2e-traduccio')
      await expect(fitxa.getByRole('link', { name: 'Preguntes (2)' })).toBeVisible()

      await fitxa.getByRole('button', { name: '+ Afegeix pregunta' }).click()
      await fitxa.getByLabel('Paraula en anglès').fill('CAT/S')
      await expect(fitxa.getByText(/no sortirà a «Vocabulari escrit»/)).toBeVisible()
      await fitxa.getByLabel('Paraula en anglès').fill('CAT')
      await expect(fitxa.getByText(/no sortirà a «Vocabulari escrit»/)).toHaveCount(0)
      await fitxa.getByLabel('Traducció al català').fill('gat, moix')
      await formulari(fitxa).getByRole('button', { name: 'Desa', exact: true }).click()

      await expect(fila(fitxa, 'CAT')).toContainText('gat, moix')
      await expect(fitxa.getByRole('link', { name: 'Preguntes (3)' })).toBeVisible()
      expect((await publicas(request, 'e2e-traduccio')).map((p) => p.enunciado)).toContain('CAT')
    })

    test('numérica: el servidor rechaza una respuesta que no es un número, y acepta la coma decimal', async ({ page }) => {
      const fitxa = await obrir(page, 'e2e-numerica')
      await fitxa.getByRole('button', { name: '+ Afegeix pregunta' }).click()
      await fitxa.getByLabel('Enunciat del problema').fill('La meitat de 7?')
      await fitxa.getByLabel('Resposta (número)').fill('tres i mig')
      await formulari(fitxa).getByRole('button', { name: 'Desa', exact: true }).click()
      await expect(formulari(fitxa).getByRole('alert')).toHaveText('La resposta ha de ser un número.')

      await fitxa.getByLabel('Resposta (número)').fill('3,5')
      await formulari(fitxa).getByRole('button', { name: 'Desa', exact: true }).click()
      await expect(fila(fitxa, 'La meitat de 7?')).toContainText('3.5')
    })

    test('opción múltiple: editar opciones y marcar la correcta con el círculo', async ({ page, request }) => {
      const fitxa = await obrir(page, 'e2e-opcions')
      await fila(fitxa, 'There ___ a castle.').getByRole('button', { name: 'Edita' }).click()
      await fitxa.getByRole('button', { name: '+ opció' }).click()
      await fitxa.getByLabel('Opció 3', { exact: true }).fill('were')
      await fitxa.getByLabel('L’opció 3 és la correcta').check()
      await formulari(fitxa).getByRole('button', { name: 'Desa', exact: true }).click()

      await expect(fila(fitxa, 'There ___ a castle.')).toContainText('✔ were · is · are')
      const [pregunta] = await publicas(request, 'e2e-opcions')
      expect(pregunta).toMatchObject({ respuesta: 'were', opciones: ['is', 'are', 'were'] })

      // Opciones repetidas: error del servidor, no se guarda
      await fila(fitxa, 'There ___ a castle.').getByRole('button', { name: 'Edita' }).click()
      await fitxa.getByLabel('Opció 2', { exact: true }).fill('is')
      await formulari(fitxa).getByRole('button', { name: 'Desa', exact: true }).click()
      await expect(formulari(fitxa).getByRole('alert')).toHaveText('Hi ha opcions repetides.')
      await fitxa.getByRole('button', { name: 'Cancel·la' }).click()
      await expect(fila(fitxa, 'There ___ a castle.')).toContainText('✔ were · is · are')
    })

    test('solo se edita una cosa a la vez: abrir "Edita" cierra el formulario de pregunta nueva', async ({ page }) => {
      const fitxa = await obrir(page, 'e2e-opcions')
      await fitxa.getByRole('button', { name: '+ Afegeix pregunta' }).click()
      await expect(fitxa.locator('.pregunta-nova')).toBeVisible()
      await fila(fitxa, 'There ___ a castle.').getByRole('button', { name: 'Edita' }).click()
      await expect(fitxa.locator('.pregunta-nova')).toHaveCount(0)
      await expect(formulari(fitxa)).toHaveCount(1)
    })

    test('desactivar oculta la pregunta a los alumnos; borrar pide confirmación', async ({ page, request }) => {
      const fitxa = await obrir(page, 'e2e-traduccio')
      await fila(fitxa, 'HOUSE').getByRole('button', { name: 'Desactiva' }).click()
      await expect(fila(fitxa, 'HOUSE')).toContainText('inactiva')
      expect((await publicas(request, 'e2e-traduccio')).map((p) => p.enunciado)).not.toContain('HOUSE')
      await fila(fitxa, 'HOUSE').getByRole('button', { name: 'Activa', exact: true }).click()
      await expect(fila(fitxa, 'HOUSE')).not.toContainText('inactiva')

      await fila(fitxa, 'TREE').getByRole('button', { name: 'Esborra' }).click()
      await expect(fila(fitxa, 'TREE')).toContainText('Segur que vols esborrar-la?')
      await fila(fitxa, 'TREE').getByRole('button', { name: 'No', exact: true }).click()
      await expect(fila(fitxa, 'TREE')).toHaveCount(1)

      await fila(fitxa, 'TREE').getByRole('button', { name: 'Esborra' }).click()
      await fila(fitxa, 'TREE').getByRole('button', { name: 'Sí, esborra' }).click()
      await expect(fila(fitxa, 'TREE')).toHaveCount(0)
      expect((await publicas(request, 'e2e-traduccio')).map((p) => p.enunciado)).not.toContain('TREE')
    })

    test('el buscador filtra por enunciado, respuesta u opciones, sin distinguir acentos', async ({ page }) => {
      const fitxa = await obrir(page, 'vocabulari')
      await expect(fitxa.locator('.pregunta-item')).toHaveCount(157)
      await fitxa.getByLabel('Cerca…').fill('ESMORZAR')
      await expect(fitxa.locator('.pregunta-item')).toHaveCount(1)
      await expect(fitxa.locator('.pregunta-item')).toContainText('BREAKFAST')
      await fitxa.getByLabel('Cerca…').fill('zzzz')
      await expect(fitxa.getByText('Cap pregunta coincideix amb la cerca.')).toBeVisible()
    })

    test('importar: pegar → revisar (correctas, errores y repetidas) → importar como inactivas', async ({ page, request }) => {
      const fitxa = await obrir(page, 'e2e-importar')
      await expect(fitxa.getByRole('link', { name: 'Preguntes (1)' })).toBeVisible()

      await fitxa.getByRole('button', { name: 'Importa', exact: true }).click()
      const panel = fitxa.getByRole('region', { name: 'Importa preguntes' })
      await panel.getByLabel('Text a importar').fill(
        [
          'enunciat;correcta;incorrecta;incorrecta',
          'There ___ two dogs.;are;is;was',
          'there ___ a castle.;is;are',
          'Només dos camps;sí',
          'There ___ lots of trees.;are;is',
        ].join('\n'),
      )
      await panel.getByRole('button', { name: 'Revisa' }).click()
      await expect(panel.getByText('2 correctes · 1 amb errors · 1 repetides')).toBeVisible()
      await expect(panel.locator('tbody tr')).toHaveCount(4)
      await expect(panel.locator('tr.importacio-error')).toContainText('almenys 3 camps')
      await expect(panel.locator('tr.importacio-repetida')).toContainText('ja hi és')

      // Si se cambia el texto, hay que volver a revisar
      await panel.getByLabel('Text a importar').press('End')
      await panel.getByLabel('Text a importar').press('Space')
      await expect(panel.getByText('torna a revisar-lo')).toBeVisible()
      await expect(panel.getByRole('button', { name: /^Importa \d/ })).toHaveCount(0)
      await panel.getByRole('button', { name: 'Revisa' }).click()

      await panel.getByLabel('Importa-les com a inactives').check()
      await panel.getByRole('button', { name: 'Importa 2 preguntes' }).click()
      await expect(fitxa.getByRole('status')).toHaveText('S’han importat 2 preguntes.')
      await expect(fitxa.getByRole('region', { name: 'Importa preguntes' })).toHaveCount(0)
      await expect(fila(fitxa, 'There ___ two dogs.')).toContainText('inactiva')
      await expect(fitxa.getByRole('link', { name: 'Preguntes (3)' })).toBeVisible()

      const { preguntas } = await (await request.get('/api/bancos/e2e-importar/preguntas')).json()
      expect(preguntas.map((p) => p.enunciado)).toEqual(['There ___ a castle.'])
    })

    test('importar desde un fichero', async ({ page }) => {
      const fitxa = await obrir(page, 'e2e-importar')
      await fitxa.getByRole('button', { name: 'Importa', exact: true }).click()
      const panel = fitxa.getByRole('region', { name: 'Importa preguntes' })
      await panel.getByLabel('O tria un fitxer').setInputFiles({
        name: 'preguntes.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from('﻿There ___ a river.;was;were;is\r\n', 'utf-8'),
      })
      await expect(panel.getByLabel('Text a importar')).toHaveValue(/There ___ a river\./)
      await panel.getByRole('button', { name: 'Revisa' }).click()
      await panel.getByRole('button', { name: 'Importa 1 pregunta' }).click()
      await expect(fila(fitxa, 'There ___ a river.')).toContainText('✔ was · were · is')
    })

    test('descargar el CSV del banco y la copia completa en JSON', async ({ page }) => {
      const fitxa = await obrir(page, 'e2e-importar')
      const [csv] = await Promise.all([page.waitForEvent('download'), fitxa.getByRole('link', { name: 'Descarrega CSV' }).click()])
      expect(csv.suggestedFilename()).toBe('e2e-importar.csv')
      const contenidoCsv = (await import('node:fs')).readFileSync(await csv.path(), 'utf-8')
      expect(contenidoCsv).toContain('enunciat;correcta;incorrecta;incorrecta')
      expect(contenidoCsv).toContain('There ___ a river.;was;were;is')

      await page.goto('/profesorat/c/admin/copia')
      const [json] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('link', { name: 'Descarrega còpia completa (JSON)' }).click(),
      ])
      expect(json.suggestedFilename()).toMatch(/^contingut-\d{4}-\d{2}-\d{2}\.json$/)
      const copia = JSON.parse((await import('node:fs')).readFileSync(await json.path(), 'utf-8'))
      expect(copia.cursos.map((c) => c.id)).toContain('6-primaria')
    })
  })

  // Lo que ven los alumnos al crear un curso y una asignatura (el resto de
  // Cursos y de las asignaturas en Contingut está en consola-nova.spec.js).
  test.describe('cursos y asignaturas: lo que ven los alumnos', () => {
    test.describe.configure({ mode: 'serial' })
    const SLUG = `prova-e2e-${Date.now()}`

    // "ambSessio": ya se ha entrado antes en el mismo test
    async function cursos(page, { ambSessio = false } = {}) {
      if (!ambSessio) await entrar(page)
      await page.goto('/profesorat/c/admin/cursos')
      return page.locator('.admin-pantalla')
    }

    test('crear un curso: se propone la adreça (la repetida o reservada se rechaza), se crea inactivo y los alumnos no lo ven', async ({ page }) => {
      const pantalla = await cursos(page)
      await pantalla.getByRole('button', { name: '+ Nou curs' }).click()
      await pantalla.getByLabel('Nom', { exact: true }).fill('Prova E2E')
      await expect(pantalla.getByLabel('Adreça (part de la URL)')).toHaveValue('prova-e2e')
      await pantalla.getByLabel('Adreça (part de la URL)').fill('6-primaria')
      await pantalla.getByRole('button', { name: 'Crea', exact: true }).click()
      await expect(pantalla.getByRole('alert')).toHaveText('Ja hi ha un element amb aquesta adreça.')
      await pantalla.getByLabel('Adreça (part de la URL)').fill('profesorat')
      await pantalla.getByRole('button', { name: 'Crea', exact: true }).click()
      await expect(pantalla.getByRole('alert')).toContainText('reservat')

      await pantalla.getByLabel('Adreça (part de la URL)').fill(SLUG)
      await pantalla.getByLabel('Icona (un emoji)').fill('🧪')
      await pantalla.getByRole('radio', { name: 'Fàcil' }).check()
      await pantalla.getByLabel('Tot en majúscules').check()
      await pantalla.getByRole('button', { name: 'Crea', exact: true }).click()
      const fila = pantalla.locator('.llista-admin > li', { hasText: 'Prova E2E' })
      await expect(fila).toContainText('inactiu')
      await expect(fila.getByText(`/${SLUG}`)).toBeVisible()

      await page.goto('/')
      await expect(page.getByRole('link', { name: /6è de primària/ })).toBeVisible()
      await expect(page.getByRole('link', { name: /Prova E2E/ })).toHaveCount(0)
    })

    test('activarlo sin asignaturas: sale en el inicio con ese aviso, en majúsculas', async ({ page }) => {
      const pantalla = await cursos(page)
      await pantalla.getByRole('button', { name: 'Edita Prova E2E' }).click()
      const fila = pantalla.locator('.llista-admin > li', { hasText: 'Prova E2E' })
      await fila.getByLabel('Actiu (visible per als alumnes)').check()
      await fila.getByRole('button', { name: 'Desa', exact: true }).click()
      await expect(fila.getByRole('status')).toHaveText('Desat.')

      await page.goto('/')
      await page.getByRole('link', { name: /Prova E2E/ }).click()
      await expect(page.getByText('Encara no hi ha assignatures en aquest curs. Torna aviat!')).toBeVisible()
      // "Tot en majúscules" se aplica a la web del curso
      await expect(page.locator('.app')).toHaveClass(/peque/)
    })

    test('una asignatura activa sin temas: los alumnos ven que aún no hay ejercicios; después se borra todo', async ({ page }) => {
      const pantalla = await cursos(page)
      await pantalla.locator('.llista-admin > li', { hasText: 'Prova E2E' }).getByRole('link', { name: 'Contingut' }).click()
      const contingut = page.getByRole('region', { name: 'Contingut de Prova E2E' })
      await contingut.getByRole('button', { name: '+ Nova assignatura' }).click()
      await contingut.getByLabel('Nom', { exact: true }).fill('Música')
      await expect(contingut.getByLabel('Adreça (part de la URL)')).toHaveValue('musica')
      await contingut.getByLabel('Actiu (visible per als alumnes)').check()
      await contingut.getByRole('button', { name: 'Crea', exact: true }).click()
      await expect(contingut.getByRole('button', { name: /Música/ })).toBeVisible()

      await page.goto(`/${SLUG}`)
      await page.getByRole('link', { name: /Música/i }).click()
      await expect(page.getByText(/Encara no hi ha exercicis en aquesta assignatura/i)).toBeVisible()

      // Borrar: primero la asignatura, después el curso
      const curs = await cursos(page, { ambSessio: true })
      await curs.getByRole('button', { name: 'Edita Prova E2E' }).click()
      const fila = curs.locator('.llista-admin > li', { hasText: 'Prova E2E' })
      await expect(fila.getByRole('button', { name: 'Esborra el curs' })).toBeDisabled()
      await fila.getByRole('link', { name: 'Contingut' }).click()
      const bloc = contingut.locator('.assignatura-temes', { has: page.getByRole('button', { name: /Música/ }) })
      await bloc.getByRole('button', { name: 'Edita l’assignatura' }).click()
      await bloc.getByRole('button', { name: 'Esborra l’assignatura' }).click()
      await bloc.getByRole('button', { name: 'Sí, esborra' }).click()
      await expect(contingut).toContainText('Aquest curs encara no té assignatures.')

      await cursos(page, { ambSessio: true })
      await curs.getByRole('button', { name: 'Edita Prova E2E' }).click()
      await fila.getByRole('button', { name: 'Esborra el curs' }).click()
      await fila.getByRole('button', { name: 'Sí, esborra' }).click()
      await expect(curs.locator('.llista-admin > li', { hasText: 'Prova E2E' })).toHaveCount(0)
    })

    test('6è no se puede borrar (tiene asignaturas)', async ({ page }) => {
      const pantalla = await cursos(page)
      await pantalla.getByRole('button', { name: 'Edita 6è de primària' }).click()
      const fila = pantalla.locator('.llista-admin > li', { hasText: '6è de primària' })
      await expect(fila).toContainText(/\d+ assignatures/)
      await expect(fila.getByRole('button', { name: 'Esborra el curs' })).toBeDisabled()
    })
  })

  // De principio a fin: el asistente crea el tema, se publica y lo juega un alumno.
  test.describe('montar un tema y jugarlo como alumno', () => {
    test.describe.configure({ mode: 'serial' })
    const SLUG = `jocs-e2e-${Date.now()}`

    async function nouTema(page, nom) {
      await entrar(page)
      const contingut = await contingutAdmin(page)
      const curs = contingut.cursos.find((c) => c.slug === SLUG)
      await page.goto(`/profesorat/c/curs/${curs.id}/nou-tema`)
      await page.getByLabel('Nom del tema').fill(nom)
    }

    async function publica(page) {
      await page.getByRole('button', { name: 'Publica', exact: true }).click()
      await page.getByRole('button', { name: 'Sí, publica' }).click()
      await expect(page.locator('.fitxa-tema .etiqueta-estat')).toHaveText('publicat')
    }

    test('preparar: curso y asignatura activos de prueba', async ({ page }) => {
      await entrar(page)
      const api = async (ruta, data) => (await page.request.post(`/api/admin${ruta}`, { data })).json()
      const curs = await api('/cursos', { nombre: 'Jocs E2E', slug: SLUG, activo: true })
      await api(`/cursos/${curs.id}/assignatures`, { nombre: 'Repàs', slug: 'repas', activo: true })
    })

    test('ejercicios generados: se crea en borrador, los alumnos no lo ven; publicado, lo juegan', async ({ page }) => {
      await nouTema(page, 'Només sumes')
      await page.getByText('Exercicis que es generen sols', { exact: true }).click()
      await page.getByRole('button', { name: '+ Afegeix un tipus' }).click()
      await page.getByRole('searchbox').fill('sumes')
      await page.getByRole('button', { name: 'Afegeix Sumes' }).click()
      await page.getByRole('button', { name: "Crea l'esborrany" }).click()
      await expect(page.getByRole('heading', { name: /Només sumes/ })).toBeVisible()

      const alumne = await page.context().newPage()
      await alumne.goto(`/${SLUG}/repas/nomes-sumes`)
      await expect(alumne.getByText('No hem trobat aquesta pàgina.')).toBeVisible()

      await publica(page)
      await alumne.goto(`/${SLUG}/repas/nomes-sumes`)
      await expect(alumne.locator('.enunciado')).toContainText('+')
    })

    test('vocabulario: banco nuevo → una palabra → publicar → lo juega un alumno', async ({ page }) => {
      await nouTema(page, 'Colors')
      await page.getByText('Vocabulari', { exact: true }).click()
      await page.getByRole('button', { name: "Crea l'esborrany" }).click()
      await expect(page.getByRole('heading', { name: /Colors/ })).toBeVisible()

      await page.getByRole('link', { name: 'Preguntes (0)' }).click()
      await page.getByRole('button', { name: '+ Afegeix pregunta' }).click()
      await page.getByLabel('Paraula en anglès').fill('RED')
      await page.getByLabel('Traducció al català').fill('vermell')
      await page.locator('.form-pregunta').getByRole('button', { name: 'Desa', exact: true }).click()
      await expect(page.getByRole('link', { name: 'Preguntes (1)' })).toBeVisible()
      await publica(page)

      // El asistente pone dos niveles (triar y escribir) y se juega el más
      // alto, que pregunta en los dos sentidos (RED → vermell o vermell → RED)
      await page.goto(`/${SLUG}/repas/colors`)
      const enunciat = page.locator('.enunciado')
      await expect(enunciat).toHaveText(/^(RED|vermell)$/)
      await page.locator('.ejercicio input').fill((await enunciat.innerText()) === 'RED' ? 'vermell' : 'RED')
      await page.getByRole('button', { name: 'Comprova' }).click()
      await expect(page.locator('.feedback.correcto')).toBeVisible()
    })
  })

  test.describe('vista previa de un tema sin publicar', () => {
    test.describe.configure({ mode: 'serial' })
    let modoId, cursId

    test('preparar (por la API de la consola): curso, asignatura, banco y modo, todo inactivo', async ({ page }) => {
      await entrar(page)
      const api = async (ruta, datos) => {
        const res = await page.request.post(`/api/admin${ruta}`, { data: datos })
        expect(res.ok()).toBe(true)
        return res.json()
      }
      const curso = await api('/cursos', { nombre: 'Prèvia', slug: 'previa-e2e' })
      const asig = await api(`/cursos/${curso.id}/assignatures`, { nombre: 'Astres', slug: 'astres' })
      const banco = await api('/bancs', { nombre: 'Prèvia E2E', slug: 'previa-e2e', formato: 'traduccio' })
      await api(`/bancs/${banco.id}/preguntes`, { enunciado: 'SUN', respuesta: 'sol' })
      await api(`/bancs/${banco.id}/importa`, { texto: 'MOON;lluna', importar: true, inactivas: true })
      const modo = await api(`/assignatures/${asig.id}/modes`, {
        nombre: 'Astres escrit', slug: 'astres-escrit', operaciones: ['vocabulario-escrito'], bancoId: banco.id,
      })
      modoId = modo.id
      cursId = curso.id
    })

    test('los alumnos no lo ven; "Prova\'l" desde la ficha del tema lo abre y se juega', async ({ page }) => {
      await page.goto('/previa-e2e/astres/astres-escrit')
      await expect(page.getByText('No hem trobat aquesta pàgina.')).toBeVisible()

      await entrar(page)
      await page.goto(`/profesorat/c/curs/${cursId}/tema/${modoId}`)
      await page.locator('.fitxa-tema').getByRole('link', { name: "Prova'l" }).first().click()
      await expect(page).toHaveURL(new RegExp(`/profesorat/prova/${modoId}$`))
      await expect(page.getByRole('note')).toContainText('encara no el veuen els alumnes')
      // Solo la pregunta activa: SUN/sol
      await expect(page.locator('.enunciado')).toHaveText(/^(SUN|sol)$/)
    })

    test('con "Inclou també les preguntes inactives" sale también la inactiva', async ({ page }) => {
      await entrar(page)
      await page.goto(`/profesorat/prova/${modoId}`)
      await page.getByLabel('Inclou també les preguntes inactives').check()
      const vistos = new Set()
      for (let i = 0; i < 40 && !vistos.has('MOON'); i++) {
        const texto = await page.locator('.enunciado').innerText()
        vistos.add({ lluna: 'MOON', sol: 'SUN' }[texto] ?? texto)
        await page.locator('input[type="text"]').fill('x')
        await page.getByRole('button', { name: 'Comprova' }).click()
        await expect(page.locator('.feedback')).toHaveCount(0)
      }
      expect(vistos).toContain('MOON')
    })

    test('la vista previa no apunta fallos en "Per repassar" y su resumen vuelve a la ficha del tema', async ({ page }) => {
      await entrar(page)
      await page.goto(`/profesorat/prova/${modoId}`)
      await page.locator('input[type="text"]').fill('xxxxx')
      await page.getByRole('button', { name: 'Comprova' }).click()
      await expect(page.locator('.feedback.incorrecto')).toBeVisible()
      expect(await page.evaluate(() => localStorage.getItem('practica-asignaturas:fallos'))).toBeNull()

      await page.getByRole('button', { name: 'Finalitza' }).click()
      await expect(page.locator('.detalle')).toHaveText('Encerts: 0 · Errors: 1')
      await expect(page.getByRole('link', { name: /Per repassar/ })).toHaveCount(0)
      await page.getByRole('link', { name: 'Tria un altre exercici' }).click()
      await expect(page).toHaveURL(new RegExp(`/profesorat/c/curs/${cursId}/tema/${modoId}$`))
    })

    test('sin sesión, la vista previa lleva al login', async ({ page }) => {
      await page.goto(`/profesorat/prova/${modoId}`)
      await expect(page).toHaveURL(/\/profesorat$/)
    })
  })
})
