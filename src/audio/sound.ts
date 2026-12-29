import { useEffect } from 'react'
import type { Timbre } from './impact073'
import { layers, render, type SoundKey } from './foley'
import { Player, type Manifest, type Track } from './music'
export type { SoundKey }
declare const __BGM__: Manifest
const files: Manifest =
  typeof __BGM__ === 'undefined'
    ? { MENU: null, NORMAL_1: null, BOSS_20: null, VICTORY: null, GAMEOVER: null }
    : __BGM__
export const connected = Object.values(files).filter(Boolean).length
export const defaultAudio = {
  masterMuted: false,
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.35,
  sfxVolume: 0.7,
}
export type AudioPrefs = typeof defaultAudio
let prefs = defaultAudio
let track: Track = 'MENU'
function mixer() {
  const ctx = new AudioContext()
  const master = ctx.createGain(),
    sfx = ctx.createGain(),
    music = ctx.createGain(),
    duck = ctx.createGain()
  sfx.connect(master)
  music.connect(duck).connect(master)
  master.connect(ctx.destination)
  return {
    ctx,
    master,
    sfx,
    music,
    duck,
    player: new Player(ctx, music, files),
    buffers: new Map<string, AudioBuffer>(),
    duckUntil: 0,
  }
}
let bus: ReturnType<typeof mixer> | undefined
const voices = new Map<AudioBufferSourceNode, number>()
const ledger = new Set<string>()
function stop(node: AudioBufferSourceNode) {
  voices.delete(node)
  node.stop()
  node.disconnect()
}
export function stopSfx() {
  for (const node of voices.keys()) stop(node)
}
export function playSfx(key: SoundKey, id: string, scale = 1, breakGuard = true, timbre?: Timbre) {
  if (ledger.has(id)) return
  ledger.add(id)
  if (ledger.size > 512) ledger.delete(ledger.values().next().value!)
  if (!bus || document.hidden || prefs.masterMuted || !prefs.sfxEnabled || !prefs.sfxVolume) return
  const { ctx, buffers, sfx, duck } = bus
  if (ctx.state !== 'running') return
  try {
    const start = ctx.currentTime
    if ((key === 'ko' || key === 'hit.hp' || key === 'guard.full') && scale >= 1 && start >= bus.duckUntil) {
      bus.duckUntil = start + 0.18
      duck.gain.cancelScheduledValues(start)
      duck.gain.setValueAtTime(0.708, start)
      duck.gain.linearRampToValueAtTime(1, start + 0.18)
    }
    for (const [cue, offset, weight] of key === 'guard.partial' &&
    (timbre === 'crush' || timbre === 'pencil' || timbre === 'heavy08' || timbre === 'stampD')
      ? layers('hit.hp')
      : layers(key, breakGuard)) {
      const flavor = cue === 'hit.hp' || cue.startsWith('launch.') ? timbre : undefined
      const cache = flavor ?? cue
      let buffer = buffers.get(cache)
      if (!buffer) {
        const data = render(cue, ctx.sampleRate, flavor)
        buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
        buffer.getChannelData(0).set(data)
        buffers.set(cache, buffer)
      }
      if (voices.size >= 8) stop([...voices.entries()].sort((a, b) => a[1] - b[1])[0][0])
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const level = ctx.createGain()
      level.gain.value = weight * scale
      src.connect(level).connect(sfx)
      src.onended = () => {
        voices.delete(src)
        level.disconnect()
      }
      voices.set(src, weight * scale)
      src.start(start + offset / 1000)
      if (import.meta.env.DEV)
        window.dispatchEvent(
          new CustomEvent('daesong-cue', {
            detail: { cue, id, timbre: flavor, offset, at: start + offset / 1000, frame: performance.now() },
          }),
        )
    }
  } catch {
    stopSfx()
  }
}
function sync() {
  if (!bus) return
  const { ctx, master, music, sfx, player } = bus
  master.gain.value = prefs.masterMuted ? 0 : 1
  music.gain.value = prefs.musicEnabled ? prefs.musicVolume : 0
  sfx.gain.value = prefs.sfxEnabled ? prefs.sfxVolume : 0
  if (document.hidden || !sfx.gain.value || prefs.masterMuted) stopSfx()
  if (document.hidden) {
    player.pause()
    return
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  void player.update(track, !prefs.masterMuted && prefs.musicEnabled && prefs.musicVolume > 0).catch(() => {})
}
function activate(event: Event) {
  if (!event.isTrusted || document.hidden || typeof AudioContext === 'undefined') return
  if (event instanceof KeyboardEvent && (event.repeat || event.metaKey || event.ctrlKey || event.altKey))
    return
  try {
    bus ??= mixer()
    sync()
  } catch {
    /* Device unavailable. Gameplay remains independent. */
  }
}
export function useSound(next: Track, settings: AudioPrefs) {
  useEffect(() => {
    track = next
    prefs = settings
    sync()
  }, [next, settings])
  useEffect(() => {
    for (const name of ['pointerdown', 'pointerup', 'click', 'keydown'])
      window.addEventListener(name, activate, true)
    document.addEventListener('visibilitychange', sync)
    return () => {
      for (const name of ['pointerdown', 'pointerup', 'click', 'keydown'])
        window.removeEventListener(name, activate, true)
      document.removeEventListener('visibilitychange', sync)
      stopSfx()
      bus?.player.stop()
      void bus?.ctx.close().catch(() => {})
      bus = undefined
    }
  }, [])
}
