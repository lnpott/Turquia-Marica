import { describe, expect, it } from 'vitest'
import { cleanEnv } from './cleanEnv.js'

describe('cleanEnv', () => {
  it('removes a leading Unicode BOM and surrounding whitespace', () => {
    const bom = String.fromCharCode(0xfeff)
    expect(cleanEnv(bom + '  https://example.supabase.co  ')).toBe('https://example.supabase.co')
  })

  it('preserves internal characters and trims ordinary values', () => {
    expect(cleanEnv('  service-role-key  ')).toBe('service-role-key')
  })

  it('returns non-string values unchanged', () => {
    expect(cleanEnv(undefined)).toBeUndefined()
    expect(cleanEnv(null)).toBeNull()
  })
})
