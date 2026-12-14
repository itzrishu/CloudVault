import assert from 'node:assert/strict'
import test from 'node:test'
import {
  corsHeaders,
  extensionFor,
  mimeAllowed,
  safeFileName,
  validateFile,
} from '../src/utils.js'

test('safeFileName removes unsafe path characters', () => {
  assert.equal(safeFileName('../../report final.pdf'), 'report_final.pdf')
})

test('extensionFor extracts a lowercase extension', () => {
  assert.equal(extensionFor('PHOTO.JPEG'), 'jpeg')
})

test('mimeAllowed supports wildcards', () => {
  assert.equal(mimeAllowed('image/png', ['image/*']), true)
  assert.equal(mimeAllowed('application/pdf', ['image/*']), false)
})

test('validateFile rejects oversized and disallowed files', () => {
  const config = {
    allowedExtensions: ['pdf'],
    allowedMimeTypes: ['application/pdf'],
    maxFileSizeBytes: 100,
  }
  assert.throws(() =>
    validateFile({ fileName: 'bad.exe', fileSize: 20, mimeType: 'application/x-msdownload' }, config),
  )
  assert.throws(() =>
    validateFile({ fileName: 'large.pdf', fileSize: 101, mimeType: 'application/pdf' }, config),
  )
  assert.doesNotThrow(() =>
    validateFile({ fileName: 'good.pdf', fileSize: 100, mimeType: 'application/pdf' }, config),
  )
})

test('corsHeaders only emits headers for an allowed origin', () => {
  assert.equal(corsHeaders('https://example.com', ['https://example.com'])['Access-Control-Allow-Origin'], 'https://example.com')
  assert.deepEqual(corsHeaders('https://evil.example', ['https://example.com']), {})
})
