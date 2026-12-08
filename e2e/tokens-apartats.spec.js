import { test, expect } from '@playwright/test'
import { PASSWORD_E2E as PASSWORD } from './entorno.js'

// Consola: tokens de agente (MCP, en Administració) y nombres de los apartados
// de un banco (pestaña Preguntes del tema).
test.describe('Consola: tokens i apartats', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'solo contra el entorno e2e local')

  async function entrar(page) {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD)
    await page.getByRole('button', { name: 'Entra' }).click()
    await page.waitForURL(/\/profesorat\/c\//)
  }

  test('crear un token de professor: se enseña una vez con la orden de Claude Code, y se puede revocar', async ({ page }) => {
    await entrar(page)
    await page.goto('/profesorat/c/admin/tokens')
    const nom = `Profe e2e ${Date.now()}`

    // Sin asignaturas no deja crearlo
    await page.getByLabel('De qui és').fill(nom)
    await page.getByRole('button', { name: 'Crea el token' }).click()
    await expect(page.getByText('Tria almenys una assignatura.')).toBeVisible()

    await page.locator('.assignatures-curs', { hasText: '6è' }).getByLabel(/Medi/).check()
    await page.getByRole('button', { name: 'Crea el token' }).click()
    const nou = page.locator('.token-nou')
    await expect(nou).toContainText(`Token de ${nom} creat.`)
    const token = await nou.locator('.token-valor').first().textContent()
    expect(token).toMatch(/^pa_[\w-]{40,}$/)
    await expect(nou.locator('.token-valor').nth(1)).toContainText(`claude mcp add --transport http practica`)
    await expect(nou.locator('.token-valor').nth(1)).toContainText(`Bearer ${token}`)

    const fila = page.locator('.taula-tokens tr', { hasText: nom })
    await expect(fila).toContainText('Medi')
    await expect(fila).toContainText('Mai')
    await fila.getByRole('button', { name: 'Revoca' }).click()
    await fila.getByRole('button', { name: 'Sí, revoca' }).click()
    await expect(fila).toContainText('Revocat')

    // Al volver a la pantalla, el token ya no se ve en ninguna parte
    await page.reload()
    await expect(page.locator('.taula-tokens tr', { hasText: nom })).toBeVisible()
    await expect(page.getByText(token)).toHaveCount(0)
  })

  test('los apartados del banco tienen nombre y agrupan las preguntas', async ({ page }) => {
    await entrar(page)
    // Pestaña Preguntes de Expedient 1492: las preguntas, agrupadas por apartado
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const curs = contingut.cursos.find((c) => c.slug === '6-primaria')
    const tema = curs.asignaturas.flatMap((a) => a.modos).find((m) => m.slug === 'expedient-1492')
    await page.goto(`/profesorat/c/curs/${curs.id}/tema/${tema.id}/preguntes`)
    const apartat1 = page.locator('.preguntes-tema h3').first()
    await expect(apartat1).toContainText('1 · Ens situem en el temps')

    await page.getByText('Apartats (8)').click()
    const nom1 = page.getByLabel('Nom de l’apartat 1')
    await expect(nom1).toHaveValue('Ens situem en el temps')
    await nom1.fill('Etapes i segles')
    await page.locator('.editor-apartats').getByRole('button', { name: 'Desa' }).click()
    await expect(page.locator('.editor-apartats').getByRole('status')).toHaveText('Desat.')
    await expect(apartat1).toContainText('1 · Etapes i segles')

    // Un nombre vacío no se guarda
    await nom1.fill('')
    await page.getByLabel('Nom de l’apartat 2').fill('')
    await page.locator('.editor-apartats').getByRole('button', { name: 'Desa' }).click()
    await expect(page.locator('.editor-apartats .camp-error')).toContainText('no té nom')

    await nom1.fill('Ens situem en el temps')
    await page.getByLabel('Nom de l’apartat 2').fill('Un món que canvia')
    await page.locator('.editor-apartats').getByRole('button', { name: 'Desa' }).click()
    await expect(apartat1).toContainText('1 · Ens situem en el temps')
  })
})
