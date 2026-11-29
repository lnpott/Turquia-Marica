import { describe, expect, it } from 'vitest'
import { cleanEnv } from './cleanEnv.js'

describe('cleanEnv', () => {
  it('removes a leading Unicode BOM and surrounding whitespace', () => {
    expect(cleanEnv('\\uFEFF  https://example.supabase.co  ')).toBe('https://example.supabase.co')
  })

  it('preserves internal characters and does not mutate ordinary values', () => {
    expect(cleanEnv('  service-role-key  ')).toBe('service-role-key')
  })

  it('returns non-string values unchanged', () => {
    expect(cleanEnv(undefined)).toBeUndefined()
    expect(cleanEnv(null)).toBeNull()
  })
})
