import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useMatch, useNavigate } from 'react-router-dom'
import Pagina from '../../../components/Pagina.jsx'
import { comprobarSesion, cerrarSesion, obtenerCursosTemes } from '../../../logic/admin.js'
import { cursPerDefecte, desarCurs, llegirCurs } from '../../../logic/consolaNova.js'
import { T } from '../../../textos.js'
import Contingut from './Contingut.jsx'
import FitxaTema from './FitxaTema.jsx'
import NouTema from './NouTema.jsx'
import AlumnesCurs from './AlumnesCurs.jsx'
import Administracio from './Administracio.jsx'

export const RUTA_NOVA = '/profesorat/c'
const ANTIGA = '/profesorat/consola'

// Consola nueva (por temas), fase C2: la de entrada desde C2c; la antigua
// (/profesorat/consola) sigue enlazada hasta C5c (Alumnes desde C5a,
// Administració desde C5b).
// Cabecera con las secciones y el curso; lo que aún no está aquí se abre en
// la antigua. Ver docs/planes/plan-consola-i-mcp.md §8.
export default function ConsolaNova() {
  const navigate = useNavigate()
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const match = useMatch(`${RUTA_NOVA}/curs/:cursId/*`)
  const cursId = match ? Number(match.params.cursId) : null
  // Sección activa: Alumnes, o Contingut (que incluye las fichas de los temas)
  const aAlumnes = match?.params['*'] === 'alumnes'
  const aAdmin = Boolean(useMatch(`${RUTA_NOVA}/admin/*`))

  const carregar = useCallback(async () => {
    setEstado({ estado: 'carregant' })
    try {
      const sesion = await comprobarSesion()
      if (!sesion) return setEstado({ estado: 'sense-sessio' })
      setEstado({ estado: 'ok', sesion, cursos: await obtenerCursosTemes() })
    } catch (err) {
      setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' })
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  // Después de tocar los cursos (Administració): el selector, sin "Carregant…".
  const refrescaCursos = useCallback(async () => {
    const cursos = await obtenerCursosTemes().catch(() => null)
    if (cursos) setEstado((e) => (e.estado === 'ok' ? { ...e, cursos } : e))
  }, [])

  useEffect(() => {
    if (cursId) desarCurs(cursId)
  }, [cursId])

  async function salir() {
    await cerrarSesion().catch(() => {})
    navigate('/profesorat', { replace: true })
  }

  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />

  const cursos = estado.cursos ?? []
  const curs = cursos.find((c) => c.id === cursId)

  return (
    <Pagina molles={[{ nom: T.inici, to: '/' }, { nom: T.consola }]} className="consola consola-nova">
      <div className="consola-capcalera">
        <h1>{T.consola}</h1>
        <div className="consola-capcalera-accions">
          <Link to={ANTIGA} className="boto-enllac boto-petit boto-secundari">
            {T.consolaAntiga}
          </Link>
          {estado.estado === 'ok' && (
            <button className="boto-petit boto-secundari" onClick={salir}>
              {T.tancaSessio}
            </button>
          )}
        </div>
      </div>

      {estado.estado === 'carregant' && <p>{T.carregant}</p>}
      {estado.estado === 'error' && (
        <div className="practica-avis">
          <p>{T.errorCarrega}</p>
          <button onClick={carregar}>{T.reintenta}</button>
        </div>
      )}
      {estado.estado === 'ok' && (
        <>
          <p className="consola-sessio">{T.sessioFins(estado.sesion.caducaEn)}</p>
          <div className="consola-barra">
            <nav className="consola-seccions" aria-label={T.seccionsConsola}>
              <NavLink to={curs ? `${RUTA_NOVA}/curs/${curs.id}` : RUTA_NOVA} className={() => (aAlumnes || aAdmin ? '' : 'active')}>
                {T.seccioContingut}
              </NavLink>
              <NavLink to={curs ? `${RUTA_NOVA}/curs/${curs.id}/alumnes` : `${RUTA_NOVA}/alumnes`}>{T.seccioAlumnes}</NavLink>
              <NavLink to={`${RUTA_NOVA}/admin`}>{T.seccioAdministracio}</NavLink>
            </nav>
            {/* Administració no es de un curso: sin selector */}
            {!aAdmin && (
            <label className="selector-curs">
              {T.curs}{' '}
              <select
                value={curs?.id ?? ''}
                onChange={(e) => navigate(`${RUTA_NOVA}/curs/${e.target.value}${aAlumnes ? '/alumnes' : ''}`)}
              >
                {!curs && <option value="">—</option>}
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icona ? `${c.icona} ` : ''}
                    {c.nom}
                    {c.actiu ? '' : ` (${T.inactiu})`}
                  </option>
                ))}
              </select>
            </label>
            )}
          </div>

          <Routes>
            <Route index element={<EntradaCurs cursos={cursos} />} />
            <Route path="curs/:cursId" element={<Contingut />} />
            <Route path="curs/:cursId/tema/:temaId/*" element={<FitxaTema />} />
            <Route path="curs/:cursId/nou-tema" element={<NouTema />} />
            <Route path="curs/:cursId/alumnes" element={<AlumnesCurs cursos={cursos} />} />
            <Route path="alumnes" element={<EntradaCurs cursos={cursos} sufix="/alumnes" />} />
            <Route path="admin/*" element={<Administracio onCanviCursos={refrescaCursos} />} />
            <Route path="*" element={<Navigate to={RUTA_NOVA} replace />} />
          </Routes>
        </>
      )}
    </Pagina>
  )
}

// /profesorat/c (y /profesorat/c/alumnes) → el último curso elegido (o el
// primero activo).
function EntradaCurs({ cursos, sufix = '' }) {
  const id = cursPerDefecte(cursos, llegirCurs())
  if (!id) return <p>{T.senseCursos}</p>
  return <Navigate to={`${RUTA_NOVA}/curs/${id}${sufix}`} replace />
}
