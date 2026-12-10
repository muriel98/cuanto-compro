import { describe, expect, it } from 'vitest'
import { extractCodeFromUrl } from './access'

describe('extractCodeFromUrl', () => {
  it('reads the code from the query string and removes it', () => {
    expect(extractCodeFromUrl('https://demo.test/?code=ABC123')).toEqual({ code: 'ABC123', cleaned: '/' })
  })

  it('keeps other parameters and the hash', () => {
    expect(extractCodeFromUrl('https://demo.test/app?x=1&code=ABC123&y=2#top')).toEqual({
      code: 'ABC123',
      cleaned: '/app?x=1&y=2#top',
    })
  })

  it('reads the code from the hash, which is never sent to the server', () => {
    expect(extractCodeFromUrl('https://demo.test/#code=ABC123')).toEqual({ code: 'ABC123', cleaned: '/' })
  })

  it('decodes encoded characters and trims spaces', () => {
    expect(extractCodeFromUrl('https://demo.test/?code=%20a%2Bb%20').code).toBe('a+b')
  })

  it('ignores URLs without a code', () => {
    expect(extractCodeFromUrl('https://demo.test/?x=1#top')).toEqual({ code: null, cleaned: '/?x=1#top' })
  })

  it('removes an empty code parameter without activating anything', () => {
    expect(extractCodeFromUrl('https://demo.test/?code=')).toEqual({ code: null, cleaned: '/' })
  })
})
