import { test, expect } from '@playwright/test'

// El servidor MCP está publicado y sin token no deja entrar (también en
// producción: no cambia nada). Las herramientas se prueban en backend/test/mcp.test.js.
test('/mcp responde y sin token da 401', async ({ request }) => {
  const res = await request.post('/mcp', {
    headers: { Accept: 'application/json, text/event-stream' },
    data: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
  })
  expect(res.status()).toBe(401)
  expect((await res.json()).error.message).toMatch(/token/)
})
