import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'
import { seguirIndicacions, relacions, PARAULES_COMPLETA } from '../frontend/src/logic/direccions.js'

// Routes and directions (Anglès): un profesor crea el modo (por la API de la
// consola) y un alumno acierta cada tipo siguiendo las rutas en el mapa.
test.describe('Routes and directions', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea contenido: solo contra el entorno e2e local')
  test.describe.configure({ timeout: 180_000 })

  const TIPOS = ['dir-on-ets', 'dir-quina-ruta', 'dir-completa', 'dir-on-es', 'dir-completa-escrit']
  const RELACIONS = relacions()
  const objecte = (r) => (r.carrers ? `${r.carrers[0]} and ${r.carrers[1]}` : r.b.map((x) => `the ${x.nom}`).join(' and '))
  const destiDe = (t) => t.match(/The (.+?) is on your (left|right)\./)?.[1]

  // { tipo, resposta, escrita? }
  function resoldre(t, opcions) {
    let m
    if (t.startsWith('You are at START.')) {
      return { tipo: 'on-ets', resposta: seguirIndicacions(t.replace(/^You are at START\. /, '').replace(/ Where are you\?$/, '')).lloc.nom }
    }
    if ((m = t.match(/Which directions take you from START to the (.+)\?$/))) {
      return { tipo: 'quina-ruta', resposta: opcions.find((o) => seguirIndicacions(o)?.lloc.nom === m[1]) }
    }
    if ((m = t.match(/^Look at the map\. The (.+) is ___ (.+)\.$/))) {
      return { tipo: 'on-es', resposta: RELACIONS.find((r) => r.a.nom === m[1] && objecte(r) === m[2]).prep }
    }
    if ((m = t.match(/^Look at the map\. What is (next to|opposite|between) (.+)\?$/))) {
      return { tipo: 'on-es', resposta: RELACIONS.find((r) => r.prep === m[1] && !r.carrers && objecte(r) === m[2]).a.nom }
    }
    // Completa: la palabra con la que se llega al destino
    const totes = opcions.length ? opcions : Object.values(PARAULES_COMPLETA).flat()
    const encerts = totes.filter((p) => {
      const omplert = t.replace('___', p)
      const desti = destiDe(omplert)
      const r = seguirIndicacions(omplert)
      return r && (!desti || r.lloc.nom === desti)
    })
    return { tipo: opcions.length ? 'completa' : 'completa-escrit', resposta: encerts[0], escrita: !opcions.length }
  }

  test('el profesor crea el modo y un alumno acierta cada tipo', async ({ page }) => {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD_E2E)
    await page.getByRole('button', { name: 'Entra' }).click()
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const angles = contingut.cursos.find((c) => c.slug === '6-primaria').asignaturas.find((a) => a.slug === 'angles')
    const res = await page.request.post(`/api/admin/assignatures/${angles.id}/modes`, {
      data: { nombre: 'Routes and directions', slug: 'directions-e2e', operaciones: TIPOS, activo: true },
    })
    expect(res.status()).toBe(201)

    await page.goto('/6-primaria/angles/directions-e2e')
    const vistos = new Set()
    for (let i = 0; i < 80 && vistos.size < 5; i++) {
      const enunciat = page.locator('.zona-exercici [data-enunciat]').first()
      await expect(enunciat).toBeVisible()
      await expect(page.locator('.mapa-ciutat')).toBeVisible()
      const t = (await enunciat.getAttribute('data-enunciat')).trim()
      const opcions = (await page.locator('.opciones button').allInnerTexts()).map((o) => o.trim())
      const { tipo, resposta, escrita } = resoldre(t, opcions)
      vistos.add(tipo)
      if (escrita) {
        await page.locator('.ejercicio input').fill(resposta)
        await page.getByRole('button', { name: 'Comprova' }).click()
      } else {
        await page.getByRole('button', { name: resposta, exact: true }).click()
      }
      await expect(page.locator('.feedback.correcto'), `${t} → ${resposta}`).toBeVisible()
      await expect(page.locator('.feedback')).toHaveCount(0)
    }
    expect(vistos.size).toBe(5)
    await expect(page.locator('.comptador-errors')).toHaveText('0')
  })
})
