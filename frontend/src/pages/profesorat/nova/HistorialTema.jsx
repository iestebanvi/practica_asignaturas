import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { obtenerHistorialTema } from '../../../logic/admin.js'
import { T } from '../../../textos.js'
import LlistaCanvis from './LlistaCanvis.jsx'

// Pestaña Historial: los últimos cambios del tema (él, su banco y sus
// preguntas), con "Desfés" (LlistaCanvis).
export default function HistorialTema({ tema, onCanvi }) {
  const [estado, setEstado] = useState({ estado: 'carregant' })

  const carregar = useCallback(async () => {
    try {
      setEstado({ estado: 'ok', canvis: await obtenerHistorialTema(tema.id) })
    } catch (err) {
      setEstado({ estado: err.codigo === 'sessio_requerida' ? 'sense-sessio' : 'error' })
    }
  }, [tema.id])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (estado.estado === 'carregant') return <p>{T.carregant}</p>
  if (estado.estado === 'sense-sessio') return <Navigate to="/profesorat" replace />
  if (estado.estado === 'error') return <p>{T.errorCarrega}</p>

  return (
    <section className="pestanya historial-tema">
      <p className="camp-ajuda">{T.historialAjuda}</p>
      <LlistaCanvis canvis={estado.canvis} onDesfet={() => Promise.all([carregar(), onCanvi()])} />
    </section>
  )
}
