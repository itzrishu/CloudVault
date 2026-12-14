export function formatBytes(bytes = 0) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`
}

export function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function fileTypeLabel(mimeType = '') {
  if (mimeType.startsWith('image/')) return 'Images'
  if (mimeType === 'application/pdf') return 'PDF'
  if (mimeType.includes('zip') || mimeType.includes('compressed')) return 'Archives'
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'Spreadsheets'
  if (mimeType.includes('document') || mimeType.includes('word')) return 'Documents'
  return 'Other'
}
