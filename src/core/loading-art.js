// Drawing coordinates use each scene’s logical dimensions, independent of canvas resolution.
const tau = Math.PI * 2
const clamp = value => Math.min(1, Math.max(0, value))
const ease = t => 1 - (1 - clamp(t)) ** 3

function percent(value) {
  return (value >= 1 ? 100 : Math.min(99, Math.round(value * 100))) + '%'
}

function gradient(g, ...colors) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function oval(c, x, y, rx, ry, fill, stroke, width = 1) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}

function path(c, data, fill) {
  c.fillStyle = fill
  c.fill(new Path2D(data))
}

function ball(c, x, y, r, light, dark) {
  const glass = c.createRadialGradient(x - r * .32, y - r * .46, 0, x, y, r)
  oval(c, x, y, r, r, gradient(glass, '#fff', light, dark), '#ffffff80')
  oval(c, x - r * .29, y - r * .48, r * .21, r * .14, '#fff')
}

function water(c, time, done, progress) {
  const cycle = time / 1.12
  const phase = cycle % 1
  const impact = (phase - .54) / .46
  // Only the impact raises the estimated level. Waiting can never fill the globe.
  const drops = Math.floor(cycle) + ease(impact * 2)
  const level = progress ?? (.18 + .59 * (1 - Math.exp(-drops * .32)))
  const fill = done >= .67 ? 1 : level + (1 - level) * ease(done * 1.5)
  const line = 184 - fill * 168
  const amplitude = Math.min(1, fill * 16, (1 - fill) * 16)
  const splash = Math.sin(Math.PI * clamp(impact)) * amplitude
  const rim = gradient(c.createLinearGradient(40, 16, 155, 185), '#eefeff', '#68c7ff', '#286aca', '#cefcff')
  oval(c, 100, 100, 91, 91, rim, '#357beaa6', 1.5)
  oval(c, 100, 100, 87, 87, '#122d64')
  c.save()
  oval(c, 100, 100, 84, 84, gradient(c.createLinearGradient(0, 16, 0, 184), '#10234b', '#20539a'))
  c.clip()
  const pool = gradient(c.createLinearGradient(0, line - 5, 0, 190), '#54f4ff', '#1289ff', '#3045de')
  for (const side of [-1, 1]) {
    c.beginPath()
    for (let x = 14; x <= 186; x += 2) {
      const d = x - 100
      const wave = Math.sin(d * .063 + side * time * 4.4) * 4 + Math.cos(d * .1 - time * 3) * 2
      const ripple = Math.cos(d * .16 - impact * 8) * 9 * Math.exp(-Math.abs(d) / 42)
      const y = line + amplitude * (wave + side * 2) + splash * ripple
      c.lineTo(x, y)
    }
    c.lineTo(186, 190)
    c.lineTo(14, 190)
    c.closePath()
    c.fillStyle = side < 0 ? '#71ecffad' : pool
    c.fill()
    c.strokeStyle = '#c3ffffad'
    c.lineWidth = 1.6
    c.stroke()
  }
  for (let i = 0; i < 13; i++) {
    const x = 35 + i * 39 % 132
    const y = 188 - ((time * (21 + i % 4 * 7) + i * 41) % 174)
    if (y < line + 11) continue
    const r = 1.6 + i % 4
    oval(c, x, y, r, r, '#ecffff24', '#eaffff8c')
    oval(c, x - r * .3, y - r * .4, r * .32, r * .2, '#fff')
  }
  if (done === 0 && fill < .94) {
    if (impact < 0) {
      const fall = phase / .54
      c.save()
      const size = clamp((line - 16) / 44)
      const start = 16 + size * 16
      c.translate(100, start + (line - start) * fall ** 2)
      c.scale(size * (1 - .18 * fall), size * (1 + .18 * fall))
      path(c, 'M0 -19 C-1 -12 -11 -4 -11 3 A11 11 0 1 0 11 3 C11 -4 1 -12 0 -19',
        gradient(c.createLinearGradient(0, -16, 0, 14), '#dcffff', '#47f5ff', '#1681ff'))
      oval(c, -4, 0, 2.2, 4, '#fff')
      c.restore()
    } else {
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = 100 + sign * (12 + i * 15) * ease(impact)
          const y = line - splash * (18 + (i * 17 + sign * 4) % 27)
          oval(c, x, y, 3 * (1 - impact), 4 * (1 - impact), '#9fffff')
        }
      }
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
    c.fillText(percent(fill), 100, 115)
    c.restore()
  }
}

function radar(c, time, done) {
  const angle = time * 3.2
  const sweep = ease(done * 1.7)
  c.translate(100, 100)
  oval(c, 0, 0, 95, 95, '#042f36', '#45bdaa', 2)
  oval(c, 0, 0, 82, 82, gradient(c.createRadialGradient(0, 0, 0, 0, 0, 82), '#115254', '#042329'), '#5defc4')
  for (let r = 20; r < 81; r += 20) oval(c, 0, 0, r, r, null, '#92ffd837')
  for (let i = 0; i < 120; i++) {
    c.fillStyle = i % 10 ? '#63d2bf91' : '#a4ffda'
    c.fillRect(-.7, -91, 1.4, i % 10 ? 3 : 7)
    if (i % 15 === 0) {
      c.fillStyle = '#94fff436'
      c.fillRect(-.5, -82, 1, 82)
    }
    c.rotate(tau / 120)
  }
  c.save()
  c.rotate(angle)
  if (c.createConicGradient) {
    const beam = c.createConicGradient(-Math.PI / 2, 0, 0)
    beam.addColorStop(0, '#35ffb200')
    beam.addColorStop(.25, '#35ffb2ba')
    beam.addColorStop(.25, '#35ffb200')
    oval(c, 0, 0, 81, 81, beam)
  } else {
    // Safari 13 and Chrome 80 lack conic gradients on canvas.
    for (let i = 0; i < 48; i++) {
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 81, -(i + 1.2) * .032, -i * .032)
      c.fillStyle = 'rgba(53,255,178,' + .65 * (1 - i / 48) ** 2 + ')'
      c.fill()
    }
  }
  c.fillStyle = '#ceffef'
  c.fillRect(0, -1, 82, 2)
  c.restore()
  for (const [bearing, distance] of [[.6, 42], [2.8, 61], [4.45, 32], [5.6, 64]]) {
    const age = ((angle + tau - bearing) % tau) / tau
    const x = Math.cos(bearing) * distance * (1 - sweep)
    const y = Math.sin(bearing) * distance * (1 - sweep)
    c.globalAlpha = .3 + .7 * (1 - age) ** 3
    oval(c, x, y, 4, 4, '#dcff91')
    c.globalAlpha = clamp(1 - age * 4) * (1 - sweep)
    oval(c, x, y, 4 + age * 70, 4 + age * 70, '#acffb237', '#b3ffbf', 2)
  }
  c.globalAlpha = 1
  oval(c, 0, 0, 3 + sweep * 7, 3 + sweep * 7, '#deff9b')
  if (done) oval(c, 0, 0, 80 * done, 80 * done, '#5bffb724', '#acffde', 2)
}

function jelly(c, time, done) {
  const phase = time % 1
  const bite = Math.sin(Math.PI * clamp((phase - .38) * 2.5)) * (1 - done)
  const jump = Math.sin(Math.PI * done)
  const squash = bite * .2 - jump * .24 + Math.sin(time * tau) * .035
  oval(c, 100, 176, 66 - jump * 20, 9, '#9e371629')
  c.save()
  c.translate(100, 174 - jump * 26)
  c.scale(1 + squash, 1 - squash)
  const peach = gradient(c.createLinearGradient(-35, -114, 15, 0), '#ffb394', '#ff6464', '#ff526a', '#ffb954')
  path(c, 'M-69 -22 C-69 -70 -43 -117 -3 -117 C45 -117 69 -61 69 -22 Q69 3 0 3 Q-69 3 -69 -22', peach)
  path(c, 'M-56 -64 Q-31 -125 17 -108 Q-24 -106 -56 -64', '#ffffffa0')
  oval(c, -49, -68, 3, 4, '#fff')
  for (const x of [-26, 26]) {
    oval(c, x * 1.42, -33, 9, 4, '#de304c78')
    oval(c, x, -51, 5, Math.max(1.2, 9 - bite * 11), '#412139')
    if (bite < .7) oval(c, x - 1, -54, 1.8, 2.1, '#fff')
  }
  if (bite > .12) oval(c, 0, -35, 6 + bite * 6, bite * 12, '#542138')
  else path(c, 'M-10 -38 Q0 -29 10 -38 Q0 -21 -10 -38', '#412139')
  c.restore()
  if (phase < .57 && done === 0) {
    const r = 14 * clamp((.57 - phase) * 7)
    ball(c, 100, 22 + 127 * (phase / .57) ** 2, r, '#40f4ff', '#268be0')
  }
  if (done) {
    for (let i = 0; i < 8; i++) {
      c.save()
      c.translate(100, 99)
      c.rotate(i * tau / 8 + .3)
      c.translate(0, -91 * ease(done * 2))
      c.scale(jump, jump)
      path(c, 'M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10', i % 2 ? '#ff8650' : '#ffca45')
      c.restore()
    }
  }
}

function rocket(c, time, done) {
  const lift = clamp((done - .18) * 1.45) ** 2
  for (let i = 0; i < 18; i++) {
    const y = (time * (80 + i % 5 * 32) + 59 * i + lift * 200) % 200
    const x = 16 + i * 73 % 168
    c.globalAlpha = Math.sin(Math.PI * y / 200)
    c.fillStyle = i % 3 ? '#93cfff' : '#ffbf66'
    c.fillRect(x, y, 2, 4 + i % 4 * 3 + lift * 28)
  }
  c.globalAlpha = 1
  c.translate(100 + 3 * Math.sin(time * 6), 91 + Math.sin(time * 9) * 4 + done * 12 - lift * 220)
  c.rotate(.06 * Math.sin(time * 5))
  c.save()
  c.translate(0, 47)
  c.scale(1, .87 + .13 * Math.sin(time * 46) + lift)
  path(c, 'M-17 0 Q-24 24 0 49 Q24 24 17 0', gradient(c.createLinearGradient(0, 0, 0, 49), '#ff5a39', '#ffb341', '#ff542900'))
  path(c, 'M-10 0 Q-15 17 0 32 Q15 17 10 0', '#fff5b1')
  c.restore()
  const red = gradient(c.createLinearGradient(-33, 0, 33, 0), '#ce264c', '#ff7657', '#e52342')
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    path(c, 'M23 -4 Q55 18 51 60 L22 37', red)
    path(c, 'M30 8 Q45 20 48 40 Q40 20 30 8', '#ffb78b')
    c.restore()
  }
  path(c, 'M-22 35 L-18 51 H18 L22 35', '#354373')
  const hull = gradient(c.createLinearGradient(-35, 0, 35, 0), '#98abda', '#f9ffff', '#fff', '#91a1cd')
  path(c, 'M-25 39 Q-53 -34 0 -78 Q53 -34 25 39 Z', hull)
  path(c, 'M-24 -48 Q-16 -65 0 -78 Q16 -65 24 -48 Q0 -41 -24 -48', red)
  oval(c, 0, -14, 21, 21, '#304275', '#d3e3ff', 3)
  ball(c, 0, -14, 16, '#4fdcff', '#2264d3')
  for (let i = 0; i < 3; i++) oval(c, i * 10 - 10, 21, 3, 3, done || i <= time * 5 % 3 ? '#17c6a9' : '#99aecc')
}

function flip(c, time, done, progress, previous, elapsed) {
  const digits = p => percent(p).padStart(4, ' ')
  const current = progress == null ? 'LOAD' : digits(progress)
  const last = previous == null ? 'LOAD' : digits(previous)
  const target = done ? (progress == null ? 'DONE' : '100%') : current
  const frame = gradient(c.createLinearGradient(0, 10, 0, 110), '#52607a', '#0a1021', '#30394e')
  path(c, 'M17 8 H283 Q298 8 298 23 V99 Q298 114 283 114 H17 Q2 114 2 99 V23 Q2 8 17 8', frame)
  c.font = 'bold 72px Arial, sans-serif'
  c.textAlign = 'center'
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(45 + 70 * i, 60)
    const step = done ? clamp(done * 2 - i * .19)
      : progress == null ? clamp((time % 1.5 - i * .17) * 2.6) : clamp(elapsed * 5)
    const source = done ? current : last
    const turning = progress == null || source[i] !== target[i]
    const fold = turning ? Math.cos(step * Math.PI) : 1
    // Clip each half at the spindle so the outgoing top falls over the incoming bottom.
    function half(letter, side, scale = 1) {
      c.save()
      c.beginPath()
      c.rect(-32, 0, 64, 42 * side)
      c.clip()
      c.scale(1, scale)
      c.fillStyle = scale < 1 ? '#3b4864' : side < 0 ? '#252e45' : '#192034'
      c.fillRect(-32, -42, 64, 84)
      c.fillStyle = done && step > .5 ? '#8effdc' : '#fff'
      c.fillText(letter, 0, 25)
      c.restore()
    }
    half(step === 0 ? source[i] : target[i], -1)
    half(step < 1 ? source[i] : target[i], 1)
    if (turning && step > 0 && step < 1) {
      c.fillStyle = 'rgba(0,0,0,' + .62 * Math.abs(fold) + ')'
      c.fillRect(-32, 0, 64, fold > 0 ? -42 : 42)
      half(fold > 0 ? source[i] : target[i], fold > 0 ? -1 : 1, Math.abs(fold))
    }
    c.fillStyle = '#050919bd'
    c.fillRect(-32, -1, 64, 2)
    c.fillStyle = '#ffc574'
    for (const x of [-33, 29]) c.fillRect(x, -4, 4, 8)
    c.restore()
  }
}

// Use arcTo instead of roundRect for the older WebKit and Chromium targets.
function box(c, x, y, w, h, r, fill, stroke, width = 1) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
}

function bounce(c, time, done) {
  const tray = gradient(c.createLinearGradient(0, 44, 0, 137), '#fff', '#f7faff', '#d1d9ea')
  c.save()
  c.shadowColor = '#27345a42'
  c.shadowBlur = 8
  c.shadowOffsetY = 5
  box(c, 10, 44, 280, 92, 46, tray, '#ffffff', 2)
  c.restore()
  const cycle = time % 2.16
  for (let i = 0; i < 3; i++) {
    const x = 92 + i * 58
    const phase = clamp((cycle - i * .43) / .58)
    const jump = 4 * phase * (1 - phase)
    const land = Math.sin(Math.PI * clamp((cycle - i * .43 - .58) / .16)) * (1 - done)
    const pop = Math.sin(Math.PI * clamp((done - i * .08) * 1.25))
    const height = 49 * jump * (1 - ease(done * 2)) + pop * 17
    const green = (phase >= 1 && cycle < 1.98) || done > .2 + i * .08
    oval(c, x, 90, 22, 22, gradient(c.createLinearGradient(0, 68, 0, 112), '#b7c2d8', '#f8fbff'), '#fff', 2)
    oval(c, x, 102, 16 - height * .12, 5, '#27376131')
    c.save()
    c.translate(x, 90 - height + land * 3)
    const stretch = 1 + height * .003 - land * .22
    c.scale(1 / stretch, stretch)
    ball(c, 0, 0, 19, green ? '#55e6ae' : '#61a5ff', green ? '#0b996e' : '#244fe5')
    path(c, 'M-13 8 Q0 21 14 6 Q4 25 -13 8', '#ffffff70')
    c.restore()
  }
}

function glow(c, time, done, progress) {
  const fraction = progress ?? .33
  const value = fraction + (1 - fraction) * ease(done * 1.45)
  const start = -Math.PI / 2 + (progress == null ? time * 3 : 0)
  const end = start + value * tau
  c.translate(100, 100)
  oval(c, 0, 0, 96, 96, gradient(c.createLinearGradient(0, -96, 0, 96), '#3e405a', '#111121'), '#69677b')
  oval(c, 0, 0, 86, 86, '#323448', '#0c1022', 2)
  oval(c, 0, 0, 71, 71, gradient(c.createLinearGradient(0, -71, 0, 71), '#292a43', '#0c0e1c'), '#090923', 2)
  for (let i = 0; i < 60; i++) {
    c.fillStyle = i % 5 ? '#9da3bd' : '#fff0d9'
    c.fillRect(-.6, -94, 1.2, i % 5 ? 2.5 : 5)
    c.rotate(tau / 60)
  }
  c.save()
  c.beginPath()
  c.arc(0, 0, 78.5, start, end)
  c.lineCap = 'round'
  c.lineWidth = 11
  c.strokeStyle = gradient(c.createLinearGradient(0, -82, 0, 82), '#ff704b', '#ff993c', '#ffeb89')
  c.shadowColor = '#ff843a'
  c.shadowBlur = 14
  c.stroke()
  c.shadowColor = '#ffe08a'
  const x = 78.5 * Math.cos(end)
  const y = 78.5 * Math.sin(end)
  oval(c, x, y, 6, 6, '#fffbe1')
  c.restore()
  if (progress == null && done < .69) {
    for (let i = -1; i <= 1; i++) oval(c, i * 19, 0, 5, 5, '#fff2ca')
  } else {
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.font = 'bold 39px Arial, sans-serif'
    c.fillText(percent(value), 0, 14)
  }
}

function cassette(c, time, done, progress) {
  const position = progress ?? (.5 - .45 * Math.cos(time * 1.8))
  const value = position + (1 - position) * ease(done * 1.4)
  const shell = gradient(c.createLinearGradient(30, 12, 265, 185), '#fffef5', '#eee5d7', '#c9bbae')
  box(c, 10, 23, 280, 165, 20, '#92877f', '#514955', 2)
  box(c, 10, 14, 280, 165, 20, shell, '#665956', 1.5)
  for (const x of [28, 272]) {
    for (const y of [31, 162]) {
      oval(c, x, y, 4, 4, '#c4bdbe', '#4b4242')
      path(c, 'M' + (x - 3) + ' ' + (y - 2) + 'l1 -1 5 5 -1 1Z', '#534f5e')
    }
  }
  for (let i = 0; i < 3; i++) {
    c.fillStyle = '#a9a093'
    c.fillRect(43, 28 + i * 3, 41, 1)
    box(c, 217 + i * 14, 26, 11, 8, 1, ['#f99546', '#c5512a', '#4a3738'][i])
  }
  box(c, 25, 43, 250, 96, 15, '#18171f', '#91857a', 2)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(150 + side * 63, 91)
    oval(c, 0, 0, 40, 40, '#25232b', '#978d88')
    const spool = 29 + 10 * (side < 0 ? 1 - value : value)
    oval(c, 0, 0, spool, spool, '#694836', '#a2775b')
    c.rotate(time * 5 + side * Math.sin(time * 2) * .5)
    oval(c, 0, 0, 25, 25, '#f2e6d6')
    for (let i = 0; i < 6; i++) {
      oval(c, 0, -16, 4.7, 4.7, '#27202a')
      c.rotate(tau / 6)
    }
    oval(c, 0, 0, 8, 8, '#bfbabe', '#fff')
    oval(c, 0, 0, 4, 4, '#24212a')
    c.restore()
  }
  path(c, 'M78 44 H137 L88 138 H33Z', '#ffffff13')
  box(c, 137, 64, 26, 54, 7, '#0f0c10', '#8c796e')
  for (let i = 0; i < 3; i++) {
    const on = done > .4 || i <= Math.floor(time * 6) % 3
    box(c, 142, 101 - 15 * i, 16, 11, 3, on ? '#ff882d' : '#584c46')
  }
  box(c, 48, 157, 204, 7, 3, '#81756a')
  const length = 204 * value
  c.fillStyle = '#ff762e'
  c.fillRect(48, 157, length, 7)
  box(c, 43 + length, 153, 10, 15, 3, '#342b30')
}

function blocks(c, time, done) {
  const ink = '#28213c'
  const colors = ['#ff755d', '#9773ff', '#30d6a4']
  const cycle = time % 2.65
  box(c, 15, 91, 274, 99, 16, ink)
  box(c, 11, 86, 274, 98, 16, '#fff9eb', ink, 4)
  for (let i = 0; i < 3; i++) {
    const x = 63 + i * 85
    box(c, x - 39, 99, 78, 74, 9, '#e5dece', ink, 2)
    box(c, x - 36, 101, 72, 7, 3, '#c8bfae')
    c.font = 'bold 26px Arial, sans-serif'
    c.fillStyle = '#ada497'
    c.textAlign = 'center'
    c.fillText(String(i + 1), x, 146)
    const drop = clamp((cycle - i * .61) / .53)
    const reset = ease((cycle - 2.22) / .43)
    const finish = ease((done - i * .08) * 1.7)
    const fall = drop + (1 - drop) * finish
    const hit = Math.sin(Math.PI * clamp((cycle - i * .61 - .53) / .17)) * (1 - finish)
    const scale = (.56 + .44 * fall) * clamp(fall * 6) * (1 - reset * (1 - finish))
    if (!scale) continue
    c.save()
    c.translate(x + (1 - fall) * (i === 1 ? -22 : 22), 34 + 99 * fall ** 2 - hit * 6)
    c.rotate((i === 1 ? 1 : -1) * (1 - fall) * .8)
    c.scale(scale, scale)
    box(c, -38, -31, 76, 70, 9, ink, ink, 3)
    box(c, -38, -37, 76, 71, 9, colors[i], ink, 3)
    box(c, -32, -31, 64, 59, 6, '#ffffff0d', '#ffffff78', 2)
    for (const dx of [-16, 16]) {
      for (const dy of [-17, 13]) {
        oval(c, dx, dy + 3, 10, 10, ink)
        oval(c, dx, dy, 10, 10, colors[i], ink, 1.6)
        oval(c, dx - 3, dy - 4, 4, 1.6, '#ffffff99')
      }
    }
    c.restore()
  }
}

const petalColors = ['#8563ff', '#ac54f2', '#da45cd', '#ff5591', '#ff745c', '#ff9c40',
  '#ffc436', '#81d65f', '#22c9ae', '#35c2eb', '#3996fe', '#596bfc']

function bloom(c, time, done, progress) {
  const unfolding = ease(done * 1.45)
  const value = progress == null ? null : progress + (1 - progress) * unfolding
  c.translate(100, 100)
  c.save()
  c.rotate((progress == null ? time * .68 : 0) + unfolding * .42)
  for (const [i, color] of petalColors.entries()) {
    const pulse = .5 + .5 * Math.cos(time * 4 - i * tau / 12)
    const open = progress == null ? .56 + .44 * pulse : ease(progress * 12 - i)
    const size = open + (1 - open) * unfolding
    if (!size) continue
    c.save()
    c.rotate(i * tau / 12)
    c.scale(size, size * (1 + .06 * Math.sin(done * Math.PI)))
    const petal = gradient(c.createLinearGradient(-16, -25, 16, -92), color, color + 'd9', '#ffffffc7')
    c.beginPath()
    c.moveTo(0, -13)
    c.bezierCurveTo(-35, -36, -27, -97, 5, -92)
    c.bezierCurveTo(41, -86, 30, -35, 0, -13)
    c.fillStyle = petal
    c.fill()
    c.strokeStyle = '#ffffffcc'
    c.lineWidth = 1.4
    c.stroke()
    path(c, 'M-4 -22 Q-35 -81 4 -89 Q-31 -74 -4 -22', '#ffffffa3')
    c.restore()
  }
  c.restore()
  c.save()
  c.shadowBlur = 14
  c.shadowColor = '#41296059'
  oval(c, 0, 0, 32, 32, gradient(c.createLinearGradient(0, -30, 0, 30), '#fff', '#f2eef9'), '#fff', 2)
  c.restore()
  if (done > .72 || value == null) {
    ball(c, 0, 0, 23, '#b1f3ff', '#87a4f1')
  } else {
    c.font = 'bold 20px Arial, sans-serif'
    c.fillStyle = '#302840'
    c.textAlign = 'center'
    c.fillText(percent(value), 0, 7)
  }
  if (done) {
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6)
      c.save()
      c.translate(0, -90 * ease(done * 2))
      const size = Math.sin(Math.PI * done)
      c.scale(size, size)
      path(c, 'M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9', '#fff')
      c.restore()
    }
  }
}

export const loadingArt = {
  bounce: { draw: bounce, width: 300, height: 150 },
  glow: { draw: glow, measured: true },
  jelly: { draw: jelly },
  cassette: { draw: cassette, width: 300, measured: true },
  flip: { draw: flip, width: 300, height: 120, measured: true },
  water: { draw: water, measured: true },
  blocks: { draw: blocks, width: 300 },
  radar: { draw: radar },
  bloom: { draw: bloom, measured: true },
  rocket: { draw: rocket }
}
