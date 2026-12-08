import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'
import * as Nom from '../frontend/src/logic/castellaNom.js'
import * as Det from '../frontend/src/logic/castellaDeterminants.js'
import * as Sn from '../frontend/src/logic/castellaSintagma.js'

// Castellà (6è): un profesor crea la asignatura y los tres modos (por la API
// de la consola) y un alumno acierta cada tipo; las respuestas se sacan de
// las listas de cada tipo.
test.describe('Castellà: nombres, determinantes y sintagma nominal', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea contenido: solo contra el entorno e2e local')
  test.describe.configure({ timeout: 300_000 })

  const MODES = {
    'nom-adjectiu-e2e': ['cas-categoria', 'cas-nombre-clase', 'cas-genero-numero', 'cas-grado', 'cas-forma-adjetivo', 'cas-intensivo', 'cas-subraya', 'cas-forma-adjetivo-escrit', 'cas-intensivo-escrit'],
    'determinants-e2e': ['cas-det-tipo', 'cas-det-significat', 'cas-det-completa', 'cas-det-tabla', 'cas-det-intrus', 'cas-det-tabla-escrit'],
    'sintagma-e2e': ['cas-sn-nucleo', 'cas-sn-part', 'cas-sn-complement', 'cas-sn-nucli-tipus', 'cas-sn-refereix', 'cas-sn-canvia', 'cas-sn-canvia-escrit'],
  }

  const destacats = (t) => [...t.matchAll(/«([^»]+)»/g)].map((m) => m[1])
  const GRAU = (e) =>
    e.startsWith('más ') ? 'comparativo de superioridad' : e.startsWith('tan ') ? 'comparativo de igualdad' : e.startsWith('menos ') ? 'comparativo de inferioridad' : /^(muy |super)|ísimo$/.test(e) ? 'superlativo' : 'positivo'
  const PRONOMS = ['yo', 'tú', 'él', 'ella', 'nosotros', 'vosotros', 'ellos', 'ellas']

  // → { tipo, resposta }
  function resoldre(t, opcions) {
    const [d1, d2] = destacats(t)
    let m
    // El nombre y el adjetivo
    if ((m = t.match(/^¿Qué es «(.+)»\?$/))) return { tipo: 'categoria', resposta: Nom.CATEGORIES[Nom.FAMILIES.find((f) => f.includes(m[1])).indexOf(m[1])] }
    if ((m = t.match(/^¿Cuál es el (nombre|verbo|adjetivo) de la familia de «(.+)»\?$/))) return { tipo: 'categoria', resposta: Nom.FAMILIES.find((f) => f.includes(m[2]))[Nom.CATEGORIES.indexOf(m[1])] }
    if (t.startsWith('El nombre «')) {
      if (opcions.includes('propio')) return { tipo: 'clase', resposta: Nom.PROPIS.includes(d1) ? 'propio' : 'común' }
      if (opcions.includes('colectivo')) return { tipo: 'clase', resposta: Nom.COLECTIUS.includes(d1) ? 'colectivo' : 'individual' }
      return { tipo: 'clase', resposta: Nom.ABSTRACTES.includes(d1) ? 'abstracto' : 'concreto' }
    }
    if (t.includes('¿Cómo se forma el femenino?')) return { tipo: 'genero', resposta: Object.keys(Nom.FORMES_FEMENI).find((k) => Nom.FORMES_FEMENI[k].some(([a, b]) => a === d1 && b === d2)) }
    if (t.startsWith('¿Cómo se forma el plural')) return { tipo: 'genero', resposta: Object.keys(Nom.FORMES_PLURAL).find((k) => Nom.FORMES_PLURAL[k].includes(d1)) }
    if (t.startsWith('¿En qué grado está')) return { tipo: 'grado', resposta: GRAU(d1) }
    if (/^(Elige|Escribe) el gentilicio|^Forma un adjetivo/.test(t)) {
      const fila = Object.values(Nom.ADJECTIUS_FORMATS).flat().find(([base]) => base === d1)
      return { tipo: opcions.length ? 'forma' : 'forma-escrit', resposta: fila[1] }
    }
    if (t.startsWith('¿Cuál es el prefijo intensivo')) return { tipo: 'intensivo', resposta: Nom.AMB_PREFIX.find(([p]) => p === d1)[1] }
    if (t.startsWith('Superlativo de')) return { tipo: opcions.length ? 'intensivo' : 'intensivo-escrit', resposta: Nom.SUPERLATIUS_DIFICILS.find(([a]) => a === d1)[1] }
    if ((m = t.match(/^(.+) ¿Qué palabra es un (sustantivo|adjetivo)\?$/))) {
      const { paraules } = Nom.llegirFraseSubraya(Nom.FRASES_SUBRAYA.find((f) => Nom.llegirFraseSubraya(f).text === m[1]))
      const cat = m[2] === 'sustantivo' ? 'N' : 'A'
      return { tipo: 'subraya', resposta: opcions.find((o) => paraules.some((x) => x.p === o && x.cat === cat)) }
    }
    // Los determinantes
    if ((m = t.match(/tipo de determinante es «(.+)»\?$/))) return { tipo: 'det-tipo', resposta: Det.PER_FORMA.get(m[1].toLowerCase()).tipus }
    if ((m = t.match(/¿qué indica «(.+)»\?$/))) return { tipo: 'det-significat', resposta: Det.significatDe(Det.PER_FORMA.get(m[1])) }
    if ((m = t.match(/___.*\((artículo|demostrativo|posesivo|numeral|indefinido)\)$/))) return { tipo: 'det-completa', resposta: opcions.find((o) => Det.PER_FORMA.get(o.toLowerCase()).tipus === m[1]) }
    if ((m = t.match(/^Determinante demostrativo, (masculino|femenino) (singular|plural), (.+):$/))) {
      const d = Det.DETERMINANTS.find((x) => x.tipus === 'demostrativo' && x.gen === m[1][0] && x.num === m[2][0] && x.distancia === m[3])
      return { tipo: opcions.length ? 'det-tabla' : 'det-tabla-escrit', resposta: d.forma }
    }
    if ((m = t.match(/^Determinante posesivo de «(.+)», (una cosa|varias cosas)(?: \((masculino|femenino)\))?:$/))) {
      const d = Det.DETERMINANTS.find((x) => x.tipus === 'posesivo' && x.de === m[1] && x.num === (m[2] === 'una cosa' ? 's' : 'p') && (m[3] ? x.gen === m[3][0] : x.gen === '*'))
      return { tipo: opcions.length ? 'det-tabla' : 'det-tabla-escrit', resposta: d.forma }
    }
    if ((m = t.match(/^¿Cuál NO es (?:un determinante (\S+)|un (artículo))\?$/))) {
      const tipus = m[1] ?? m[2]
      return { tipo: 'det-intrus', resposta: opcions.find((o) => Det.PER_FORMA.get(o).tipus !== tipus) }
    }
    // El sintagma nominal
    const sintagma = (text) => Sn.SINTAGMES.map(Sn.llegirSintagma).find((p) => p.map((x) => x.t).join(' ') === text)
    if (t.startsWith('¿Cuál es el núcleo de')) return { tipo: 'sn-nucleo', resposta: sintagma(d1).find((x) => Sn.NUCLIS.has(x.et)).t }
    if (t.includes(', el núcleo «')) {
      const tipus = PRONOMS.includes(d2.toLowerCase()) ? 'pronombre personal' : d2[0] === d2[0].toUpperCase() ? 'nombre propio' : 'nombre común'
      return { tipo: 'sn-nucli-tipus', resposta: tipus }
    }
    if (/^En «.+», «.+» es…$/.test(t)) return { tipo: opcions.length === 3 ? 'sn-complement' : 'sn-part', resposta: Sn.NOM_PART[sintagma(d1).find((x) => x.t === d2).et] }
    if ((m = t.match(/^(.+) ¿A qué nombre se refiere «(.+)»\?$/))) return { tipo: 'sn-refereix', resposta: Sn.REFERENCIES.find(([f, c]) => f === m[1] && c === m[2])[2] }
    if ((m = t.match(/^(.+) «(.+)» → /))) return { tipo: opcions.length ? 'sn-canvia' : 'sn-canvia-escrit', resposta: Sn.CANVIS.find(([n, c]) => n === m[1] && c === m[2])[2] }
    throw new Error(`no sé resolver: ${t}`)
  }

  test('el profesor crea Castellà y sus modos, y un alumno acierta cada tipo', async ({ page }) => {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD_E2E)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const curs = contingut.cursos.find((c) => c.slug === '6-primaria')
    const r = await page.request.post(`/api/admin/cursos/${curs.id}/assignatures`, {
      data: { nombre: 'Castellà', slug: 'castella-e2e', icono: '📘', color: '#ef5350', activo: true },
    })
    expect(r.status()).toBe(201)
    const castella = await r.json()
    for (const [slug, operaciones] of Object.entries(MODES)) {
      const res = await page.request.post(`/api/admin/assignatures/${castella.id}/modes`, { data: { nombre: slug, slug, operaciones, activo: true } })
      expect(res.status()).toBe(201)
    }

    for (const [slug, tipus] of Object.entries(MODES)) {
      await page.goto(`/6-primaria/castella-e2e/${slug}`)
      const vistos = new Set()
      const esperats = new Set(tipus.map((t) => t.replace(/^cas-/, '').replace(/^(genero)-numero$/, '$1').replace(/^nombre-clase$/, 'clase').replace(/^forma-adjetivo/, 'forma')))
      for (let i = 0; i < 150 && vistos.size < esperats.size; i++) {
        const enunciat = page.locator('.zona-exercici [data-enunciat]').first()
        await expect(enunciat).toBeVisible()
        const t = (await enunciat.getAttribute('data-enunciat')).trim()
        const opcions = (await page.locator('.opciones button').allInnerTexts()).map((o) => o.trim())
        const { tipo, resposta } = resoldre(t, opcions)
        expect(resposta, t).toBeTruthy()
        vistos.add(tipo)
        if (opcions.length) {
          await page.locator('.opciones').getByRole('button', { name: resposta, exact: true }).click()
        } else {
          await page.locator('.ejercicio input').fill(resposta)
          await page.getByRole('button', { name: 'Comprova' }).click()
        }
        await expect(page.locator('.feedback.correcto'), `${t} → ${resposta}`).toBeVisible()
        await expect(page.locator('.feedback')).toHaveCount(0)
      }
      expect([...vistos].sort(), slug).toEqual([...esperats].sort())
      await expect(page.locator('.comptador-errors')).toHaveText('0')
    }
  })
})
