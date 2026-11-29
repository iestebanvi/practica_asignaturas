import { describe, it, expect } from 'vitest'
import {
  LLOCS,
  PREPOSICIONS,
  PARAULES_COMPLETA,
  seguirIndicacions,
  rutaFins,
  descriure,
  text,
  relacions,
  generarDirOnEts,
  generarDirQuinaRuta,
  generarDirCompleta,
  generarDirCompletaEscrit,
  generarDirOnEs,
  generarDirConstrueix,
  generarDirOrdena,
  rutaCorrecta,
  passosPossibles,
  estatRuta,
  FRASE_INICI,
  MAX_FRASES_RUTA,
} from './direccions.js'

const VECES = 300
const repetir = (fn) => Array.from({ length: VECES }, fn)
const llocDe = (nom) => LLOCS.find((l) => l.nom === nom)

function opcionsBones(ej) {
  expect(ej.opciones, ej.enunciado).toContain(ej.respuesta)
  expect(new Set(ej.opciones).size, ej.opciones.join(' | ')).toBe(ej.opciones.length)
}

describe('mapa', () => {
  it('nombres únicos y sitios sin solaparse', () => {
    expect(new Set(LLOCS.map((l) => l.nom)).size).toBe(LLOCS.length)
    const posicions = LLOCS.map((l) => `${l.tram} ${l.costat} ${l.slot}`)
    expect(new Set(posicions).size).toBe(LLOCS.length)
    for (const l of LLOCS) {
      expect(l.tram[0] === 'h' ? 'NS' : 'EW').toContain(l.costat)
      if (l.tram[0] === 'v') expect(l.slot).toBe(1)
    }
  })
})

describe('intérprete', () => {
  it('rutas escritas a mano', () => {
    expect(seguirIndicacions('Go straight on along Queen Avenue. Turn left. The bank is on your right.')?.lloc.nom).toBe('bank')
    expect(seguirIndicacions('Go straight on along Queen Avenue. Turn right. The chemist is on your right.')?.lloc.nom).toBe('chemist')
    expect(seguirIndicacions('Go straight on along Queen Avenue. Go across Station Road. Turn right at the traffic lights. It\'s on your left.')?.lloc.nom).toBe('town hall')
    expect(seguirIndicacions('Go straight on along Queen Avenue. Take the second turning on the right. The bowling alley is on your right. It\'s between the internet café and the art gallery.')?.lloc.nom).toBe('bowling alley')
    // Sin sentido en el mapa
    expect(seguirIndicacions('Go straight on along Queen Avenue. Turn left into Hill Road. The bank is on your right.')).toBeNull()
    expect(seguirIndicacions('Go straight on along Palm Street. The bank is on your right.')).toBeNull()
    // "Go past" solo con un lugar del tramo por el que vas; "It's next to…" solo al final
    expect(seguirIndicacions('Go straight on along Queen Avenue. Turn left. Go past the museum. The bank is on your right.')?.lloc.nom).toBe('bank')
    expect(seguirIndicacions('Go straight on along Queen Avenue. Turn left. Go past the cinema. The bank is on your right.')).toBeNull()
    expect(seguirIndicacions("Go straight on along Queen Avenue. It's next to the library. Turn left. The museum is on your right.")).toBeNull()
  })

  it('cada ruta generada lleva a su destino', () => {
    for (const lloc of LLOCS) {
      for (let i = 0; i < 40; i++) {
        const ruta = rutaFins(lloc)
        for (const amagar of [false, true]) {
          const t = text(descriure(ruta, { amagarDesti: amagar }))
          expect(seguirIndicacions(t)?.lloc.nom, t).toBe(lloc.nom)
        }
      }
    }
  })
})

describe('generadores', () => {
  it('Where are you?', () => {
    for (const ej of repetir(generarDirOnEts)) {
      opcionsBones(ej)
      const indicacions = ej.enunciado.replace(/^You are at START\. /, '').replace(/ Where are you\?$/, '')
      expect(seguirIndicacions(indicacions)?.lloc.nom).toBe(ej.respuesta)
    }
  })

  it('Which route: solo la buena lleva al destino', () => {
    for (const ej of repetir(generarDirQuinaRuta)) {
      opcionsBones(ej)
      expect(ej.opciones).toHaveLength(3)
      const desti = ej.mapa.desti
      for (const o of ej.opciones) expect(seguirIndicacions(o)?.lloc.nom === desti, o).toBe(o === ej.respuesta)
    }
  })

  it('Complete: solo la palabra buena lleva al destino', () => {
    for (const ej of [...repetir(generarDirCompleta), ...repetir(generarDirCompletaEscrit)]) {
      const opcions = ej.opciones ?? Object.values(PARAULES_COMPLETA).find((o) => o.includes(ej.respuesta))
      if (ej.opciones) opcionsBones(ej)
      expect(ej.enunciado.split('___')).toHaveLength(2)
      for (const p of opcions) {
        const lloc = seguirIndicacions(ej.enunciado.replace('___', p))?.lloc.nom
        expect(lloc === ej.mapa.desti, `${p}: ${ej.enunciado}`).toBe(p === ej.respuesta)
      }
    }
    const paraules = new Set(repetir(generarDirCompleta).map((e) => e.respuesta))
    for (const p of ['left', 'right', 'past', 'along', 'across']) expect(paraules.has(p), p).toBe(true)
  })

  it('Where is it?: preposiciones de lugar según el mapa', () => {
    const rels = relacions()
    for (const p of PREPOSICIONS) expect(rels.some((r) => r.prep === p), p).toBe(true)
    for (const ej of repetir(generarDirOnEs)) {
      opcionsBones(ej)
      let m
      if ((m = ej.enunciado.match(/^Look at the map\. The (.+) is ___ (.+)\.$/))) {
        const rel = rels.find((r) => r.a.nom === m[1] && r.prep === ej.respuesta)
        expect(rel, ej.enunciado).toBeTruthy()
        // ninguna otra preposición vale con el mismo objeto
        const altres = rels.filter((r) => r.a.nom === m[1] && r.prep !== ej.respuesta && (r.carrers ? `${r.carrers[0]} and ${r.carrers[1]}` : r.b.map((x) => `the ${x.nom}`).join(' and ')) === m[2])
        expect(altres).toHaveLength(0)
      } else {
        m = ej.enunciado.match(/^Look at the map\. What is (next to|opposite|between) (.+)\?$/)
        expect(m, ej.enunciado).toBeTruthy()
        expect(llocDe(ej.respuesta)).toBeTruthy()
      }
    }
  })
})

describe('construir la ruta', () => {
  const finals = (passos) => passos.filter((p) => / is on your /.test(p))

  it('cada botón deja una ruta que el intérprete entiende (paseos al azar)', () => {
    for (let i = 0; i < 400; i++) {
      const desti = LLOCS[i % LLOCS.length].nom
      const frases = [FRASE_INICI]
      for (;;) {
        const passos = passosPossibles(frases, desti)
        expect(passos.length, frases.join(' ')).toBeGreaterThan(0)
        const moviments = passos.filter((p) => !/ is on your /.test(p))
        if (!moviments.length || Math.random() < 0.15 * (finals(passos).length > 0)) {
          // Acabar: o llega a un lugar, o no (el destino no está a ese lado)
          for (const f of finals(passos)) {
            const t = [...frases, f].join(' ')
            const r = seguirIndicacions(t)
            if (r) expect(r.lloc.nom).toBe(desti)
          }
          break
        }
        frases.push(moviments[Math.floor(Math.random() * moviments.length)])
        expect(estatRuta(frases), frases.join(' ')).toBeTruthy()
        expect(frases.length).toBeLessThanOrEqual(MAX_FRASES_RUTA)
      }
    }
  })

  it('con los botones se llega a todos los lugares', () => {
    for (const lloc of LLOCS) {
      let cua = [[FRASE_INICI]]
      let trobat = null
      for (let prof = 0; prof < 6 && !trobat; prof++) {
        const seguents = []
        for (const frases of cua) {
          for (const p of passosPossibles(frases, lloc.nom)) {
            const t = [...frases, p]
            if (/ is on your /.test(p)) {
              if (seguirIndicacions(t.join(' '))?.lloc === lloc) trobat = t
            } else seguents.push(t)
          }
        }
        cua = seguents
      }
      expect(trobat, lloc.nom).toBeTruthy()
    }
  })

  it('al principio no se puede acabar, y no salen giros que saquen del mapa', () => {
    const passos = passosPossibles([FRASE_INICI], 'bank')
    expect(passos).toEqual(['Go across Station Road.', 'Turn left into Station Road.', 'Turn right into Station Road.'])
    // Por Park Avenue hacia el norte, en Lane Street: solo derecha o acabar
    const alFinal = passosPossibles([FRASE_INICI, 'Turn left into Station Road.', 'Turn right into Park Avenue.', 'Go across Palm Street.'], 'park')
    expect(alFinal).toEqual(['Turn right into Lane Street.', 'The park is on your left.', 'The park is on your right.'])
  })

  it('Describe the route: vale cualquier ruta que llegue', () => {
    for (const ej of repetir(generarDirConstrueix)) {
      expect(rutaCorrecta(ej, ej.respuesta), ej.respuesta).toBe(true)
      expect(ej.ruta.model).toEqual(seguirIndicacions(ej.respuesta).recorregut)
    }
    const ej = { tipo: 'dir-construeix', ruta: { desti: 'bank' } }
    expect(rutaCorrecta(ej, `${FRASE_INICI} Turn left into Station Road. The bank is on your right.`)).toBe(true)
    // Más larga, pero llega
    expect(rutaCorrecta(ej, `${FRASE_INICI} Go across Station Road. Turn left into Palm Street. Turn left into Park Avenue. Turn left into Station Road. The bank is on your left.`)).toBe(true)
    expect(rutaCorrecta(ej, `${FRASE_INICI} Turn left into Station Road. The bank is on your left.`)).toBe(false)
  })

  it('Put in order: el orden bueno vale y el desordenado no', () => {
    for (const ej of repetir(generarDirOrdena)) {
      expect([...ej.frases].sort()).toEqual(ej.respuesta.match(/[^.]+\./g).map((f) => f.trim()).sort())
      expect(ej.frases.join(' ')).not.toBe(ej.respuesta)
      expect(rutaCorrecta(ej, ej.respuesta)).toBe(true)
      expect(rutaCorrecta(ej, ej.frases.join(' ')), ej.frases.join(' | ')).toBe(false)
    }
  })
})
