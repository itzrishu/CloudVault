import { verifyAccessToken } from './auth.js'
import { requireConfig } from './config.js'
import { route } from './router.js'
import { getHeader, jsonResponse, methodFor, normalizePath } from './utils.js'

export async function handler(event) {
  const headers = event.headers || {}
  const cors = {}
  const requestId = event.requestContext?.requestId || 'unknown'

  try {
    if (methodFor(event) === 'OPTIONS') {
      return jsonResponse(204, {}, cors)
    }
    if (methodFor(event) === 'GET' && normalizePath(event) === '/health') {
      return route(event, null, cors)
    }

    requireConfig()
    const authorization = getHeader(headers, 'authorization')
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null
    const identity = await verifyAccessToken(token)
    return await route(event, identity, cors)
  } catch (error) {
    const statusCode = error.statusCode || (error.code?.startsWith('ERR_JWT') ? 401 : 500)
    const message =
      statusCode === 500
        ? 'Internal server error'
        : error.message || 'Request failed'
    console.error(
      JSON.stringify({
        level: 'error',
        requestId,
        statusCode,
        name: error.name,
        message: error.message,
      }),
    )
    return jsonResponse(statusCode, { message }, cors)
  }
}
