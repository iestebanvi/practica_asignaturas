import { useCallback, useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { obtenerContenidoAdmin, URL_COPIA_COMPLETA } from '../../../logic/admin.js'
import { T } from '../../../textos.js'
import TokensAgent from '../TokensAgent.jsx'
import AdminCursos from './AdminCursos.jsx'
import AdminBancs from './AdminBancs.jsx'
import AdminHistorial from './AdminHistorial.jsx'

// Sección Administració (C5b): lo que no es de un curso. Menú a la izquierda
// (Cursos, Bancs, Tokens, Historial, Còpia) y la pantalla elegida a la
// derecha. Carga una vez todo el contenido (cursos con sus asignaturas), que
// usan Cursos, Tokens y Còpia; "onCanviCursos" avisa a la consola para que
// actualice el selector de curso.
export default function Administracio({ onCanviCursos }) {
  const [estado, setEstado] = useState({ estado: 'carregant' })

  const carregar = useCallback(async () => {
    try {
      setEstado({ estado: 'ok', contenido: await obtenerContenidoAdmin() })
    } catch (err) {
      setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' })
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'error') return <p>{T.errorCarrega}</p>

  const { contenido } = estado
  const canviCursos = async () => {
    await Promise.all([carregar(), onCanviCursos()])
  }

  return (
    <div className="administracio">
      <nav className="menu-admin" aria-label={T.menuAdministracio}>
        {['cursos', 'bancs', 'tokens', 'historial', 'copia'].map((s) => (
          <NavLink key={s} to={s}>
            {T.seccioAdmin[s]}
          </NavLink>
        ))}
      </nav>
      <section className="admin-pantalla">
        <Routes>
          <Route index element={<Navigate to="cursos" replace />} />
          <Route path="cursos" element={<AdminCursos cursos={contenido.cursos} onCanvi={canviCursos} />} />
          <Route path="bancs" element={<AdminBancs />} />
          <Route path="tokens" element={<TokensAgent contenido={contenido} />} />
          <Route path="historial" element={<AdminHistorial />} />
          <Route path="copia" element={<Copia contenido={contenido} />} />
          <Route path="*" element={<Navigate to="cursos" replace />} />
        </Routes>
      </section>
    </div>
  )
}

function Copia({ contenido }) {
  const modos = contenido.cursos.flatMap((c) => c.asignaturas.flatMap((a) => a.modos))
  const preguntas = contenido.bancos.reduce((n, b) => n + b.preguntas, 0)
  return (
    <div className="admin-copia">
      <h2>{T.seccioAdmin.copia}</h2>
      <p>{T.resumConsola(contenido.cursos.length, modos.length, contenido.bancos.length, preguntas)}</p>
      <p>
        <a className="boto-enllac" href={URL_COPIA_COMPLETA} download>
          {T.copiaCompleta}
        </a>
      </p>
      <p className="camp-ajuda">{T.copiaAjuda}</p>
    </div>
  )
}
