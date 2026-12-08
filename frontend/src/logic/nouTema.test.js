import { describe, it, expect } from 'vitest'
import { apartatsDeText, dadesNouTema, ordreAgent, seguentsPassos, pendentsDeRevisar } from './nouTema.js'

describe('nou tema', () => {
  it('apartados de un texto, uno por línea', () => {
    expect(apartatsDeText(' Ossos \n\nMúsculs\n')).toEqual([{ num: 1, nom: 'Ossos' }, { num: 2, nom: 'Músculs' }])
  })

  it('qué crea cada opción', () => {
    const base = { assignaturaId: 4, nom: 'El cos', slug: 'el-cos' }
    expect(dadesNouTema({ ...base, opcio: 'test', apartatsText: 'Ossos\nMúsculs' })).toEqual({
      assignatura_id: 4,
      nom: 'El cos',
      slug: 'el-cos',
      tipus: ['medi-test'],
      apartats: [{ num: 1, nom: 'Ossos' }, { num: 2, nom: 'Músculs' }],
    })
    expect(dadesNouTema({ ...base, opcio: 'vocabulari', apartatsText: 'no compta' })).toMatchObject({
      tipus: ['vocabulario'],
      nivells: [{ tipus: ['vocabulario-escrito'], obert: true }],
    })
    expect(dadesNouTema({ ...base, opcio: 'vocabulari' }).apartats).toBeUndefined()
    expect(dadesNouTema({ ...base, opcio: 'generats', tipusGenerats: ['suma', 'resta'], color: '#ff0000' })).toMatchObject({
      tipus: ['suma', 'resta'],
      color: '#ff0000',
    })
  })

  it('orden para el agente, con el tema, el formato y los apartados', () => {
    const ordre = ordreAgent({
      id: 123,
      nom: 'El cos humà',
      assignatura: { nom: 'Medi' },
      curs: { nom: '6è de primària' },
      banc: { format: 'opcio_multiple', apartats: [{ num: 1, nom: 'Ossos' }, { num: null, nom: '(sense apartat)' }] },
    })
    expect(ordre).toMatch(/al tema 123 \(«El cos humà», Medi de 6è de primària\)/)
    expect(ordre).toMatch(/preguntes tipus test/)
    expect(ordre).toMatch(/apartats: 1 Ossos\./)
    expect(ordre).toMatch(/esborrany/)
  })

  it('pasos de un tema sin publicar, marcados solos', () => {
    const tema = { actiu: false, banc: { preguntes: 0 }, nivells: [{ descripcio: null }] }
    expect(seguentsPassos(tema)).toEqual([
      { pas: 'preguntes', fet: false },
      { pas: 'nivells', fet: false },
      { pas: 'prova', fet: false },
      { pas: 'publica', fet: false },
    ])
    expect(seguentsPassos({ ...tema, banc: null, nivells: [{ descripcio: 'Tot' }] }, { provat: true }).map((p) => p.fet)).toEqual([true, true, false])
  })

  it('pendiente de revisar: sin publicar o con borradores, con quién los dejó', () => {
    const curs = {
      assignatures: [
        {
          nom: 'Medi',
          temes: [
            { id: 1, nom: 'Publicat i net', actiu: true, banc: { esborranys: 0 } },
            { id: 2, nom: 'Amb esborranys', actiu: true, banc: { esborranys: 3, esborranysDe: ['token:Ismael'] } },
            { id: 3, nom: 'Nou', actiu: false, banc: null },
          ],
        },
      ],
    }
    expect(pendentsDeRevisar(curs)).toEqual([
      { id: 2, assignatura: 'Medi', tema: 'Amb esborranys', noPublicat: false, esborranys: 3, autors: ['agent (Ismael)'] },
      { id: 3, assignatura: 'Medi', tema: 'Nou', noPublicat: true, esborranys: 0, autors: [] },
    ])
  })
})
