import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { obtenerHistorial } from '../../../logic/admin.js'
import { T } from '../../../textos.js'
import LlistaCanvis from './LlistaCanvis.jsx'

const PAGINA = 50

// Administració › Historial: todos los cambios, de más nuevo a más viejo, con
// a qué tema o curso tocan (enlace) y "Desfés"; "Més antics" pide los
// anteriores.
export default function AdminHistorial() {
  const [estado, setEstado] = useState({ estado: 'carregant' })
  const [carregantMes, setCarregantMes] = useState(false)

  const carregar = useCallback(async () => {
    try {
      const canvis = await obtenerHistorial({ limit: PAGINA })
      setEstado({ estado: 'ok', canvis, hiHaMes: canvis.length === PAGINA })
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

  async function mes() {
    setCarregantMes(true)
    try {
      const mes = await obtenerHistorial({ limit: PAGINA, abans: estado.canvis.at(-1).id })
      setEstado((e) => ({ ...e, canvis: [...e.canvis, ...mes], hiHaMes: mes.length === PAGINA }))
    } catch {
      // Se puede volver a probar con el mismo botón
    } finally {
      setCarregantMes(false)
    }
  }

  return (
    <div className="admin-historial">
      <h2>{T.seccioAdmin.historial}</h2>
      <p className="camp-ajuda">{T.historialGlobalAjuda}</p>
      <LlistaCanvis canvis={estado.canvis} onDesfet={carregar} ambLloc />
      {estado.hiHaMes && (
        <button type="button" className="boto-petit boto-secundari" disabled={carregantMes} onClick={mes}>
          {carregantMes ? T.carregant : T.mesAntics}
        </button>
      )}
    </div>
  )
}
