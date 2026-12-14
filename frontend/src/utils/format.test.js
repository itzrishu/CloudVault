import { describe, expect, it } from 'vitest'
import { fileTypeLabel, formatBytes } from './format'

describe('format utilities', () => {
  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1024)).toBe('1.0 KB')
  })

  it('groups MIME types into useful labels', () => {
    expect(fileTypeLabel('image/png')).toBe('Images')
    expect(fileTypeLabel('application/pdf')).toBe('PDF')
    expect(fileTypeLabel('application/octet-stream')).toBe('Other')
  })
})
