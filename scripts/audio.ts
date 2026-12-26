import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { MPEGDecoder } from 'mpg123-decoder'
import map from '../docs/brief/v0.2-b/data/audio-map.json' with { type: 'json' }
export async function inspectAudio(dir = map.baseDir) {
  const files = existsSync(dir) ? readdirSync(dir) : []
  const manifest: Record<string, string | null> = {}
  const errors: string[] = []
  const log: string[] = []
  for (const key of map.required) {
    const file = map.tracks[key as keyof typeof map.tracks]
    const path = join(dir, file)
    manifest[key] = null
    if (!files.includes(file)) {
      log.push(file + ' · 누락')
      continue
    }
    const stat = statSync(path)
    let error = ''
    if (!stat.isFile() || stat.size < 128 || stat.size > 128 * 1024 * 1024) error = '크기 오류'
    else {
      const bytes = readFileSync(path)
      if (/^\s*<(?:!doctype|html|head|body)/i.test(bytes.subarray(0, 256).toString())) error = 'HTML 응답'
      else {
        const decoder = new MPEGDecoder()
        try {
          await decoder.ready
          let frames = 0
          for (let i = 0; i < bytes.length; i += 65536) {
            const part = decoder.decode(bytes.subarray(i, i + 65536))
            if (part.errors.length) throw Error()
            frames += part.samplesDecoded
          }
          if (!frames) throw Error()
        } catch {
          error = '디코드 오류'
        } finally {
          decoder.free()
        }
      }
    }
    if (error) errors.push(file + ' · ' + error)
    else manifest[key] = './audio/bgm/' + file
    log.push(file + ' · ' + (error || '연결'))
  }
  return { manifest, errors, log, count: Object.values(manifest).filter(Boolean).length }
}
