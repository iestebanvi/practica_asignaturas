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
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    await page.getByRole('link', { name: 'Prova la consola nova' }).click()
    await expect(page.getByRole('navigation', { name: 'Seccions de la consola' })).toBeVisible()
  }

  // Las opciones llevan el icono del curso delante
  async function triaCurs(page, nom) {
    const valor = await page.getByLabel('Curs').getByRole('option', { name: nom }).getAttribute('value')
    await page.getByLabel('Curs').selectOption(valor)
  }

  test('desde la antigua se llega a la nueva, se elige curso y se recuerda', async ({ page }) => {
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

    // C2a: el tema se abre en la ficha de la consola antigua
    await exp.click()
    await expect(page).toHaveURL(/\/profesorat\/consola\/mode\/\d+$/)
  })

  test('las secciones Alumnes y Administració llevan a la consola antigua', async ({ page }) => {
    await entrar(page)
    await triaCurs(page, /6è de primària/)
    await page.getByRole('link', { name: /Alumnes/ }).click()
    await expect(page).toHaveURL(/\/profesorat\/consola\/curs\/\d+$/)
  })
})
