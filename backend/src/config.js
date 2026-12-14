export const config = {
  region: process.env.AWS_REGION || 'ap-south-1',
  tableName: process.env.TABLE_NAME || 'CloudVaultMetadata',
  fileBucket: process.env.FILE_BUCKET,
  userPoolId: process.env.USER_POOL_ID,
  userPoolClientId: process.env.USER_POOL_CLIENT_ID,
  frontendOrigins: (process.env.FRONTEND_ORIGINS || process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_BYTES || 25 * 1024 * 1024),
  maxStorageBytes: Number(process.env.MAX_STORAGE_BYTES || 100 * 1024 * 1024),
  uploadExpirySeconds: Number(process.env.UPLOAD_URL_EXPIRY_SECONDS || 300),
  downloadExpirySeconds: Number(process.env.DOWNLOAD_URL_EXPIRY_SECONDS || 60),
  allowedExtensions: (process.env.ALLOWED_EXTENSIONS || 'jpg,jpeg,png,gif,webp,pdf,txt,doc,docx,xls,xlsx,ppt,pptx,csv,zip')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean),
  allowedMimeTypes: (process.env.ALLOWED_MIME_TYPES || 'image/*,application/pdf,text/*,application/msword,application/vnd.openxmlformats-officedocument.*,application/vnd.ms-excel,application/vnd.ms-powerpoint,application/zip')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
}

export function requireConfig() {
  const missing = ['fileBucket', 'userPoolId', 'userPoolClientId'].filter((key) => !config[key])
  if (missing.length) throw new Error(`Missing backend configuration: ${missing.join(', ')}`)
}
