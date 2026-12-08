import { useParams } from 'react-router-dom'
import { T } from '../../../textos.js'
import LlistaAlies from '../LlistaAlies.jsx'

// Sección Alumnes (C5a): los àlies del curso elegido arriba (la misma lista
// que tenía la ficha del curso de la consola antigua).
export default function AlumnesCurs({ cursos }) {
  const cursId = Number(useParams().cursId)
  const curs = cursos.find((c) => c.id === cursId)
  if (!curs) return <p>{T.cursNoTrobat}</p>
  return (
    <section className="alumnes-curs" aria-label={T.alumnesDe(curs.nom)}>
      <LlistaAlies key={curs.id} cursoId={curs.id} />
    </section>
  )
}
