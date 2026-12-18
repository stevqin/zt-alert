import { clamp, ease, gradient, oval, path, percent } from './loading-draw.js'
import { createFlow, surface } from './loading-water-flow.js'

const period = .96
const formation = .14
const gravity = 1550
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
const estimated = drops => .14 + .62 * (1 - Math.exp(-drops * .066))

// The lower edge of the drop is independent of the target, even during rapid updates.
function tip(age) {
  return 16 + 22 * smooth(age / formation) + .5 * gravity * Math.max(0, age - formation) ** 2
}

function collision(drop, cycle, age, line) {
  if (drop.cycle !== cycle || age <= drop.age) {
    drop.cycle = cycle
    drop.hit = null
    drop.origin = 38
  }
  const gap = line - tip(age)
  if (drop.hit == null && gap <= 0) {
    // Reconstruct contact between frames. For a first paint or a skipped cycle
    // the current waterline is the only sample available.
    if (drop.gap > 0 && drop.age < age && age - drop.age < .08) {
      drop.hit = drop.age + (age - drop.age) * drop.gap / (drop.gap - gap)
    } else {
      drop.hit = Math.min(age, formation + Math.sqrt(2 * Math.max(0, line - 38) / gravity))
    }
    drop.origin = tip(drop.hit)
  }
  drop.age = age
  drop.gap = gap
  return drop.hit == null ? -1 : age - drop.hit
}

function drawWaitingDrop(c, age, impact) {
  if (impact >= .055) return
  const size = smooth(age / formation)
  const squash = smooth(impact / .055)
  const stretch = 1 + .35 * Math.exp(-(((age - formation) / .09) ** 2)) - .65 * squash
  drawBead(c, tip(age), size * 10, stretch, smooth((age - formation) / .19))
}

function drawBead(c, head, radius, stretch, round) {
  const size = radius / 10
  c.save()
  c.translate(100, head - radius * stretch)
  c.scale(size / Math.sqrt(stretch), size * stretch)
  // Surface tension rounds the neck once the drop releases.
  const neck = -16 + 6 * round
  const shoulder = 2 + 4 * round
  path(c, 'M0 ' + neck + ' C-' + shoulder + ' -10 -10 -6 -10 0 A10 10 0 1 0 10 0 C10 -6 ' + shoulder + ' -10 0 ' + neck,
    gradient(c.createRadialGradient(-3, -3, 1, 0, 0, 12), '#dbffff', '#41eaff', '#1672ff'))
  oval(c, -4, -3, 2, 3, '#fff')
  c.restore()
}

function splash(c, origin, impact, strength) {
  if (impact < .04 || impact > .5 || strength < .15) return
  // Droplets leave the impact point with different velocities, then fall back under gravity.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const t = impact - .04 - i * .018
      if (t <= 0) continue
      const vx = 58 + i * 54 + side * 9
      const vy = (285 - 41 * i + side * 13) * strength
      const x = 100 + side * (7 + vx * t)
      const y = origin - vy * t + .5 * gravity * t * t
      if (y > origin) continue
      const r = 2.9 - i * .7
      oval(c, x, y, r, r * 1.18, '#73edff', '#bbffff', .7)
    }
  }
}

function wave(x, impact, strength) {
  if (impact <= 0 || impact > .42) return 0
  const d = Math.abs(x - 100)
  const decay = strength * ease(impact / .05) * (1 - impact / .42) ** 2
  // A short depression rebounds into a central jet. A pair of crests travels outwards.
  const center = 19 * Math.cos(impact * 24) * Math.exp(-d * d / 95)
  const front = d - impact * 215 - 4
  const crest = 13 * Math.exp(-front * front / 85)
  const wake = 6 * Math.exp(-((front + 13) ** 2) / 95)
  return (center - crest + wake) * decay
}

function drawInflow(c, { head, tail, r, length }) {
  if (head <= 16 || r < .01) return
  if (length < 3 * r) {
    const round = smooth((head - 24) / 108)
    drawBead(c, head, r, 1 + .16 * (1 - round), round)
    return
  }
  const fill = gradient(c.createLinearGradient(100 - r, 0, 100 + r, 0),
    '#187ed9', '#96fbff', '#47dcff', '#1391f8', '#73ebff')
  // Round the leading edge and the pinching tail. Narrow the stream away from the inlet.
  const neck = r * (.96 - .36 * clamp((length - 2 * r) / 48))
  const shoulder = Math.min(head - r, tail + r)
  const bottom = head - r
  c.beginPath()
  c.moveTo(100 - neck, shoulder)
  c.quadraticCurveTo(100 - neck, tail, 100, tail)
  c.quadraticCurveTo(100 + neck, tail, 100 + neck, shoulder)
  c.bezierCurveTo(100 + neck, shoulder + r, 100 + r, bottom - r, 100 + r, bottom)
  c.arc(100, bottom, r, 0, Math.PI)
  c.bezierCurveTo(100 - r, bottom - r, 100 - neck, shoulder + r, 100 - neck, shoulder)
  c.fillStyle = fill
  c.fill()
  c.strokeStyle = '#aef9ff'
  c.lineWidth = 1
  c.stroke()
  oval(c, 100 - r * .42, bottom - .12 * r, r * .16, r * .28, '#ffffffde')
}

function waiting(state, time, done) {
  // Finish just the current drop on close, without spawning a new one.
  const cycle = Math.floor(time / period)
  const age = time - cycle * period + (state.finishingSeconds || 0)
  const finish = smooth(done / .76)
  const fill = value => value + (1 - value) * finish
  const drop = state.drop ?? (state.drop = {})
  const impact = collision(drop, cycle, age, surface(fill(estimated(cycle))))
  const level = fill(estimated(cycle + ease(impact / .16)))
  const line = surface(level)
  const strength = Math.sqrt(clamp((drop.origin - 38) / 94)) * clamp((line - 16) / 28)
  return { age, level, line, impact, strength, origin: drop.origin }
}

export function water(c, time, done, progress, previous, elapsed, state = {}) {
  let poolState
  if (progress == null) {
    state.flow = null
    poolState = waiting(state, time, done)
  } else {
    state.drop = null
    const flow = state.flow ?? (state.flow = createFlow(progress))
    const finish = state.finishingSeconds || 0
    poolState = flow(done ? 1 : progress, time + finish, done ? finish : elapsed)
  }
  state.resting = poolState.resting
  const { age, drops, level, line } = poolState
  const now = time + (state.finishingSeconds || 0)
  const impacts = drops ? poolState.impacts.map(hit => ({
    impact: now - hit.at,
    origin: hit.origin,
    strength: hit.strength * clamp((line - 16) / 34) * clamp(level / .045)
  })) : [poolState]
  const rim = gradient(c.createLinearGradient(40, 16, 155, 185), '#eefeff', '#68c7ff', '#286aca', '#cefcff')
  oval(c, 100, 100, 91, 91, rim, '#357beaa6', 1.5)
  oval(c, 100, 100, 87, 87, '#122d64')
  c.save()
  oval(c, 100, 100, 84, 84, gradient(c.createLinearGradient(0, 16, 0, 184), '#10234b', '#20539a'))
  c.clip()
  if (line > 16) {
    if (drops) {
      for (const drop of drops) drawInflow(c, drop)
    } else drawWaitingDrop(c, age, poolState.impact)
    for (const hit of impacts) splash(c, hit.origin, hit.impact, hit.strength)
  }

  // The surface masks the falling drop and catches returning spray.
  const pool = gradient(c.createLinearGradient(0, line, 0, 190), '#58f5ff', '#1289ff', '#3045de')
  c.beginPath()
  for (let x = 14; x <= 186; x += 2) {
    let drift = drops ? 0 : .9 * Math.sin((x - 100) * .072) * Math.cos(time * 4) * Math.sin(level * Math.PI)
    for (const hit of impacts) drift += wave(x, hit.impact, hit.strength)
    c.lineTo(x, line + drift)
  }
  c.lineTo(186, 190)
  c.lineTo(14, 190)
  c.closePath()
  c.fillStyle = pool
  c.fill()
  c.strokeStyle = level > 0 && level < 1 ? '#c3ffffed' : 'transparent'
  c.lineWidth = 1.6
  c.stroke()
  c.clip()
  if (drops) {
    // Entrained air follows the stream down and rises back to the surface.
    for (const { origin, strength, impact } of impacts) {
      for (let i = 0; i < 5; i++) {
        const t = impact - i * .021
        if (t <= 0 || t >= .43) continue
        const y = origin + strength * (145 + i * 35) * t * (1 - t / .43)
        const x = 100 + (i - 2) * (4 + t * 26)
        const r = (1.3 + i % 3) * (1 - t / .43)
        oval(c, x, y, r, r, '#ecffff38', '#eaffff99')
      }
    }
  } else {
    for (let i = 0; i < 13; i++) {
      const x = 35 + i * 39 % 132
      const y = 188 - ((time * (21 + i % 4 * 7) + i * 41) % 174)
      const r = 1.6 + i % 4
      oval(c, x, y, r, r, '#ecffff24', '#eaffff8c')
      oval(c, x - r * .3, y - r * .4, r * .32, r * .2, '#fff')
    }
  }
  c.restore()
  path(c, 'M32 72 A74 74 0 0 1 136 35 Q139 38 133 38 A74 74 0 0 0 32 72', '#ffffff9c')
  path(c, 'M109 177 Q152 171 170 128 Q158 172 109 177', '#c1ffffb8')
  if (progress != null || done > 0) {
    c.save()
    c.globalAlpha = progress == null ? clamp((done - .61) * 6) : 1
    c.shadowColor = '#072358b0'
    c.shadowBlur = 6
    c.font = 'bold 42px Arial, sans-serif'
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    const y = progress == null ? 115 : 134
    if (progress != null) {
      c.strokeStyle = '#09307077'
      c.lineWidth = 3
      c.strokeText(percent(level), 100, y)
    }
    c.fillText(percent(level), 100, y)
    c.restore()
  }
}
