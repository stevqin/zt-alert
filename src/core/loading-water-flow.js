import { clamp } from './loading-draw.js'

const radius = 84
const top = 100 - radius
const bottom = 100 + radius
const area = Math.PI * radius ** 2
const gravity = 3400

// Water below a horizontal chord, expressed as a fraction of the globe.
function occupied(y) {
  const h = (y - 100) / radius
  return (Math.acos(h) - h * Math.sqrt(1 - h * h)) / Math.PI
}

// Equal volumes raise the surface less at the equator. Subtract water still
// in flight and solve for the chord at which the remaining volume fits.
export function surface(total, drops = []) {
  if (total <= 0) return bottom
  if (total >= 1 && !drops.length) return top
  let lo = top
  let hi = bottom
  for (let i = 0; i < 16; i++) {
    const y = (lo + hi) / 2
    let fill = total
    for (const drop of drops) fill -= drop.volume * clamp((y - drop.tail) / drop.length)
    if (occupied(y) > fill) lo = y
    else hi = y
  }
  return (lo + hi) / 2
}

function pour(drops, volume, now, line) {
  // Split normal updates into a short succession of beads. A large jump
  // instead keeps the inlet open long enough to form a continuous jet.
  const count = volume > .2 ? 1 : Math.min(4, Math.ceil(volume / .04))
  const portion = volume / count
  const r = Math.min(16, radius * Math.sqrt(portion))
  const length = 2 * r + Math.max(0, portion * area - Math.PI * r * r) / (2 * r)
  const spacing = .061
  const flight = .4 - (count - 1) * spacing
  const speed = Math.max(0, (line - top + length) / flight - gravity * flight / 2)
  for (let i = 0; i < count; i++) {
    drops.push({ start: now + i * spacing, volume: portion, r, length, speed })
  }
}

// Keep the water in flight local to one Loading instance. Animation time is in seconds.
export function createFlow(initial) {
  let target = initial
  let level = initial
  let line = surface(initial)
  let drops = []
  let impacts = []
  let drain

  return function sample(value, now, elapsed) {
    if (value !== target) {
      const start = now - elapsed
      if (value < target || drain) {
        // A correction supersedes pending inflow. Drain only the water already present.
        drops = []
        impacts = []
        drain = value < level ? { from: level, start } : null
        target = level
      }
      if (value > target) {
        // Batch frequent tiny reports while the last bead is forming at the inlet.
        const last = drops[drops.length - 1]
        if (last && start >= last.start && start - last.start < .05 && !last.landed && last.volume + value - target <= .04) {
          drops.pop()
          pour(drops, last.volume + value - target, last.start, line)
        } else pour(drops, value - target, start, line)
      }
      target = value
    }
    impacts = impacts.filter(hit => now - hit.at < .55)
    if (drain) {
      const t = clamp((now - drain.start) / .24)
      level = value + (drain.from - value) * (1 - t) ** 3
      line = surface(level)
      if (t === 1) drain = null
    }
    if (drops.length) {
      for (const drop of drops) {
        const age = Math.max(0, now - drop.start)
        drop.head = top + drop.speed * age + .5 * gravity * age ** 2
        drop.tail = drop.head - drop.length
        if (drop.landed || drop.head < line) continue
        drop.landed = true
        const velocity = Math.sqrt(drop.speed ** 2 + 2 * gravity * (line - top))
        const at = drop.start + (velocity - drop.speed) / gravity
        const strength = clamp(velocity / 900) * clamp(drop.r / 10)
        if (now - at < .55) impacts.push({ at, origin: line, strength })
      }
      if (drops.some(drop => drop.landed)) {
        const next = surface(target, drops)
        drops = drops.filter(drop => drop.tail < next)
        level = drops.length ? Math.min(target, Math.max(level, occupied(next))) : target
        line = surface(level)
      }
    }
    return { drops, impacts, level, line, resting: !drops.length && !impacts.length && !drain }
  }
}
