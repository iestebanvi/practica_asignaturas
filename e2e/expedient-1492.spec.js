import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'

// Medi 6è, "Expedient 1492": preguntas tipo test por niveles (cada nivel dice
// qué incluye) y ejercicios sobre un mapa del mundo.
test.describe('Medi: Expedient 1492', () => {
  const RUTA = '/6-primaria/medi/expedient-1492'

  test('cada nivel explica qué incluye; por defecto se juega el 3', async ({ page }) => {
    await page.goto(RUTA)
    const selector = page.getByRole('navigation', { name: 'Tria el nivell' })
    const nivells = selector.getByRole('link')
    await expect(nivells).toHaveCount(3)
    await expect(nivells.nth(0)).toContainText('Abans de Colom')
    await expect(nivells.nth(1)).toContainText('Colom i la conquesta')
    await expect(nivells.nth(2)).toContainText("Com l'examen")
    await expect(nivells.nth(2)).toHaveAttribute('aria-current', 'true')
  })

  test('nivel 1: preguntas de 5 opciones o un punto en el mapa; al responder hay feedback', async ({ page }) => {
    await page.goto(`${RUTA}?nivell=1`)
    for (let i = 0; i < 6; i++) {
      const opcions = page.locator('.opciones button')
      await expect(opcions).toHaveCount(5)
      await opcions.first().click()
      await expect(page.locator('.anterior')).toBeVisible()
      await expect(page.locator('.opciones button:not([disabled])')).toHaveCount(5)
    }
  })
})

test.describe('Medi: completar la taula del mapa', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea datos: solo contra el entorno e2e local')
  test.describe.configure({ mode: 'serial', timeout: 120_000 })

  test('se elige un número por lugar; con alguno mal, dice cuál era y espera a "Següent"', async ({ page }) => {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD_E2E)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const medi = contingut.cursos.find((c) => c.slug === '6-primaria').asignaturas.find((a) => a.slug === 'medi')
    const existent = medi.modos.find((m) => m.slug === 'taula-e2e')
    if (!existent) {
      const res = await page.request.post(`/api/admin/assignatures/${medi.id}/modes`, {
        data: { nombre: 'Taula', slug: 'taula-e2e', operaciones: ['mapa-taula'], activo: true },
      })
      expect(res.ok()).toBe(true)
    }

    await page.goto('/6-primaria/medi/taula-e2e')
    await expect(page.locator('.mapa-mon .mapa-mon-numerat')).toHaveCount(6)
    const files = page.locator('.taula-mapa-files tr')
    await expect(files).toHaveCount(6)
    const comprova = page.getByRole('button', { name: 'Comprova' })
    await expect(comprova).toBeDisabled()
    // A todos el 1: como mucho uno está bien
    for (let i = 0; i < 6; i++) await files.nth(i).getByRole('button', { name: '1', exact: true }).click()
    await comprova.click()
    await expect(page.locator('.feedback.incorrecto')).toHaveText('Hi ha algun número equivocat.')
    await expect(page.locator('.taula-mapa-resultat', { hasText: /era el/ })).toHaveCount(5)
    await page.getByRole('button', { name: 'Següent' }).click()
    await expect(page.locator('.anterior')).toHaveText('Anterior: ✗ la taula tenia errors')
    await expect(comprova).toBeDisabled()
  })
})
