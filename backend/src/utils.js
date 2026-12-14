export function jsonResponse(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...headers,
    },
    body: JSON.stringify(body),
  }
}

export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.name = 'HttpError'
    this.statusCode = statusCode
  }
}

export function getHeader(headers = {}, name) {
  const key = Object.keys(headers).find((header) => header.toLowerCase() === name.toLowerCase())
  return key ? headers[key] : undefined
}

export function parseBody(event) {
  if (!event.body) return {}
  try {
    return JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body)
  } catch {
    throw new Error('Request body must be valid JSON')
  }
}

export function normalizePath(event) {
  const path = event.rawPath || event.requestContext?.http?.path || event.path || '/'
  return path.replace(/\/+$/, '') || '/'
}

export function methodFor(event) {
  return (event.requestContext?.http?.method || event.httpMethod || event.requestContext?.httpMethod || 'GET').toUpperCase()
}

export function safeFileName(fileName) {
  const base = fileName.split(/[\\/]/).pop() || 'file'
  return base.replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/\s+/g, '_').slice(0, 180)
}

export function extensionFor(fileName) {
  const match = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)
  return match?.[1] || ''
}

export function mimeAllowed(mimeType, patterns) {
  return patterns.some((pattern) => {
    if (pattern.endsWith('*')) return mimeType.startsWith(pattern.slice(0, -1))
    if (pattern.includes('*')) {
      const [prefix, suffix] = pattern.split('*')
      return mimeType.startsWith(prefix) && mimeType.endsWith(suffix)
    }
    return mimeType === pattern
  })
}

export function validateFile({ fileName, fileSize, mimeType }, config) {
  if (!fileName || fileName.length > 255) throw new Error('File name is invalid')
  const extension = extensionFor(fileName)
  if (!extension || !config.allowedExtensions.includes(extension)) {
    throw new Error('This file extension is not allowed')
  }
  if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > config.maxFileSizeBytes) {
    throw new Error(`File size must be greater than zero and no larger than ${config.maxFileSizeBytes} bytes`)
  }
  if (!mimeAllowed(mimeType || '', config.allowedMimeTypes)) {
    throw new Error('This file type is not allowed')
  }
}

export function fileTypeLabel(mimeType = '') {
  if (mimeType.startsWith('image/')) return 'Images'
  if (mimeType === 'application/pdf') return 'PDF'
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return 'Archives'
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'Spreadsheets'
  if (mimeType.includes('document') || mimeType.includes('word')) return 'Documents'
  return 'Other'
}

export function corsHeaders(origin, allowedOrigins) {
  if (!origin || !allowedOrigins.includes(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization,content-type',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}
