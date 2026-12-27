import type { RunState } from '../run'
export type Track = 'MENU' | 'NORMAL_1' | 'BOSS_20' | 'VICTORY' | 'GAMEOVER'
export type Manifest = Record<Track, string | null>
export function scene(view: 'lobby' | 'lab' | 'run', practice: boolean, run?: RunState | null): Track {
  if (practice || view === 'lab') return 'NORMAL_1'
  if (view === 'lobby' || !run || run.phase === 'ENROLL') return 'MENU'
  if (run.phase === 'RESULT') return run.result?.won ? 'VICTORY' : 'GAMEOVER'
  return run.phase === 'BATTLE' && (run.period === 20 || run.period === 40 || run.period === 60)
    ? 'BOSS_20'
    : 'NORMAL_1'
}
type Voice = { el: HTMLAudioElement; node: GainNode; started: boolean }
function dispose(v?: Voice) {
  if (!v) return
  v.el.pause()
  v.el.removeAttribute('src')
  v.el.load()
  v.node.disconnect()
}
export class Player {
  private current?: Voice
  private outgoing?: Voice
  private version = 0
  private key?: Track
  private timer?: number
  private pending = false
  private broken = new Set<string>()
  constructor(
    private ctx: AudioContext,
    private bus: GainNode,
    private files: Manifest,
  ) {}
  private retire() {
    clearTimeout(this.timer)
    dispose(this.outgoing)
    this.outgoing = undefined
  }
  stop() {
    ++this.version
    this.retire()
    dispose(this.current)
    this.current = undefined
    this.key = undefined
    this.pending = false
  }
  pause() {
    ++this.version
    this.pending = false
    this.retire()
    this.current?.el.pause()
  }
  async update(key: Track, enabled: boolean) {
    const url = this.files[key]
    if (key !== this.key) {
      this.version++
      this.pending = false
      this.retire()
      const prev = this.current
      this.current = undefined
      this.key = key
      if (prev) {
        if (enabled && prev.el.loop && prev.started) {
          this.outgoing = prev
          prev.node.gain.cancelScheduledValues(this.ctx.currentTime)
          prev.node.gain.setValueAtTime(prev.node.gain.value, this.ctx.currentTime)
          prev.node.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.3)
          this.timer = window.setTimeout(() => this.retire(), 310)
        } else dispose(prev)
      }
    }
    if (!enabled) {
      this.pause()
      return
    }
    if (!url || this.broken.has(url) || this.pending) return
    if (!this.current) {
      const el = new Audio(url)
      el.loop = key !== 'VICTORY' && key !== 'GAMEOVER'
      const node = this.ctx.createGain()
      node.connect(this.bus)
      this.ctx.createMediaElementSource(el).connect(node)
      this.current = { el, node, started: false }
    }
    const voice = this.current
    const { el, node } = voice
    if (!el.paused || (!el.loop && el.ended)) return
    const token = ++this.version
    this.pending = true
    try {
      node.gain.value = 0
      await el.play()
      if (this.version !== token) {
        if (voice !== this.current) el.pause()
        return
      }
      voice.started = true
      node.gain.cancelScheduledValues(this.ctx.currentTime)
      node.gain.setValueAtTime(0, this.ctx.currentTime)
      node.gain.linearRampToValueAtTime(1, this.ctx.currentTime + (el.loop ? 0.3 : 0.03))
    } catch (e) {
      if (this.version === token && (e as Error).name !== 'NotAllowedError') {
        this.broken.add(url)
        dispose(voice)
        this.current = undefined
      }
    } finally {
      if (this.version === token) this.pending = false
    }
  }
}
