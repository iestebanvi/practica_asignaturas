import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { obtenerContenidoAdmin } from '../../../logic/admin.js'
import { rutaNovaDe } from '../../../logic/consolaNova.js'
import { T } from '../../../textos.js'

// /profesorat/consola/... (la consola antigua, retirada en C5c): lleva cada
// dirección a su sitio en la nueva (un modo, a la ficha de su tema; un curso,
// a su Contingut; un banco, a Administració › Bancs). Sin sesión, al login.
export default function RedireccioAntiga() {
  const cami = useParams()['*']
  const [desti, setDesti] = useState(null)

  useEffect(() => {
    obtenerContenidoAdmin()
      .then((contenido) => setDesti(rutaNovaDe(cami, contenido)))
      .catch((err) => setDesti(err.codigo === 'sessio_requerida' ? '/profesorat' : rutaNovaDe('', null)))
  }, [cami])

  if (!desti) return <p>{T.carregant}</p>
  return <Navigate to={desti} replace />
}
