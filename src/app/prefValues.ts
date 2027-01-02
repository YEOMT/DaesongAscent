import type { Prefs } from './preferences'

// Older recordings can omit settings. Reject unknown fields on import while
// still recovering the usable subset of an existing device's preferences.
export function readPrefs(input: unknown, strict: boolean): Partial<Prefs> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('설정 형식 오류')
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(input)) {
    let valid = false
    switch (key) {
      case 'hero':
        valid = value === 'boy' || value === 'girl'
        break
      case 'speed':
        valid = value === 0 || value === 1 || value === 2
        break
      case 'musicVolume':
      case 'sfxVolume':
        valid = typeof value === 'number' && value >= 0 && value <= 1
        break
      case 'masterMuted':
      case 'musicEnabled':
      case 'sfxEnabled':
      case 'reduced':
      case 'shake':
      case 'propsMotion':
      case 'haptics':
      case 'effectColors':
        valid = typeof value === 'boolean'
    }
    if (valid) result[key] = value
    else if (strict) throw Error('설정 값 오류')
  }
  return result
}
