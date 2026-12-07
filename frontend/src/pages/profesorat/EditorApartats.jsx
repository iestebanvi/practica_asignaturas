import { useState } from 'react'
import { actualizarEstructura } from '../../logic/admin.js'
import { T } from '../../textos.js'

// Nombres de los apartados de un banco (las preguntas llevan el número). Se
// guardan todos juntos. "usats": números que ya llevan las preguntas, para
// proponerlos aunque aún no tengan nombre.
export default function EditorApartats({ banco, usats, onDesat }) {
  const inicials = () => {
    const perNum = new Map(banco.apartats.map((a) => [a.num, a.nom]))
    for (const n of usats) if (!perNum.has(n)) perNum.set(n, '')
    return [...perNum].sort((a, b) => a[0] - b[0]).map(([num, nom]) => ({ num: String(num), nom }))
  }
  const [files, setFiles] = useState(inicials)
  const [error, setError] = useState(null)
  const [desat, setDesat] = useState(false)

  const canvia = (i, camp, valor) => {
    setFiles((fs) => fs.map((f, j) => (j === i ? { ...f, [camp]: valor } : f)))
    setDesat(false)
  }
  const afegeix = () => {
    const seguent = Math.max(0, ...files.map((f) => Number(f.num) || 0)) + 1
    setFiles((fs) => [...fs, { num: String(seguent), nom: '' }])
    setDesat(false)
  }
  const treu = (i) => {
    setFiles((fs) => fs.filter((_, j) => j !== i))
    setDesat(false)
  }

  async function desa(evento) {
    evento.preventDefault()
    setError(null)
    try {
      const apartats = files.filter((f) => f.nom.trim() || f.num.trim()).map((f) => ({ num: Number(f.num), nom: f.nom }))
      const guardat = await actualizarEstructura('banco', banco.id, { apartats })
      setDesat(true)
      onDesat(guardat.apartats)
    } catch (err) {
      setError(err.codigo === 'validacio' ? Object.values(err.datos.camps).join(' ') : T.errorDesar)
    }
  }

  return (
    <details className="editor-apartats" open={banco.apartats.length === 0 && usats.length > 0}>
      <summary>{T.apartatsResum(banco.apartats.length)}</summary>
      <p className="camp-ajuda">{T.ajudaApartats}</p>
      <form onSubmit={desa}>
        {files.map((f, i) => (
          <div key={i} className="fila-apartat">
            <input
              className="camp-numero"
              inputMode="numeric"
              aria-label={T.numApartat}
              value={f.num}
              onChange={(e) => canvia(i, 'num', e.target.value)}
            />
            <input aria-label={T.nomApartat(f.num)} value={f.nom} onChange={(e) => canvia(i, 'nom', e.target.value)} />
            <button type="button" className="boto-petit boto-secundari" onClick={() => treu(i)}>
              {T.treuApartat}
            </button>
          </div>
        ))}
        <div className="botons-form">
          <button type="button" className="boto-secundari" onClick={afegeix}>
            {T.afegeixApartat}
          </button>
          <button type="submit">{T.desa}</button>
          {desat && (
            <span className="avis-desat" role="status">
              {T.desat}
            </span>
          )}
        </div>
        {error && (
          <p className="camp-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </details>
  )
}
