/**
 * Health check JSON real.
 * Nao consulta Supabase por padrao (liveness). Nao revela segredos nem schema.
 */
export default function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD')
    return response.status(405).json({
      status: 'error',
      reason: 'METHOD_NOT_ALLOWED',
    })
  }

  return response.status(200).json({
    status: 'ok',
    service: 'turquia-lanches',
    timestamp: new Date().toISOString(),
  })
}
