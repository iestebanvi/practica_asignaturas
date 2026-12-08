import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'
import { seguirIndicacions, relacions, PARAULES_COMPLETA, passosPossibles, estatRuta, FRASE_INICI } from '../frontend/src/logic/direccions.js'

// Routes and directions (Anglès): un profesor crea el modo (por la API de la
// consola) y un alumno acierta cada tipo siguiendo las rutas en el mapa.
test.describe('Routes and directions', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea contenido: solo contra el entorno e2e local')
  test.describe.configure({ timeout: 180_000 })

  const TIPOS = ['dir-on-ets', 'dir-quina-ruta', 'dir-completa', 'dir-on-es', 'dir-completa-escrit', 'dir-construeix', 'dir-ordena']
  const RELACIONS = relacions()
  const objecte = (r) => (r.carrers ? `${r.carrers[0]} and ${r.carrers[1]}` : r.b.map((x) => `the ${x.nom}`).join(' and '))
  const destiDe = (t) => t.match(/The (.+?) is on your (left|right)\./)?.[1]

  // Construir: la ruta más corta con los botones (búsqueda en anchura)
  function construir(desti, { malament = false } = {}) {
    let cua = [[FRASE_INICI]]
    for (let prof = 0; prof < 8; prof++) {
      const seguents = []
      for (const frases of cua) {
        for (const p of passosPossibles(frases, desti)) {
          const t = [...frases, p]
          if (!/ is on your /.test(p)) seguents.push(t)
          else if (seguirIndicacions(t.join(' '))?.lloc.nom === desti) {
            // (para fallar a propósito: el otro lado)
            return malament ? [...frases, p.replace(/left|right/, (c) => (c === 'left' ? 'right' : 'left'))] : t
          }
        }
      }
      cua = seguents
    }
    throw new Error(`sin ruta a ${desti}`)
  }

  // Ordenar: el orden que hace el recorrido dibujado en el mapa
  function ordenar(frases, recorregut) {
    function prova(fet, resta) {
      if (!resta.length) return seguirIndicacions(fet.join(' '))?.recorregut.join(' ') === recorregut ? fet : null
      for (const [i, f] of resta.entries()) {
        const t = [...fet, f]
        const altres = resta.filter((_, j) => j !== i)
        // Con la frase final, detrás solo va la que sitúa el lugar
        if (/ is on your /.test(f)) {
          if (seguirIndicacions([...t, ...altres].join(' '))?.recorregut.join(' ') === recorregut) return [...t, ...altres]
          continue
        }
        if (!estatRuta(t)) continue
        const r = prova(t, altres)
        if (r) return r
      }
      return null
    }
    return prova([], frases)
  }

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
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const angles = contingut.cursos.find((c) => c.slug === '6-primaria').asignaturas.find((a) => a.slug === 'angles')
    const res = await page.request.post(`/api/admin/assignatures/${angles.id}/modes`, {
      data: { nombre: 'Routes and directions', slug: 'directions-e2e', operaciones: TIPOS, activo: true },
    })
    expect(res.status()).toBe(201)

    await page.goto('/6-primaria/angles/directions-e2e')
    const vistos = new Set()
    let fallades = 0
    for (let i = 0; i < 120 && vistos.size < 7; i++) {
      const enunciat = page.locator('.zona-exercici [data-enunciat]').first()
      await expect(enunciat).toBeVisible()
      await expect(page.locator('.mapa-ciutat')).toBeVisible()
      const t = (await enunciat.getAttribute('data-enunciat')).trim()
      let m
      if ((m = t.match(/^Describe the route from START to the (.+)\.$/))) {
        // La primera vez, mal a propósito: enseña la ruta buena
        const malament = fallades === 0
        const frases = construir(m[1], { malament })
        for (const f of frases.slice(1)) await page.locator('.ruta-botons').getByRole('button', { name: f, exact: true }).click()
        await expect(page.locator('.ruta-frases li')).toHaveCount(frases.length)
        await page.getByRole('button', { name: 'Comprova' }).click()
        if (malament) {
          fallades++
          await expect(page.locator('.feedback.incorrecto')).toBeVisible()
          await expect(page.locator('.ruta-model')).toContainText(`The ${m[1]} is on your`)
        } else {
          await expect(page.locator('.feedback.correcto'), frases.join(' ')).toBeVisible()
          vistos.add('construeix')
        }
        await page.getByRole('button', { name: /Següent/ }).click()
        continue
      }
      if (t.startsWith('Put the directions in order')) {
        const recorregut = await page.locator('.mapa-ciutat').getAttribute('data-recorregut')
        const frases = (await page.locator('.ruta-botons button').allInnerTexts()).map((o) => o.trim())
        const ordre = ordenar(frases, recorregut)
        expect(ordre, frases.join(' | ')).toBeTruthy()
        for (const f of ordre) await page.locator('.ruta-botons').getByRole('button', { name: f, exact: true }).first().click()
        await page.getByRole('button', { name: 'Comprova' }).click()
        await expect(page.locator('.feedback.correcto'), ordre.join(' ')).toBeVisible()
        vistos.add('ordena')
        await page.getByRole('button', { name: /Següent/ }).click()
        continue
      }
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
    expect([...vistos].sort()).toHaveLength(7)
    await expect(page.locator('.comptador-errors')).toHaveText(String(fallades))
  })
})
