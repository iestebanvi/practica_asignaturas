import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'

// Niveles dentro de un modo: el profesor añade el nivel 2 desde la consola,
// el alumno elige nivel y cada nivel guarda su propio récord.
test.describe('Nivells d’un mode', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea datos: solo contra el entorno e2e local')
  test.describe.configure({ mode: 'serial', timeout: 120_000 })

  const RUTA = '/6-primaria/matematiques/nivells-e2e'
  let modoId, fitxaNivells

  async function entrarConsola(page) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD_E2E)
    await page.getByRole('button', { name: 'Entra' }).click()
    await page.waitForURL(/\/profesorat\/c\//)
  }

  // Responde bien la operación que haya ("a + b" o "a - b")
  async function respondre(page) {
    const [a, op, b] = (await page.locator('.zona-exercici .enunciado').innerText()).replace('=', '').trim().split(' ')
    await page.locator('.ejercicio input').fill(String(op === '+' ? Number(a) + Number(b) : Number(a) - Number(b)))
    await page.getByRole('button', { name: 'Comprova' }).click()
    await expect(page.locator('.feedback.correcto')).toBeVisible()
    await expect(page.locator('.feedback')).toHaveCount(0)
  }

  async function desa(page) {
    await page.getByRole('button', { name: 'Desa', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Hi ha canvis sense desar.' })).toHaveCount(0)
  }

  test('el profesor añade el nivel 2 (otros tipos, abierto) en la pestaña Nivells del tema', async ({ page }) => {
    await entrarConsola(page)
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const curs = contingut.cursos.find((c) => c.slug === '6-primaria')
    const mates = curs.asignaturas.find((a) => a.slug === 'matematiques')
    const res = await page.request.post(`/api/admin/assignatures/${mates.id}/modes`, {
      data: { nombre: 'Nivells', slug: 'nivells-e2e', operaciones: ['suma'], bloc: 5, activo: true },
    })
    modoId = (await res.json()).id
    fitxaNivells = `/profesorat/c/curs/${curs.id}/tema/${modoId}/nivells`

    await page.goto(fitxaNivells)
    await page.getByRole('button', { name: '+ Afegeix el nivell 2' }).click()
    const nivell2 = page.getByRole('article', { name: 'Nivell 2' })
    // Empieza como el nivel 1 (Sumes) y cerrado: lo cambiamos a Restes y abierto
    await expect(nivell2).toContainText('Sumes')
    await nivell2.getByLabel('Obert als alumnes').check()
    await page.getByText(/^Opcions avançades/).click()
    const av2 = page.getByRole('group', { name: 'Opcions avançades del nivell 2' })
    await av2.getByRole('button', { name: '+ Afegeix un tipus' }).click()
    await av2.getByRole('searchbox').fill('restes')
    await av2.getByRole('button', { name: 'Afegeix Restes' }).click()
    await av2.getByRole('button', { name: 'Treu Sumes' }).click()
    await desa(page)

    const tema = await (await page.request.get(`/api/admin/temes/${modoId}`)).json()
    expect(tema.nivells[1]).toMatchObject({ num: 2, obert: true })
    expect(tema.nivells[1].tipus.map((t) => t.id)).toEqual(['resta'])
    await expect(page.getByRole('button', { name: '+ Afegeix el nivell 3' })).toBeVisible()
  })

  test('el alumno juega por defecto el nivel más alto y puede cambiar al 1', async ({ page }) => {
    await page.goto(RUTA)
    const selector = page.getByRole('navigation', { name: 'Tria el nivell' })
    await expect(selector.getByRole('link')).toHaveText(['Nivell 1', 'Nivell 2'])
    await expect(selector.getByRole('link', { name: 'Nivell 2' })).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('.zona-exercici .enunciado')).toContainText(' - ')

    await selector.getByRole('link', { name: 'Nivell 1' }).click()
    await expect(page).toHaveURL(/\?nivell=1$/)
    await expect(page.locator('.zona-exercici .enunciado')).toContainText(' + ')
  })

  test('cada nivel guarda su récord; la tarjeta y la página de récords lo muestran por nivel', async ({ page }) => {
    await page.goto('/6-primaria')
    await page.getByRole('button', { name: /Entra amb el teu àlies/i }).click()
    const d = page.getByRole('dialog')
    await d.getByLabel(/El teu àlies/i).fill('Escaladora')
    await d.getByRole('button', { name: /Continua/i }).click()
    await d.getByRole('button', { name: /Sí, crea/i }).click()
    await d.getByRole('button', { name: /Ja l’he apuntat/i }).click()

    await page.goto(RUTA) // nivel 2
    for (let i = 0; i < 5; i++) await respondre(page)
    await expect(page.locator('.avis-bloc')).toContainText('Nou rècord!')
    await expect(page.locator('.record-panell')).toContainText('5/5')

    await page.goto(`${RUTA}?nivell=1`)
    await expect(page.locator('.record-panell')).toHaveText('El teu rècord: encara cap bloc complet.')

    await page.goto('/6-primaria/matematiques')
    await expect(page.getByRole('link', { name: /Nivells/ })).toContainText('Nivell 2 · ⭐')

    await page.goto('/6-primaria/records')
    await expect(page.getByRole('article', { name: 'Nivells · Nivell 2' }).locator('tbody tr')).toHaveText([/Escaladora/])
    await expect(page.getByRole('article', { name: 'Nivells · Nivell 1' })).toContainText('Encara no hi ha rècords')
  })

  test('si el profesor cierra el nivel 2, el selector desaparece y se juega el 1', async ({ page }) => {
    await entrarConsola(page)
    await page.goto(fitxaNivells)
    await page.getByRole('article', { name: 'Nivell 2' }).getByLabel('Obert als alumnes').uncheck()
    await desa(page)

    // En la vista previa se pueden probar todos, también el cerrado
    await page.goto(`/profesorat/prova/${modoId}?nivell=2`)
    await expect(page.getByRole('navigation', { name: 'Tria el nivell' }).getByRole('link')).toHaveText(['Nivell 1', 'Nivell 2'])
    await expect(page.locator('.zona-exercici .enunciado')).toContainText(' - ')

    await page.goto(`${RUTA}?nivell=2`)
    await expect(page.getByRole('navigation', { name: 'Tria el nivell' })).toHaveCount(0)
    await expect(page.locator('.zona-exercici .enunciado')).toContainText(' + ')
  })
})
