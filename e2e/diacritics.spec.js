import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'
import {
  FRASES,
  PARELLES,
  REGLES_DIACRITICS,
  CAP,
  llegirFrase,
  ambBuits,
  contraria,
  portaAccent,
} from '../frontend/src/logic/diacritics.js'

// Diacrítics (Català): un profesor crea el modo (por la API de la consola) y
// un alumno acierta cada tipo.
test.describe('Català: diacrítics', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea contenido: solo contra el entorno e2e local')
  test.describe.configure({ timeout: 180_000 })

  const TIPOS = ['cat-diacritic-frase', 'cat-diacritic-significat', 'cat-diacritic-dos', 'cat-diacritic-troba', 'cat-diacritic-regles']

  // Todas las preguntas posibles de frases → respuesta
  const RESPOSTES = new Map()
  for (const frase of FRASES) {
    const f = llegirFrase(frase)
    f.forats.forEach((x, k) => {
      RESPOSTES.set(ambBuits(f, [k]), { tipo: 'frase', resposta: x.correcta })
      f.forats.forEach((y, j) => {
        if (j > k) RESPOSTES.set(ambBuits(f, [k, j]), { tipo: 'dos', resposta: `${x.correcta} … ${y.correcta}` })
      })
    })
    const amb = f.forats.find((x) => portaAccent(x.correcta))
    RESPOSTES.set(`Quina paraula ha de portar accent? «${ambBuits(f, [], { treureAccents: true })}»`, {
      tipo: 'troba',
      resposta: amb ? contraria(amb.correcta).toLowerCase() : CAP,
    })
  }

  function resoldre(t) {
    if (RESPOSTES.has(t)) return RESPOSTES.get(t)
    const regla = REGLES_DIACRITICS.find(([e]) => e === t)
    if (regla) return { tipo: 'regles', resposta: regla[1] }
    let m
    if ((m = t.match(/^«(.+)», (amb|sense) accent, vol dir…$/))) {
      const p = PARELLES.find((x) => x[m[2] === 'amb' ? 0 : 1] === m[1])
      return { tipo: 'significat', resposta: p[m[2] === 'amb' ? 2 : 3] }
    }
    const vol = t.match(/^Quina paraula vol dir «(.+)»\?$/)[1]
    const p = PARELLES.find((x) => x[2] === vol || x[3] === vol)
    return { tipo: 'significat', resposta: p[2] === vol ? p[0] : p[1] }
  }

  test('el profesor crea el modo y un alumno acierta cada tipo', async ({ page }) => {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD_E2E)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const curs = contingut.cursos.find((c) => c.slug === '6-primaria')
    let catala = curs.asignaturas.find((a) => a.slug === 'catala-dia-e2e')
    if (!catala) {
      const r = await page.request.post(`/api/admin/cursos/${curs.id}/assignatures`, {
        data: { nombre: 'Català (diacrítics)', slug: 'catala-dia-e2e', icono: '✏️', color: '#ffa726', activo: true },
      })
      expect(r.status()).toBe(201)
      catala = await r.json()
    }
    const res = await page.request.post(`/api/admin/assignatures/${catala.id}/modes`, {
      data: { nombre: 'Diacrítics', slug: 'diacritics-e2e', operaciones: TIPOS, activo: true },
    })
    expect(res.status()).toBe(201)

    await page.goto('/6-primaria/catala-dia-e2e/diacritics-e2e')
    const vistos = new Set()
    for (let i = 0; i < 100 && vistos.size < 5; i++) {
      const enunciat = page.locator('.zona-exercici [data-enunciat]').first()
      await expect(enunciat).toBeVisible()
      const t = (await enunciat.getAttribute('data-enunciat')).trim()
      const { tipo, resposta } = resoldre(t)
      vistos.add(tipo)
      await page.getByRole('button', { name: resposta, exact: true }).click()
      await expect(page.locator('.feedback.correcto'), `${t} → ${resposta}`).toBeVisible()
      await expect(page.locator('.feedback')).toHaveCount(0)
    }
    expect(vistos.size).toBe(5)
    await expect(page.locator('.comptador-errors')).toHaveText('0')
  })
})
