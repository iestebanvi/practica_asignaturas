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
