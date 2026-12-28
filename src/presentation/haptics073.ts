// Physical feedback is wall-clock limited across adjacent scenes. Each scene
// can cancel only its own pulse, never one that began after it unmounted.
let owner: symbol | undefined
let last = -Infinity,
  busyUntil = 0
export function haptics073() {
  const token = Symbol()
  let until = 0
  function send(ms: number | number[]) {
    try {
      if (
        !ms ||
        document.hidden ||
        !document.hasFocus() ||
        !navigator.userActivation?.hasBeenActive ||
        typeof navigator.vibrate !== 'function'
      )
        return
      const now = performance.now()
      if (now >= last && (now - last < 80 || now < busyUntil)) return
      if (navigator.vibrate(ms)) {
        owner = token
        last = now
        until = now + (Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms)
        busyUntil = until
      }
    } catch {
      // Unsupported devices and permission policies must never interrupt playback.
    }
  }
  function stop() {
    if (owner !== token) return
    owner = undefined
    busyUntil = 0
    try {
      if (performance.now() < until) navigator.vibrate(0)
    } catch {
      // The device may be suspended already.
    }
  }
  return { send, stop }
}
