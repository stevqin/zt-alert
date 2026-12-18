import { loadingArt } from './loading-art.js'

const FINISH_MS = 520
const normalize = value => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) / 100 : null

export function createLoadingEffect(indicator, name, initial) {
  if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(loadingArt, name)) return
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return
  const state = {}
  const flip = name === 'flip'
  const water = name === 'water'
  const { draw, width = 200, height = 200, measured } = loadingArt[name]
  canvas.width = width * 2
  canvas.height = height * 2
  indicator.classList.toggle('zt-loading__indicator--wide', width > 200)
  canvas.className = 'zt-loading__art'
  indicator.dataset.effect = name
  indicator.append(canvas)
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const start = performance.now()
  let changed = start - 300
  let progress = normalize(initial)
  let target = progress
  let previous = progress
  let finishing
  let frame

  // Expose the reported value, not every interpolated animation frame.
  function announce(value) {
    if (!measured) return
    if (value == null) {
      indicator.setAttribute('aria-hidden', 'true')
      indicator.removeAttribute('role')
      indicator.removeAttribute('aria-label')
      indicator.removeAttribute('aria-valuenow')
    } else {
      indicator.removeAttribute('aria-hidden')
      indicator.setAttribute('role', 'progressbar')
      indicator.setAttribute('aria-label', '加载进度')
      indicator.setAttribute('aria-valuenow', String(Math.round(value * 10000) / 100))
    }
  }

  function level(now) {
    if (previous == null || progress == null || motion.matches) return progress
    const remaining = Math.max(0, 1 - (now - changed) / 240)
    return progress + (previous - progress) * remaining ** 3
  }

  function paint() {
    const now = performance.now()
    // Let the current flap land before taking the most recent progress sample.
    if (flip && finishing == null && target !== progress && (motion.matches || now - changed >= 200)) {
      previous = progress
      progress = target
      changed = now
    }
    // Hold the cycle at its current phase while the completion sequence takes over.
    const time = motion.matches ? .36 : ((finishing ?? now) - start) / 1000
    const finishElapsed = finishing == null ? 0 : now - finishing
    state.finishingSeconds = finishElapsed / 1000
    const done = Math.min(1, finishElapsed / FINISH_MS)
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.save()
    c.scale(2, 2)
    // Water handles its own interpolation as each incoming volume lands.
    if (motion.matches) state.flow = null
    draw(c, time, done, flip || water ? progress : level(now), previous, motion.matches ? 1 : (now - changed) / 1000, state)
    c.restore()
    if (!motion.matches && done < 1 && (!state.resting || finishing != null)) frame = requestAnimationFrame(paint)
  }

  function refresh() {
    cancelAnimationFrame(frame)
    paint()
  }

  motion.addListener(refresh)
  announce(progress)
  paint()
  return {
    update(value) {
      target = normalize(value)
      announce(target)
      if (progress === target) return
      if (!flip) {
        const now = performance.now()
        previous = level(now)
        changed = now
        progress = target
      }
      if (motion.matches || state.resting) refresh()
    },
    complete() {
      if (motion.matches || document.hidden) return 0
      if (target != null) announce(1)
      finishing = performance.now()
      if (state.resting) refresh()
      return FINISH_MS + 90
    },
    destroy() {
      announce(null)
      motion.removeListener(refresh)
      cancelAnimationFrame(frame)
      canvas.remove()
      indicator.classList.remove('zt-loading__indicator--wide')
      delete indicator.dataset.effect
    }
  }
}
