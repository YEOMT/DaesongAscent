import { transient, type Timbre } from './impact073'
// Short non-musical transients. The envelopes model contact, material resonance,
// friction and releases independently, in milliseconds. No samples or network.
export const lengths = {
  'guard.gain': 90,
  'launch.counter': 100,
  'launch.scrap': 112,
  'launch.machine': 100,
  'status.burn': 150,
  'guard.full': 139,
  'guard.partial': 65,
  'guard.break': 70,
  'hit.hp': 132,
  evade: 110,
  'status.opening': 75,
  ko: 180,
  'split.pop': 104,
  'clip.close': 86,
  'clip.open': 123,
  'launch.candy': 112,
  'launch.fizz': 98,
  'launch.chalk': 133,
  'launch.paper': 117,
  'launch.pen': 85,
  'launch.case': 111,
  'launch.EN': 109,
  'launch.SC': 130,
  'launch.cool': 118,
  'launch.TE': 106,
  'launch.PE': 111,
  'launch.book': 96,
  'launch.scooter': 140,
  'launch.speaker': 120,
  'launch.teacherEN': 102,
  'launch.teacherSC': 124,
  'launch.teacherTE': 120,
  'launch.teacherPE': 124,
  'launch.device': 97,
}
export type Cue = keyof typeof lengths
export type SoundKey = Exclude<Cue, 'guard.break'>
export function layers(key: SoundKey, breakGuard = true): [Cue, number, number][] {
  if (key !== 'guard.partial') return [[key, 0, 1]]
  const result: [Cue, number, number][] = [[key, 0, 0.78]]
  if (breakGuard) result.push(['guard.break', 12, 0.54])
  result.push(['hit.hp', 26, 1])
  return result
}
export function render(key: Cue, rate: number, timbre?: Timbre) {
  const ms = lengths[key]
  if (key === 'hit.hp' && timbre === 'stampD') return transient('stampD', rate, 144)
  if (timbre === 'heavy08') timbre = 'heavy'
  if (key === 'hit.hp' && (timbre === 'crush' || timbre === 'pencil'))
    return transient(timbre, rate, timbre === 'crush' ? 245 : 68)
  if (key === 'hit.hp' && (timbre === 'heavy' || timbre === 'spark'))
    return transient(timbre, rate, timbre === 'heavy' ? 205 : 90)
  if (key.startsWith('launch.') && (timbre === 'swing' || timbre === 'shoot'))
    return transient(timbre, rate, timbre === 'swing' ? 132 : 120)
  if (
    key === 'guard.full' ||
    key === 'guard.partial' ||
    key === 'guard.break' ||
    key === 'hit.hp' ||
    key === 'clip.close' ||
    key === 'clip.open' ||
    key === 'launch.paper'
  )
    return transient(key, rate, ms)
  const out = new Float32Array(Math.ceil((rate * ms) / 1000))
  let seed = 31
  for (const char of key) seed = (seed * 151 + char.charCodeAt(0)) >>> 0
  let low = 0,
    mid = 0
  for (let i = 0; i < out.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const n = seed / 2147483648 - 1
    low += 0.09 * (n - low)
    mid += 0.47 * (n - mid)
    const high = n - mid,
      t = (i * 1000) / rate,
      x = t / ms
    const ring = (hz: number, glide = 0) => Math.sin(0.002 * Math.PI * t * (hz + glide * x))
    const fall = (time: number, delay = 0) => (t < delay ? 0 : Math.exp((delay - t) / time))
    const rush = Math.sin(Math.PI * x) ** 2
    const chatter = (hz: number) => Math.max(0, ring(hz)) ** 6
    const rubber = fall(32) * ring(367, -176) + low * fall(21)
    const teeth = chatter(95) * (mid + 0.36 * ring(1660))
    const glass = fall(44) * (0.32 * ring(3261) + 0.16 * ring(5230))
    let v: number
    switch (key) {
      case 'guard.gain':
        v = rush * (mid + 0.48 * high) * (0.34 + chatter(61))
        break
      case 'launch.scrap':
        // Buckling sheet metal. Two creases, followed by a loose tab.
        v =
          high * fall(13) +
          ring(501, -302) * fall(22) * 0.45 +
          teeth * fall(23, 25) +
          ring(2142) * fall(24, 61) * 0.19
        break
      case 'launch.machine':
        v = (mid * 0.7 + ring(1370, 210) * 0.24) * chatter(130) + high * fall(7, 43) + low * fall(27)
        break
      case 'status.burn':
        // Short rush of air with two isolated crackles.
        v = (low * 1.6 + mid * 0.35) * rush + high * (fall(7) + fall(5, 46) + fall(6, 90))
        break
      case 'launch.counter':
        // A spring catch and the short return stroke of a binder clip.
        v = high * fall(6) + rush * (0.34 * ring(530, 310) + mid * 0.8) + teeth * fall(15, 49)
        break
      case 'evade':
        v = rush * (low * 1.5 + mid * 0.35) + fall(13, 66) * (0.36 * high + 0.18 * ring(810, 100))
        break
      case 'status.opening':
        v = rush * chatter(135) * (n + 0.32 * ring(740, 560))
        break
      case 'ko':
        v = rubber * 0.65 + fall(28, 103) * (0.65 * ring(107) + low * 1.1) + mid * fall(9, 105)
        break
      case 'split.pop':
        v = fall(17) * (ring(536, -268) + high * 0.44) + fall(14, 25) * (ring(704, 438) * 0.65 + mid)
        break
      case 'launch.candy':
        v = (rubber + ring(320, 170) * rush) * 0.43 + chatter(78) * high * fall(44)
        break
      case 'launch.fizz':
        v = (mid + high * 0.38 + ring(908, 648) * 0.25) * rush * (0.46 + chatter(118))
        break
      case 'launch.chalk':
        v = fall(41) * (chatter(94) * high + ring(2750, -201) * 0.16) + (high * 0.34 + mid) * rush * 0.67
        break
      case 'launch.pen':
        v = rush * (high * 0.35 + mid * 0.34 + 0.1 * ring(1450, -371))
        break
      case 'launch.case':
        v = rush * (1.46 * low + teeth * 0.24)
        break
      case 'launch.EN':
        v = mid * fall(18) + rush * high * chatter(44) + ring(2310) * fall(12, 73) * 0.2
        break
      case 'launch.SC':
        v = glass + (mid + low) * rush * 0.56
        break
      case 'launch.cool':
        v = (high * 0.63 + mid * 0.51) * rush
        break
      case 'launch.TE':
        v = teeth * fall(88) + rubber * 0.45
        break
      case 'launch.device':
        v = rubber * 0.74 + ring(730, -520) * fall(36) * 0.19
        break
      case 'launch.PE':
        v = high * fall(27) + rubber * 0.45 + mid * chatter(34) * rush
        break
      case 'launch.book':
        v = (0.46 + chatter(38)) * rush * (mid + high * 0.24)
        break
      case 'launch.scooter':
        v = (low * 1.34 + chatter(51) * mid + 0.13 * ring(380, 210)) * rush
        break
      case 'launch.speaker':
        v = ring(82, 31) * rush * (0.5 + chatter(23) * 0.23) + low * fall(20)
        break
      case 'launch.teacherEN':
        v = (high * 0.58 + ring(1210, 387) * 0.19) * chatter(33) + low * fall(15)
        break
      case 'launch.teacherSC':
        v = glass + fall(33, 47) * (0.31 * ring(2740) + mid)
        break
      case 'launch.teacherTE':
        v = teeth * rush + glass * 0.48 + low * chatter(30)
        break
      case 'launch.teacherPE':
        v = rubber * 0.7 + mid * fall(24, 62) + ring(1160, -543) * 0.14 * rush
        break
    }
    out[i] = Math.tanh(v) * 0.67 * Math.min(1, t * 2, (ms - t) * 0.2)
  }
  return out
}
