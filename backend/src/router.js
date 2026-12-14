import { randomUUID } from 'node:crypto'
import {
  completeFile,
  deleteFileRecord,
  deleteFolderRecord,
  ensureUser,
  getFile,
  getFolder,
  listFolders,
  moveFilesFromFolder,
  putFolder,
  putPendingFile,
  queryAllFiles,
  queryFiles,
  restoreFile,
  softDeleteFile,
  updateFile,
  updateFolder,
} from './db.js'
import { config } from './config.js'
import {
  deleteObject,
  headObject,
  presignDownload,
  presignUpload,
} from './storage.js'
import {
  HttpError,
  fileTypeLabel,
  jsonResponse,
  methodFor,
  normalizePath,
  parseBody,
  safeFileName,
  validateFile,
} from './utils.js'

const queryParams = (event) => event.queryStringParameters || {}

function requireIdentity(identity) {
  if (!identity?.sub) throw new HttpError(401, 'Authentication is required')
}

async function requireFile(sub, fileId) {
  const file = await getFile(sub, fileId)
  if (!file) throw new HttpError(404, 'File not found')
  return file
}

async function requireFolder(sub, folderId) {
  const folder = await getFolder(sub, folderId)
  if (!folder) throw new HttpError(404, 'Folder not found')
  return folder
}

function filterFiles(files, params) {
  let result = files
  const query = (params.q || '').trim().toLowerCase()
  if (query) result = result.filter((file) => file.fileName.toLowerCase().includes(query))
  if (params.starred === 'true') result = result.filter((file) => file.starred)
  if (params.folderId) result = result.filter((file) => file.folderId === params.folderId)
  if (params.type && params.type !== 'all') {
    result = result.filter((file) => {
      if (params.type === 'image') return file.mimeType.startsWith('image/')
      if (params.type === 'pdf') return file.mimeType === 'application/pdf'
      if (params.type === 'document') {
        return (
          file.mimeType.startsWith('text/') ||
          file.mimeType.includes('document') ||
          file.mimeType.includes('word') ||
          file.mimeType.includes('spreadsheet') ||
          file.mimeType.includes('excel')
        )
      }
      return true
    })
  }
  const sort = params.sort || 'uploadedAt'
  result = [...result].sort((left, right) => {
    if (sort === 'fileName') return left.fileName.localeCompare(right.fileName)
    if (sort === 'fileSize') return right.fileSize - left.fileSize
    return new Date(right.uploadedAt).getTime() - new Date(left.uploadedAt).getTime()
  })
  if (params.recent === 'true') result = result.slice(0, 20)
  return result
}

function validateFolderName(name) {
  const value = String(name || '').trim()
  if (!value || value.length > 80) throw new HttpError(400, 'Folder name must be between 1 and 80 characters')
  return value
}

async function handleUploadInit(event, identity) {
  const body = parseBody(event)
  const fileSize = Number(body.fileSize)
  const mimeType = String(body.mimeType || '')
  validateFile({ fileName: body.fileName, fileSize, mimeType }, config)
  if (body.folderId) await requireFolder(identity.sub, body.folderId)

  const user = await ensureUser(identity)
  const allFiles = await queryAllFiles(identity.sub)
  const storageUsed = allFiles
    .filter((file) => file.status === 'active' || file.status === 'pending')
    .reduce((sum, file) => sum + Number(file.fileSize || 0), 0)
  if (storageUsed + fileSize > user.quotaBytes) {
    throw new HttpError(413, 'Storage quota exceeded')
  }

  const fileId = randomUUID()
  const uploadedAt = new Date().toISOString()
  const fileName = safeFileName(body.fileName)
  const objectKey = `users/${identity.sub}/files/${fileId}/${fileName}`
  await putPendingFile({
    sub: identity.sub,
    fileId,
    fileName: body.fileName,
    objectKey,
    fileSize,
    mimeType,
    folderId: body.folderId || null,
    uploadedAt,
  })
  const uploadUrl = await presignUpload({ objectKey, mimeType, fileSize })
  return { fileId, uploadUrl, objectKey, expiresIn: config.uploadExpirySeconds }
}

async function handleUploadComplete(event, identity) {
  const { fileId } = parseBody(event)
  if (!fileId) throw new HttpError(400, 'fileId is required')
  const file = await requireFile(identity.sub, fileId)
  if (file.status !== 'pending') throw new HttpError(409, 'Upload is no longer pending')
  const head = await headObject(file.objectKey)
  if (Number(head.ContentLength) !== file.fileSize) {
    await deleteObject(file.objectKey)
    throw new HttpError(400, 'Uploaded file size does not match')
  }
  if ((head.ContentType || '').split(';')[0] !== file.mimeType) {
    await deleteObject(file.objectKey)
    throw new HttpError(400, 'Uploaded file type does not match')
  }
  return completeFile(identity.sub, fileId, file.uploadedAt)
}

async function handleFiles(event, identity) {
  const params = queryParams(event)
  const status = params.trash === 'true' ? 'trash' : 'active'
  const files = await queryFiles(identity.sub, status)
  return filterFiles(files, params)
}

async function handleFilePatch(event, identity, fileId) {
  const file = await requireFile(identity.sub, fileId)
  if (file.status !== 'active') throw new HttpError(409, 'Only active files can be changed')
  const body = parseBody(event)
  const values = {}
  if (Object.hasOwn(body, 'fileName')) {
    validateFile({ fileName: body.fileName, fileSize: file.fileSize, mimeType: file.mimeType }, config)
    values.fileName = body.fileName
  }
  if (Object.hasOwn(body, 'starred')) {
    if (typeof body.starred !== 'boolean') throw new HttpError(400, 'starred must be a boolean')
    values.starred = body.starred
  }
  if (Object.hasOwn(body, 'folderId')) {
    if (body.folderId) await requireFolder(identity.sub, body.folderId)
    values.folderId = body.folderId || null
  }
  if (!Object.keys(values).length) throw new HttpError(400, 'No supported file changes provided')
  return updateFile(identity.sub, fileId, values)
}

async function handleFileDelete(event, identity, fileId) {
  const file = await requireFile(identity.sub, fileId)
  const permanent = queryParams(event).permanent === 'true'
  if (permanent) {
    await deleteObject(file.objectKey)
    await deleteFileRecord(identity.sub, fileId)
    return { deleted: true }
  }
  if (file.status !== 'active') throw new HttpError(409, 'File is already in Trash')
  await softDeleteFile(identity.sub, fileId, file.uploadedAt)
  return { deleted: true, status: 'trash' }
}

async function handleFileRestore(identity, fileId) {
  const file = await requireFile(identity.sub, fileId)
  if (file.status !== 'trash') throw new HttpError(409, 'File is not in Trash')
  return restoreFile(identity.sub, fileId, file.uploadedAt)
}

async function handleDownload(identity, fileId) {
  const file = await requireFile(identity.sub, fileId)
  if (file.status !== 'active') throw new HttpError(404, 'File is not available')
  const downloadUrl = await presignDownload({ objectKey: file.objectKey, fileName: file.fileName })
  await updateFile(identity.sub, fileId, { lastAccessedAt: new Date().toISOString() })
  return { downloadUrl, expiresIn: config.downloadExpirySeconds }
}

async function handleFolders(identity) {
  const [folders, files] = await Promise.all([listFolders(identity.sub), queryFiles(identity.sub, 'active')])
  return folders
    .sort((left, right) => left.folderName.localeCompare(right.folderName))
    .map((folder) => ({
      ...folder,
      fileCount: files.filter((file) => file.folderId === folder.folderId).length,
    }))
}

async function handleFolderCreate(event, identity) {
  const body = parseBody(event)
  const folderName = validateFolderName(body.folderName)
  const folderId = randomUUID()
  const createdAt = new Date().toISOString()
  return putFolder(identity.sub, folderId, folderName, createdAt)
}

async function handleFolderPatch(event, identity, folderId) {
  await requireFolder(identity.sub, folderId)
  const body = parseBody(event)
  const folderName = validateFolderName(body.folderName)
  return updateFolder(identity.sub, folderId, folderName)
}

async function handleFolderDelete(identity, folderId) {
  await requireFolder(identity.sub, folderId)
  await moveFilesFromFolder(identity.sub, folderId)
  await deleteFolderRecord(identity.sub, folderId)
  return { deleted: true }
}

async function handleDashboard(identity) {
  const [user, files, folders] = await Promise.all([
    ensureUser(identity),
    queryFiles(identity.sub, 'active'),
    listFolders(identity.sub),
  ])
  const storageUsed = files.reduce((sum, file) => sum + Number(file.fileSize || 0), 0)
  const typeCounts = files.reduce((counts, file) => {
    const label = fileTypeLabel(file.mimeType)
    counts[label] = (counts[label] || 0) + 1
    return counts
  }, {})
  const fileTypes = Object.entries(typeCounts)
    .map(([label, count]) => ({ label, count, percent: files.length ? Math.round((count / files.length) * 100) : 0 }))
    .sort((left, right) => right.count - left.count)
  return {
    profile: { name: user.name, email: user.email },
    totalFiles: files.length,
    totalFolders: folders.length,
    storageUsed,
    quotaBytes: user.quotaBytes,
    availableBytes: Math.max(0, user.quotaBytes - storageUsed),
    fileTypes,
    recentFiles: [...files].sort((left, right) => new Date(right.uploadedAt) - new Date(left.uploadedAt)).slice(0, 5),
  }
}

async function handleProfile(identity) {
  const [user, files] = await Promise.all([ensureUser(identity), queryFiles(identity.sub, 'active')])
  const storageUsed = files.reduce((sum, file) => sum + Number(file.fileSize || 0), 0)
  return {
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    quotaBytes: user.quotaBytes,
    storageUsed,
    totalFiles: files.length,
  }
}

export async function route(event, identity, cors) {
  const method = methodFor(event)
  const path = normalizePath(event)
  const response = (statusCode, body) => jsonResponse(statusCode, body, cors)

  if (method === 'GET' && path === '/health') return response(200, { status: 'ok', service: 'CloudVault API' })
  requireIdentity(identity)

  if (method === 'POST' && path === '/upload/init') return response(201, await handleUploadInit(event, identity))
  if (method === 'POST' && path === '/upload/complete') return response(200, await handleUploadComplete(event, identity))
  if (method === 'GET' && path === '/files') return response(200, { files: await handleFiles(event, identity) })
  if (method === 'GET' && path === '/dashboard') return response(200, await handleDashboard(identity))
  if (method === 'GET' && path === '/profile') return response(200, await handleProfile(identity))
  if (method === 'GET' && path === '/folders') return response(200, { folders: await handleFolders(identity) })
  if (method === 'POST' && path === '/folders') return response(201, await handleFolderCreate(event, identity))

  const fileDownload = path.match(/^\/files\/([^/]+)\/download$/)
  if (fileDownload && method === 'GET') return response(200, await handleDownload(identity, decodeURIComponent(fileDownload[1])))
  const fileRestore = path.match(/^\/files\/([^/]+)\/restore$/)
  if (fileRestore && method === 'POST') return response(200, await handleFileRestore(identity, decodeURIComponent(fileRestore[1])))
  const fileMatch = path.match(/^\/files\/([^/]+)$/)
  if (fileMatch && method === 'PATCH') return response(200, await handleFilePatch(event, identity, decodeURIComponent(fileMatch[1])))
  if (fileMatch && method === 'DELETE') return response(200, await handleFileDelete(event, identity, decodeURIComponent(fileMatch[1])))
  const folderMatch = path.match(/^\/folders\/([^/]+)$/)
  if (folderMatch && method === 'PATCH') return response(200, await handleFolderPatch(event, identity, decodeURIComponent(folderMatch[1])))
  if (folderMatch && method === 'DELETE') return response(200, await handleFolderDelete(identity, decodeURIComponent(folderMatch[1])))

  throw new HttpError(404, 'API route not found')
}
