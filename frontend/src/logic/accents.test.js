import { describe, it, expect } from 'vitest'
import {
  analitzar,
  posicio,
  portaAccent,
  diftongsIHiats,
  RAONS,
  generarCatTonica,
  generarCatClassifica,
  generarCatSillabes,
  generarCatDiftongHiat,
  generarCatDiftongTipus,
  generarCatEscriptura,
  generarCatObertTancat,
  generarCatPerQue,
  generarCatDieresi,
  generarCatDigrafs,
  digrafsDe,
  parellesVocals,
  QUE_FORMEN,
  REGLES_DIFTONGS,
  generarCatPortaAccent,
  REGLES_ACCENT,
  esTrampa,
  senseAccentGrafic,
  VOCALS_TONIQUES,
  DIGRAFS_ES_SEPAREN,
  DIGRAFS_NO_ES_SEPAREN,
} from './accents.js'
import { PARAULES, DIERESI } from './accentsParaules.js'

const VECES = 400
const repetir = (fn) => Array.from({ length: VECES }, fn)
const VOCAL = /[aeiouàèéíòóúïü]/

function opcionsBones(ej) {
  expect(ej.opciones, ej.enunciado).toContain(ej.respuesta)
  expect(new Set(ej.opciones).size, ej.opciones.join(' | ')).toBe(ej.opciones.length)
}

describe('lista de palabras (normas del IEC)', () => {
  it('sin repetidas', () => {
    const paraules = PARAULES.map((p) => analitzar(p).paraula)
    expect(new Set(paraules).size).toBe(paraules.length)
  })

  for (const entrada of PARAULES) {
    it(entrada, () => {
      const a = analitzar(entrada)
      expect(a.tonica, 'sin sílaba tónica (falta el *)').toBeGreaterThanOrEqual(0)
      for (const s of a.sillabes) expect(s, 'sílaba sin vocal').toMatch(VOCAL)
      const accents = a.paraula.match(/[àèéíòóú]/g) ?? []
      expect(accents.length, 'más de un acento').toBeLessThanOrEqual(1)
      expect(a.paraula, 'acentos que no existen en catalán').not.toMatch(/[áìùÀ-Ü]/)
      if (accents.length) {
        expect(entrada, 'con acento gráfico no hace falta el *').not.toContain('*')
        expect(a.sillabes[a.tonica]).toContain(accents[0])
      }
      // La norma: lleva acento si y solo si le toca
      expect(portaAccent(a), `${a.paraula} (${posicio(a)})`).toBe(a.ambAccent)
    })
  }
})

describe('análisis', () => {
  it('posición de la tónica', () => {
    expect(posicio(analitzar('ca-mi-ó'))).toBe('aguda')
    expect(posicio(analitzar('*tau-la'))).toBe('plana')
    expect(posicio(analitzar('mú-si-ca'))).toBe('esdrúixola')
    expect(posicio(analitzar('fa-mí-li-a'))).toBe('esdrúixola')
  })

  it('la palabra entera: ela geminada y sin marcas', () => {
    expect(analitzar('síl-la-ba').paraula).toBe('síl·laba')
    expect(analitzar('car-re-*te-ra').paraula).toBe('carretera')
  })

  it('diptongos e hiatos (los errores típicos del dossier)', () => {
    const dh = (p) => diftongsIHiats(analitzar(p))
    expect(dh('te-*a-tre')).toEqual({ diftongs: [], hiats: 1 })
    expect(dh('po-*e-ma')).toEqual({ diftongs: [], hiats: 1 })
    expect(dh('pi-*a-no')).toEqual({ diftongs: [], hiats: 1 })
    expect(dh('*tau-la')).toEqual({ diftongs: ['decreixent'], hiats: 0 })
    expect(dh('*qua-dre')).toEqual({ diftongs: ['creixent'], hiats: 0 })
    expect(dh('pin-güí')).toEqual({ diftongs: ['creixent'], hiats: 0 })
    expect(dh('ai-xò')).toEqual({ diftongs: [], hiats: 0 }) // la i de ix no suena
    expect(dh('co-ixí')).toEqual({ diftongs: [], hiats: 0 })
    expect(dh('*es-quí')).toEqual({ diftongs: [], hiats: 0 }) // la u de qui no suena
  })

  it('diptongos crecientes: los tres casos del dossier', () => {
    const p = (x) => parellesVocals(analitzar(x)).map((q) => [q.vocals, q.tipus, q.classe ?? null])
    expect(p('*qua-tre')).toEqual([['ua', 'diftong', 'creixent']])
    expect(p('*no-ies')).toEqual([['ie', 'diftong', 'creixent']]) // tres vocals: no és hiat
    expect(p('*mo-uen')).toEqual([['ue', 'diftong', 'creixent']])
    expect(p('io-*gurt')).toEqual([['io', 'diftong', 'creixent']]) // a principi de paraula
    expect(p('hau-*ri-a')).toEqual([['au', 'diftong', 'decreixent'], ['ia', 'hiat', null]])
    expect(p('gui-*tar-ra')).toEqual([['ui', 'muda', null]])
    expect(p('*cai-xa')).toEqual([])
    expect(p('ve-*ï-na')).toEqual([['eï', 'hiat', null]])
  })

  it('agudas acabadas en diptongo decreciente: sin acento', () => {
    for (const p of ['a-*vui', 're-*mei', 'di-*jous', 'es-*tiu']) expect(portaAccent(analitzar(p))).toBe(false)
  })
})

describe('generadores', () => {
  const paraules = new Set(PARAULES.map((p) => analitzar(p).paraula))

  it('síl·laba tònica', () => {
    for (const ej of repetir(generarCatTonica)) {
      opcionsBones(ej)
      const p = ej.enunciado.match(/«(.+)»/)[1]
      const a = analitzar(PARAULES.find((x) => analitzar(x).paraula === p))
      expect(ej.respuesta).toBe(a.sillabes[a.tonica])
    }
  })

  it('aguda, plana o esdrúixola: salen las tres', () => {
    const r = new Set(repetir(generarCatClassifica).filter((ej) => ej.enunciado.endsWith('és…')).map((ej) => (opcionsBones(ej), ej.respuesta)))
    expect(r).toEqual(new Set(['aguda', 'plana', 'esdrúixola']))
  })

  it('separar en sílabas: tres opciones, la correcta y dos que no lo son', () => {
    for (const ej of repetir(generarCatSillabes)) {
      opcionsBones(ej)
      expect(ej.opciones).toHaveLength(3)
      const p = ej.enunciado.match(/«(.+)»/)[1]
      expect(ej.respuesta.replace(/l-l/g, 'l·l').replace(/-/g, '')).toBe(p)
      for (const o of ej.opciones) expect(o.replace(/-/g, '')).toBe(p.replace('·', ''))
    }
    // el error "a la castellana" con la rr
    const carretera = repetir(generarCatSillabes).find((e) => e.respuesta === 'car-re-te-ra')
    if (carretera) expect(carretera.opciones).toContain('ca-rre-te-ra')
  })

  it('diftongs i hiats: las cuatro variantes, siempre bien resueltas', () => {
    const vistes = new Set()
    const respostesVocals = new Set()
    const entrada = (p) => analitzar(PARAULES.find((x) => analitzar(x).paraula === p))
    for (const ej of repetir(generarCatDiftongHiat)) {
      opcionsBones(ej)
      let m
      if ((m = ej.enunciado.match(/^A «(.+?)», les vocals «(.+?)» formen…$/))) {
        vistes.add('vocals')
        const p = parellesVocals(entrada(m[1])).find((x) => x.vocals === m[2] && QUE_FORMEN[x.tipus] === ej.respuesta)
        expect(p, ej.enunciado).toBeTruthy()
        respostesVocals.add(ej.respuesta)
      } else if ((m = ej.enunciado.match(/^Com se separa «(.+?)»\? Fixa't en les vocals «(.+?)»\.$/))) {
        vistes.add('separa')
        expect(ej.opciones).toHaveLength(2)
        expect(ej.respuesta).toBe(entrada(m[1]).sillabes.join('-'))
      } else if (ej.enunciado.startsWith("Quina d'aquestes paraules")) {
        vistes.add('intrus')
        const tipus = ej.enunciado.includes('hiat') ? 'hiat' : 'diftong'
        for (const o of ej.opciones) {
          const ps = parellesVocals(entrada(o))
          expect(ps.every((p) => p.tipus === (o === ej.respuesta ? tipus : tipus === 'hiat' ? 'diftong' : 'hiat')), o).toBe(true)
        }
      } else {
        vistes.add('regla')
        expect(REGLES_DIFTONGS.find(([e]) => e === ej.enunciado)[1]).toBe(ej.respuesta)
      }
    }
    expect(vistes.size).toBe(4)
    expect(respostesVocals).toEqual(new Set(Object.values(QUE_FORMEN)))
  })

  it('creixent o decreixent: salen los tres casos de creixent', () => {
    const paraules = new Set()
    for (const ej of repetir(generarCatDiftongTipus)) {
      opcionsBones(ej)
      const [, vocals, p] = ej.enunciado.match(/^El diftong «(.+?)» de «(.+?)» és…$/)
      const entradaP = PARAULES.find((x) => analitzar(x).paraula === p)
      expect(parellesVocals(analitzar(entradaP)).some((x) => x.vocals === vocals && x.classe === ej.respuesta)).toBe(true)
      if (ej.respuesta === 'creixent') paraules.add(p)
    }
    // gu/qu, tres vocals, a principi de paraula
    expect([...paraules].some((p) => /[gq][uü]/.test(p))).toBe(true)
    expect([...paraules].some((p) => ['noies', 'mouen', 'noia', 'iaia'].includes(p))).toBe(true)
    expect([...paraules].some((p) => ['iogurt', 'ianqui', 'iaia'].includes(p))).toBe(true)
  })

  it('com s’escriu: la correcta es de la lista y las otras no', () => {
    for (const ej of repetir(generarCatEscriptura)) {
      opcionsBones(ej)
      expect(ej.opciones).toHaveLength(3)
      expect(paraules.has(ej.respuesta)).toBe(true)
      for (const o of ej.opciones.filter((x) => x !== ej.respuesta)) expect(paraules.has(o), o).toBe(false)
    }
  })

  it('accent obert o tancat', () => {
    for (const ej of repetir(generarCatObertTancat)) {
      opcionsBones(ej)
      expect(paraules.has(ej.enunciado.split(' ').at(-1).replace('_', ej.respuesta))).toBe(true)
    }
  })

  it('per què porta (o no) accent: la razón coincide con la norma', () => {
    for (const ej of repetir(generarCatPerQue)) {
      opcionsBones(ej)
      const p = ej.enunciado.match(/«(.+)»/)[1]
      const a = analitzar(PARAULES.find((x) => analitzar(x).paraula === p))
      const esperada = a.ambAccent
        ? { aguda: RAONS.agudaAmb, plana: RAONS.planaAmb, esdrúixola: RAONS.esdruixola }[posicio(a)]
        : { aguda: RAONS.agudaSense, plana: RAONS.planaSense }[posicio(a)]
      expect(ej.respuesta, p).toBe(esperada)
    }
  })

  it('dièresi', () => {
    for (const [bona, dolenta] of DIERESI) expect(bona).not.toBe(dolenta)
    for (const ej of repetir(generarCatDieresi)) opcionsBones(ej)
  })

  it('dígrafs: detección en las palabras', () => {
    const d = (p) => digrafsDe(analitzar(p)).map(({ digraf, separa, erronia }) => [digraf, separa, erronia])
    expect(d('*cot-xe')).toEqual([['tx', true, 'co-txe']])
    expect(d('col-*le-gi')).toEqual([['l·l', true, 'co-l·le-gi']])
    expect(d('*bat-lle')).toEqual([['tll', true, 'ba-tlle']])
    expect(d('pis-*ci-na')).toEqual([['sc', true, 'pi-sci-na']])
    expect(d('cas-*ta-nya')).toEqual([['ny', false, 'cas-tan-ya']])
    expect(d('ga-*lli-na')).toEqual([['ll', false, 'gal-li-na']])
    expect(d('a-*quell')).toEqual([['qu', false, 'aq-uell']])
    expect(d('per-ru-*quer')).toEqual([['rr', true, 'pe-rru-quer'], ['qu', false, 'per-ruq-uer']])
    expect(d('*llen-gua')).toEqual([]) // gua: la u suena, no es dígraf
    expect(d('es-*port')).toEqual([])
  })

  it('dígrafs: las tres variantes, siempre bien resueltas', () => {
    const vistes = new Set()
    for (const ej of repetir(generarCatDigrafs)) {
      opcionsBones(ej)
      let m
      if ((m = ej.enunciado.match(/^El dígraf «(.+)»…$/))) {
        vistes.add('regla')
        expect(ej.respuesta).toBe(DIGRAFS_ES_SEPAREN.includes(m[1]) ? 'es separa' : 'no es separa')
      } else if ((m = ej.enunciado.match(/^Com se separa «(.+)»\? Fixa't en el dígraf «(.+)»\.$/))) {
        vistes.add('paraula')
        expect(ej.opciones).toHaveLength(2)
        const entrada = PARAULES.find((x) => analitzar(x).paraula === m[1])
        expect(ej.respuesta).toBe(analitzar(entrada).sillabes.join('-'))
      } else {
        vistes.add('intrus')
        const separa = !ej.enunciado.includes('no es separa')
        expect(ej.opciones).toHaveLength(3)
        expect((separa ? DIGRAFS_ES_SEPAREN : DIGRAFS_NO_ES_SEPAREN).includes(ej.respuesta)).toBe(true)
        for (const o of ej.opciones.filter((x) => x !== ej.respuesta)) {
          expect((separa ? DIGRAFS_NO_ES_SEPAREN : DIGRAFS_ES_SEPAREN).includes(o)).toBe(true)
        }
      }
    }
    expect(vistes.size).toBe(3)
  })

  it('aguda, plana o esdrúixola: el intruso', () => {
    const intrusos = repetir(generarCatClassifica).filter((e) => e.enunciado.startsWith("Quina d'aquestes"))
    expect(intrusos.length).toBeGreaterThan(50)
    for (const ej of intrusos) {
      opcionsBones(ej)
      const p = ej.enunciado.match(/és (aguda|plana|esdrúixola)\?$/)[1]
      for (const o of ej.opciones) {
        const a = analitzar(PARAULES.find((x) => analitzar(x).paraula === o))
        expect(posicio(a) === p, o).toBe(o === ej.respuesta)
      }
    }
  })

  it('completa la vocal tònica: la vocal de la palabra, con o sin acento', () => {
    const vistes = new Set()
    for (const ej of repetir(generarCatObertTancat)) {
      opcionsBones(ej)
      const buit = ej.enunciado.split(' ').at(-1)
      expect(paraules.has(buit.replace('_', ej.respuesta)), buit).toBe(true)
      if (ej.enunciado.startsWith('Completa')) {
        vistes.add(/[àèéíòóú]/.test(ej.respuesta) ? 'amb' : 'sense')
        expect(Object.values(VOCALS_TONIQUES).some((o) => o.join() === ej.opciones.join())).toBe(true)
      }
    }
    expect(vistes).toEqual(new Set(['amb', 'sense']))
  })

  it('les trampes del dossier', () => {
    const t = (p) => esTrampa(analitzar(p))
    for (const p of ['vin-*dran', 'ca-*mins', 'a-*vui', 'e-*xa-men', 'o-*ri-gen', '*po-mes', 'te-lè-fon', 'his-tò-ri-a', 'cò-pi-a', 'san-dà-li-es']) expect(t(p), p).toBe(true)
    for (const p of ['ca-mi-ó', 'car-*rer', '*ca-sa', 'fà-cil', 'mú-si-ca']) expect(t(p), p).toBe(false)
  })

  it('porta accent?: las tres variantes, siempre bien resueltas', () => {
    const vistes = new Set()
    const sense = new Map(PARAULES.map((x) => analitzar(x)).map((a) => [senseAccentGrafic(a.paraula), a]))
    for (const ej of repetir(generarCatPortaAccent)) {
      opcionsBones(ej)
      let m
      if ((m = ej.enunciado.match(/^«(.+?)» és (aguda|plana|esdrúixola)\. Porta accent\?$/))) {
        vistes.add('paraula')
        const a = sense.get(m[1])
        expect(posicio(a)).toBe(m[2])
        expect(ej.respuesta).toBe(a.ambAccent ? 'Sí' : 'No')
      } else if ((m = ej.enunciado.match(/^Quina d'aquestes paraules (agudes|planes) (porta|no porta) accent\?$/))) {
        vistes.add('intrus')
        for (const o of ej.opciones) {
          const a = sense.get(o)
          expect(posicio(a)).toBe(m[1] === 'agudes' ? 'aguda' : 'plana')
          expect(a.ambAccent === (m[2] === 'porta'), o).toBe(o === ej.respuesta)
        }
      } else {
        vistes.add('regla')
        expect(REGLES_ACCENT.find(([e]) => e === ej.enunciado)[1]).toBe(ej.respuesta)
      }
    }
    expect(vistes.size).toBe(3)
  })
})
