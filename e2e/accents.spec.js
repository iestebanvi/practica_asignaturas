import { test, expect } from '@playwright/test'
import { PASSWORD_E2E } from './entorno.js'
import { analitzar, posicio, parellesVocals, QUE_FORMEN, REGLES_DIFTONGS, RAONS, REGLES_ACCENT, senseAccentGrafic, DIGRAFS_ES_SEPAREN, DIGRAFS_NO_ES_SEPAREN } from '../frontend/src/logic/accents.js'
import { PARAULES, DIERESI } from '../frontend/src/logic/accentsParaules.js'

// Accents (Català): un profesor crea la asignatura y el modo (por la API de
// la consola) y un alumno acierta cada tipo.
test.describe('Català: accents', () => {
  test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL), 'crea contenido: solo contra el entorno e2e local')
  test.describe.configure({ timeout: 180_000 })

  const TIPOS = [
    'cat-tonica',
    'cat-classifica',
    'cat-sillabes',
    'cat-diftong-hiat',
    'cat-diftong-tipus',
    'cat-escriptura',
    'cat-obert-tancat',
    'cat-per-que',
    'cat-dieresi',
    'cat-digrafs',
    'cat-porta-accent',
  ]
  const PER_PARAULA = new Map(PARAULES.map((p) => [analitzar(p).paraula, analitzar(p)]))
  const PER_SENSE_ACCENT = new Map([...PER_PARAULA.values()].map((a) => [senseAccentGrafic(a.paraula), a]))
  const BEN_ESCRITES = new Set([...PER_PARAULA.keys(), ...DIERESI.map(([bona]) => bona)])

  // { tipo, resposta }
  function resoldre(t, opcions) {
    const a = PER_PARAULA.get(t.match(/«(.+?)»/)?.[1])
    let m
    if ((m = t.match(/^«(.+?)» és (aguda|plana|esdrúixola)\. Porta accent\?$/))) {
      return { tipo: 'porta-accent', resposta: PER_SENSE_ACCENT.get(m[1]).ambAccent ? 'Sí' : 'No' }
    }
    if ((m = t.match(/^Quina d'aquestes paraules (agudes|planes) (porta|no porta) accent\?$/))) {
      return { tipo: 'porta-accent', resposta: opcions.find((o) => PER_SENSE_ACCENT.get(o).ambAccent === (m[2] === 'porta')) }
    }
    const reglaAccent = REGLES_ACCENT.find(([e]) => e === t)
    if (reglaAccent) return { tipo: 'porta-accent', resposta: reglaAccent[1] }
    if ((m = t.match(/^Quina d'aquestes paraules és (aguda|plana|esdrúixola)\?$/))) {
      return { tipo: 'classifica', resposta: opcions.find((o) => posicio(PER_PARAULA.get(o)) === m[1]) }
    }
    if (t.startsWith('Completa amb la vocal tònica')) {
      const buit = t.split(' ').at(-1)
      return { tipo: 'obert-tancat', resposta: opcions.find((o) => BEN_ESCRITES.has(buit.replace('_', o))) }
    }
    if ((m = t.match(/^El dígraf «(.+)»…$/))) return { tipo: 'digrafs', resposta: DIGRAFS_ES_SEPAREN.includes(m[1]) ? 'es separa' : 'no es separa' }
    if (t.startsWith("Quin d'aquests dígrafs")) {
      const llista = t.includes('no es separa') ? DIGRAFS_NO_ES_SEPAREN : DIGRAFS_ES_SEPAREN
      return { tipo: 'digrafs', resposta: opcions.find((o) => llista.includes(o)) }
    }
    if (t.includes("Fixa't en el dígraf")) return { tipo: 'digrafs', resposta: a.sillabes.join('-') }
    if (t.startsWith('Quina és la síl·laba tònica')) return { tipo: 'tonica', resposta: a.sillabes[a.tonica] }
    if (t.includes("Fixa't en les vocals")) return { tipo: 'diftong-hiat', resposta: a.sillabes.join('-') }
    if (t.startsWith('Com se separa')) return { tipo: 'sillabes', resposta: a.sillabes.join('-') }
    if ((m = t.match(/^El diftong «(.+?)» de «(.+?)»/))) {
      return { tipo: 'diftong-tipus', resposta: parellesVocals(PER_PARAULA.get(m[2])).find((p) => p.vocals === m[1] && p.classe).classe }
    }
    if ((m = t.match(/les vocals «(.+?)» formen…$/))) {
      const tipus = parellesVocals(a).filter((p) => p.vocals === m[1]).map((p) => QUE_FORMEN[p.tipus])
      return { tipo: 'diftong-hiat', resposta: opcions.find((o) => tipus.includes(o)) }
    }
    const regla = REGLES_DIFTONGS.find(([e]) => e === t)
    if (regla) return { tipo: 'diftong-hiat', resposta: regla[1] }
    if ((m = t.match(/^Quina d'aquestes paraules té (un hiat|un diftong)\?$/))) {
      const tipus = m[1] === 'un hiat' ? 'hiat' : 'diftong'
      return { tipo: 'diftong-hiat', resposta: opcions.find((o) => parellesVocals(PER_PARAULA.get(o)).every((p) => p.tipus === tipus)) }
    }
    if (t.endsWith('és…')) return { tipo: 'classifica', resposta: posicio(a) }
    if (t.startsWith('Quin accent porta?')) {
      const buit = t.split(' ').at(-1)
      return { tipo: 'obert-tancat', resposta: opcions.find((o) => BEN_ESCRITES.has(buit.replace('_', o))) }
    }
    if (t.startsWith('Per què')) {
      const r = a.ambAccent
        ? { aguda: RAONS.agudaAmb, plana: RAONS.planaAmb, esdrúixola: RAONS.esdruixola }[posicio(a)]
        : { aguda: RAONS.agudaSense, plana: RAONS.planaSense }[posicio(a)]
      return { tipo: 'per-que', resposta: r }
    }
    // "Quina paraula està ben escrita?" (accent o dièresi)
    const bona = opcions.find((o) => BEN_ESCRITES.has(o))
    return { tipo: DIERESI.some(([b, d]) => opcions.includes(b) && opcions.includes(d)) ? 'dieresi' : 'escriptura', resposta: bona }
  }

  test('el profesor crea Català › Accents y un alumno acierta cada tipo', async ({ page }) => {
    await page.goto('/profesorat')
    await page.getByLabel('Contrasenya').fill(PASSWORD_E2E)
    await page.getByRole('button', { name: 'Entra' }).click()
    // Se entra a la consola nueva; estos tests son de la antigua
    await page.waitForURL(/\/profesorat\/c\//)
    await page.goto('/profesorat/consola')
    await expect(page.getByRole('navigation', { name: 'Contingut' })).toBeVisible()
    const contingut = await (await page.request.get('/api/admin/contingut')).json()
    const curs = contingut.cursos.find((c) => c.slug === '6-primaria')
    let catala = curs.asignaturas.find((a) => a.slug === 'catala-e2e')
    if (!catala) {
      const r = await page.request.post(`/api/admin/cursos/${curs.id}/assignatures`, {
        data: { nombre: 'Català', slug: 'catala-e2e', icono: '✏️', color: '#ffa726', activo: true },
      })
      expect(r.status()).toBe(201)
      catala = await r.json()
    }
    const res = await page.request.post(`/api/admin/assignatures/${catala.id}/modes`, {
      data: { nombre: 'Accents', slug: 'accents-e2e', operaciones: TIPOS, activo: true },
    })
    expect(res.status()).toBe(201)

    await page.goto('/6-primaria/catala-e2e/accents-e2e')
    const vistos = new Set()
    for (let i = 0; i < 180 && vistos.size < 11; i++) {
      const enunciat = page.locator('.zona-exercici [data-enunciat]').first()
      await expect(enunciat).toBeVisible()
      const t = (await enunciat.getAttribute('data-enunciat')).trim()
      const opcions = (await page.locator('.opciones button').allInnerTexts()).map((o) => o.trim())
      const { tipo, resposta } = resoldre(t, opcions)
      vistos.add(tipo)
      await page.getByRole('button', { name: resposta, exact: true }).click()
      await expect(page.locator('.feedback.correcto'), `${t} → ${resposta}`).toBeVisible()
      await expect(page.locator('.feedback')).toHaveCount(0)
    }
    expect(vistos.size).toBe(11)
    await expect(page.locator('.comptador-errors')).toHaveText('0')
  })
})
