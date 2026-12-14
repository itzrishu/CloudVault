import { getCurrentSession, sessionToUser } from './cognito'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export function apiUrl(path) {
  if (!API_BASE_URL) throw new Error('VITE_API_BASE_URL is not configured')
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

function tokenExpiresSoon(token) {
  if (!token) return true
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return !exp || exp * 1000 <= Date.now() + 60_000
  } catch {
    return true
  }
}

async function validAccessToken(token) {
  if (!tokenExpiresSoon(token)) return token
  const session = await getCurrentSession()
  if (!session || !session.isValid()) throw new Error('Your session expired. Please sign in again.')
  return sessionToUser(session).accessToken
}

export async function apiRequest(path, { token, method = 'GET', body } = {}) {
  const accessToken = await validAccessToken(token)
  const response = await fetch(apiUrl(path), {
    method,
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  let data = {}
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`)
  return data
}

export async function uploadFile(file, folderId, token, onProgress) {
  const init = await apiRequest('/upload/init', {
    token,
    method: 'POST',
    body: {
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
      folderId,
    },
  })

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', init.uploadUrl)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed (${xhr.status})`))
    xhr.onerror = () => reject(new Error('Network error while uploading'))
    xhr.send(file)
  })

  return apiRequest('/upload/complete', {
    token,
    method: 'POST',
    body: { fileId: init.fileId },
  })
}
