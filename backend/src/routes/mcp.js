import { Router } from 'express'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { comprovarToken } from '../db/tokens.js'
import { crearServidorMcp } from '../mcp/servidor.js'

// /mcp: servidor MCP (Streamable HTTP, sin estado) para los agentes de IA.
// Cabecera "Authorization: Bearer pa_…" con un token de la consola.
// Alta en Claude Code: claude mcp add --transport http practica <web>/mcp
//   --header "Authorization: Bearer <token>"

// Límite de peticiones por token, en memoria (como el del login).
export const PETICIONS_PER_MINUT = 120
const peticions = new Map()

function dinsDelLimit(tokenId) {
  const ara = Date.now()
  const r = peticions.get(tokenId)
  if (!r || ara - r.inici >= 60_000) {
    peticions.set(tokenId, { inici: ara, n: 1 })
    return true
  }
  r.n++
  return r.n <= PETICIONS_PER_MINUT
}

const errorJsonRpc = (res, status, missatge) =>
  res.status(status).json({ jsonrpc: '2.0', error: { code: -32000, message: missatge }, id: null })

async function autenticar(req, res, next) {
  try {
    const [, token] = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') ?? '') ?? []
    const fila = token ? await comprovarToken(token) : null
    if (!fila) return errorJsonRpc(res, 401, 'Cal un token vàlid (Authorization: Bearer pa_…). Es crea a la consola del professorat.')
    if (!dinsDelLimit(fila.id)) return errorJsonRpc(res, 429, `Massa peticions: com a màxim ${PETICIONS_PER_MINUT} per minut.`)
    req.tokenAgent = fila
    next()
  } catch (err) {
    next(err)
  }
}

const router = Router()

router.post('/', autenticar, async (req, res) => {
  const servidor = crearServidorMcp(req.tokenAgent)
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  res.on('close', () => {
    transport.close()
    servidor.close()
  })
  try {
    await servidor.connect(transport)
    await transport.handleRequest(req, res, req.body)
  } catch (err) {
    console.error('Error en /mcp:', err.message)
    if (!res.headersSent) errorJsonRpc(res, 500, 'Error intern.')
  }
})

// Sin estado: no hay flujo de eventos (GET) ni sesiones que cerrar (DELETE).
router.all('/', (req, res) => {
  res.set('Allow', 'POST')
  errorJsonRpc(res, 405, 'Només POST.')
})

// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  console.error('Error en /mcp:', err.message)
  errorJsonRpc(res, 500, 'Error intern.')
})

export default router
