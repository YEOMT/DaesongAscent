// Render the supplied impact envelopes into one cached mono SFX buffer.
// The game's mixer owns playback, muting, cancellation, polyphony and ducking.
export type Timbre = 'swing' | 'shoot' | 'spark' | 'heavy' | 'pencil' | 'crush' | 'heavy08' | 'stampD'
type Voice = 'sine' | 'triangle' | 'wood' | 'paper'
type Layer = [ms: number, gain: number, from: number, to: number, wave?: Voice, delay?: number]
const tones = {
  'launch.paper': [
    [93, 0.49, 4700, 1300, 'paper'],
    [85, 0.32, 2000, 2600, 'paper', 20],
  ],
  'clip.open': [
    [56, 0.45, 3100, 1000, 'paper'],
    [110, 0.18, 1850, 1560],
    [90, 0.12, 2890, 2460, 'sine', 4],
  ],
  'clip.close': [
    [62, 0.52, 1320, 450, 'wood'],
    [80, 0.32, 450, 164, 'triangle'],
  ],
  swing: [[132, 0.4, 440, 4000, 'paper']],
  shoot: [
    [108, 0.14, 2400, 450, 'triangle'],
    [120, 0.16, 2200, 720, 'paper'],
  ],
  'guard.full': [
    [42, 0.27, 3000, 600, 'paper'],
    [139, 0.13, 1290, 1130],
    [112, 0.09, 2030, 1870],
    [80, 0.16, 420, 214, 'triangle'],
  ],
  // The partial shield and fracture are distinct layers. The remaining
  // health contact is scheduled only once by foley.layers().
  'guard.partial': [
    [57, 0.28, 2800, 300, 'paper'],
    [65, 0.16, 830, 260, 'triangle'],
  ],
  'guard.break': [
    [70, 0.28, 151, 51],
    [52, 0.32, 2600, 200, 'wood'],
  ],
  'hit.hp': [
    [120, 0.28, 164, 49],
    [95, 0.23, 473, 100, 'triangle'],
    [87, 0.31, 2450, 260, 'wood'],
    [55, 0.12, 2600, 520, 'paper'],
  ],
  pencil: [
    [51, 0.4, 3270, 460, 'wood'],
    [42, 0.18, 1180, 560, 'triangle'],
    [64, 0.17, 410, 175],
  ],
  stampD: [
    [144, 0.33, 167, 54],
    [96, 0.24, 610, 104, 'triangle'],
    [62, 0.37, 2590, 370, 'wood'],
    [67, 0.16, 3500, 810, 'paper', 7],
  ],
  crush: [
    [245, 0.58, 142, 41],
    [122, 0.34, 495, 72, 'triangle'],
    [85, 0.55, 3280, 240, 'wood'],
    [52, 0.28, 5970, 1000, 'paper'],
    [180, 0.21, 96, 39, 'sine', 13],
  ],
  heavy: [
    [205, 0.4, 166, 45],
    [118, 0.31, 480, 94, 'triangle'],
    [180, 0.47, 2370, 180, 'wood'],
    [65, 0.2, 3100, 210, 'paper'],
  ],
  spark: [
    [77, 0.22, 1090, 300, 'triangle'],
    [90, 0.25, 4200, 1700, 'paper'],
    [70, 0.23, 172, 85],
  ],
} satisfies Record<string, Layer[]>

export function transient(key: keyof typeof tones, rate: number, length: number) {
  const out = new Float32Array(Math.ceil((length * rate) / 1000))
  for (const [ms, gain, from, to, wave = 'sine', delay = 0] of tones[key] as Layer[]) {
    const start = Math.round((rate * delay) / 1000),
      samples = Math.round((rate * ms) / 1000)
    let phase = 0,
      seed = 17017,
      low = 0,
      band = 0
    for (let i = 0; i < samples && start + i < out.length; i++) {
      const hz = from * (to / from) ** (i / samples)
      const t = (1000 * i) / rate
      const level = t < 2 ? (gain * t) / 2 : gain * (0.0001 / gain) ** ((t - 2) / (ms - 2))
      let sample: number
      if (wave === 'wood' || wave === 'paper') {
        // A local noise stream passes through a swept state-variable filter.
        // No call to the run's random generator or Math.random.
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const f = 2 * Math.sin(Math.PI * Math.min(0.12, hz / rate))
        low += f * band
        band += f * (seed / 2147483648 - 1 - low - 1.25 * band)
        sample = wave === 'paper' ? band : low
      } else {
        phase += hz / rate
        sample = wave === 'sine' ? Math.sin(phase * 2 * Math.PI) : 1 - 4 * Math.abs((phase % 1) - 0.5)
      }
      out[start + i] += sample * level
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.6) * 0.84
  return out
}
