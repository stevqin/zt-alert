import { ball, box, clamp, ease, gradient, oval, path, percent, readout, tau } from './loading-draw.js'

function complete(value, done) {
  return value + (1 - value) * ease(done * 1.4)
}

function star(c, x, y, radius, color) {
  c.save()
  c.translate(x, y)
  c.scale(radius, radius)
  path(c, 'M0 -1 Q.1 -.1 .86 0 Q.1 .1 0 1 Q-.1 .1 -.86 0 Q-.1 -.1 0 -1', color)
  c.restore()
}

export function orbit(c, time, done, progress) {
  const value = complete(progress ?? .28, done)
  const angle = time * 2.7 + ease(done) * 2
  c.translate(100, 100)
  c.rotate(-.37)
  for (let i = 0; i < 8; i++) {
    const t = tau * i / 8 + .27
    const size = 4 + 2 * Math.sin(time * 4 + i) + 5 * Math.sin(done * Math.PI)
    star(c, 84 * Math.cos(t), 78 * Math.sin(t), size, i % 2 ? '#ffab39' : '#7374fa')
  }
  // Split the orbit at the horizon. The planet occludes the far half of the rings and moons.
  function ring(front) {
    c.save()
    c.beginPath()
    c.rect(-100, 0, 200, front ? 100 : -100)
    c.clip()
    c.lineCap = 'round'
    oval(c, 0, 0, 94, 32, null, '#706adc', 2)
    oval(c, 0, 0, 86, 27, null, '#c5bcff', 9)
    c.beginPath()
    const start = progress == null ? angle - tau * value : Math.PI
    c.ellipse(0, 0, 86, 27, 0, start, start + tau * value)
    c.strokeStyle = gradient(c.createLinearGradient(-86, 0, 86, 0), '#ff7866', '#ffe585', '#ff9b3b')
    c.lineWidth = 7
    c.stroke()
    c.restore()
    for (let i = 0; i < 2; i++) {
      const a = angle + Math.PI * i
      if ((Math.sin(a) >= 0) === front) {
        ball(c, 86 * Math.cos(a), 27 * Math.sin(a), i ? 7 : 10, i ? '#85fafa' : '#fff3b1', i ? '#2287d7' : '#fb6537')
      }
    }
  }
  ring(false)
  c.save()
  oval(c, 0, 0, 59, 59, gradient(c.createRadialGradient(-22, -32, 2, 0, 0, 60), '#adbaff', '#8557ee', '#4132a6'), '#e0dafe', 2)
  c.clip()
  for (let i = 0; i < 5; i++) {
    const y = -55 + 23 * i + 3 * Math.sin(time * 2 + i)
    c.fillStyle = i % 2 ? '#32118e48' : '#efcfff4a'
    c.beginPath()
    c.moveTo(-65, y)
    c.quadraticCurveTo(0, y + 28, 65, y)
    c.lineTo(65, y + 7)
    c.quadraticCurveTo(0, y + 37, -65, y + 7)
    c.fill()
  }
  c.rotate(.37)
  if (progress != null) {
    c.textAlign = 'center'
    c.font = 'bold 27px Arial, sans-serif'
    c.fillStyle = '#fff'
    c.shadowColor = '#391787'
    c.shadowBlur = 5
    c.fillText(percent(value), 0, -4)
  } else star(c, -12, -14, 15, '#fff9cb')
  c.restore()
  ring(true)
}

export function coffee(c, time, done, progress) {
  const level = complete(progress ?? .52 + .14 * Math.sin(time * 2), done)
  const surface = 151 - level * 79
  oval(c, 99, 164, 85, 16, '#64452a24')
  oval(c, 98, 159, 82, 15, '#c28b61')
  oval(c, 98, 155, 82, 14, '#fff1ce', '#cba67d', 2)
  oval(c, 91, 154, 60, 9, '#b8734b')
  c.lineWidth = 15
  c.strokeStyle = '#be825c'
  c.beginPath()
  c.arc(151, 108, 27, -Math.PI / 2, Math.PI / 2)
  c.stroke()
  c.lineWidth = 9
  c.strokeStyle = '#fff1d2'
  c.stroke()
  const cup = 'M25 69 H153 Q151 155 111 157 H66 Q25 154 25 69'
  const glass = new Path2D(cup)
  c.save()
  path(c, cup, gradient(c.createLinearGradient(25, 0, 153, 0), '#e7b793', '#fff8dc', '#f5d7aa'))
  c.clip(glass)
  if (progress == null) {
    c.fillStyle = gradient(c.createLinearGradient(0, surface, 0, 161), '#e89b45', '#8c401c', '#3a1721')
    c.fillRect(24, surface, 132, 95)
    oval(c, 89, surface, 64, 13, '#ffe8bd')
    oval(c, 89, surface, 53, 10, '#bb662b')
  } else {
    // Print the scale on the glass. The part submerged in coffee switches to cream.
    function print(ink) {
      readout(c, level, 87, 114, 32, 81, ink)
      c.fillStyle = ink
      for (let i = 0; i < 7; i++) {
        const y = 88 + i * 8
        const length = i % 3 === 0 ? 9 : 5
        c.fillRect(146 - i * i * .36 - length, y, length, 2)
      }
    }
    const line = 154 - level * 83
    const tilt = Math.sin(time * 4) * 3 * Math.sin(level * Math.PI)
    c.beginPath()
    c.moveTo(24, line - tilt)
    c.bezierCurveTo(67, line + 5 + tilt, 112, line + 5 - tilt, 154, line + tilt)
    c.lineTo(154, 160)
    c.lineTo(24, 160)
    c.closePath()
    c.fillStyle = gradient(c.createLinearGradient(0, line, 0, 161), '#ab551f', '#77331b', '#39171d')
    c.fill()
    c.strokeStyle = '#e4994d'
    c.lineWidth = 3
    c.stroke()
    // Keep the meniscus behind the lettering even when it crosses the digits.
    print('#532a1d')
    c.clip()
    print('#fff6dc')
  }
  c.restore()
  c.strokeStyle = '#935537'
  c.lineWidth = 3
  c.stroke(glass)
  oval(c, 89, 69, 64, 15, '#fff6dd65', '#935537', 3)
  c.globalAlpha = clamp((level - .8) * 8)
  oval(c, 89, 69, 62, 13, '#c57940')
  c.globalAlpha = 1
  path(c, 'M37 81 Q39 123 57 139 Q45 112 45 84', '#ffffffa6')
  c.save()
  c.globalAlpha = clamp((level - .85) * 7)
  c.translate(89, 70)
  c.scale(1 + .15 * Math.sin(Math.PI * done), .42)
  path(c, 'M0 22 C-66 -17 -16 -32 0 -13 C16 -32 66 -17 0 22', '#fff4d7')
  c.restore()
  for (let i = 0; i < 3; i++) {
    const x = 64 + i * 25
    const shift = Math.sin(time * 4 + i) * 11
    const top = 11 + Math.abs(i - 1) * 11
    c.strokeStyle = gradient(c.createLinearGradient(0, top, 0, 57), '#ab6b3c00', '#bc7956', '#c5885f44')
    c.lineCap = 'round'
    c.lineWidth = 5
    c.beginPath()
    c.moveTo(x, 54)
    c.bezierCurveTo(x - shift * 2, 40, x + shift * 2, 30, x, top)
    c.stroke()
  }
}

export function hourglass(c, time, done, progress) {
  const cycle = time / 2.7
  const phase = cycle % 1
  const level = complete(progress ?? clamp(phase / .78), done)
  const turn = progress == null ? ease((phase - .78) / .22) * (1 - ease(done)) : 0
  c.translate(100, progress == null ? 100 : 91)
  // Keep the frame corners inside the canvas through the flip.
  const scale = 1 - .09 * Math.abs(Math.sin(turn * Math.PI * 2))
  c.scale(scale, scale)
  c.rotate(turn * Math.PI)
  const frame = gradient(c.createLinearGradient(-64, 0, 64, 0), '#123849', '#418190', '#23566a', '#102e42')
  for (const x of [-58, 50]) box(c, x, -74, 8, 148, 4, '#326377')
  const vessel = new Path2D('M-48 -69 H48 Q48 -27 6 -4 Q2 0 6 4 Q48 27 48 69 H-48 Q-48 27 -6 4 Q-2 0 -6 -4 Q-48 -27 -48 -69')
  c.fillStyle = gradient(c.createLinearGradient(-49, 0, 49, 0), '#83d8df', '#ecfcff', '#80d1dc')
  c.fill(vessel)
  c.save()
  c.clip(vessel)
  // Approximate each tapered bulb as a triangle to keep the visible sand area consistent.
  const top = -66 * Math.sqrt(1 - level)
  const bottom = -top
  c.fillStyle = gradient(c.createLinearGradient(-44, 0, 44, 0), '#ed8020', '#ffd65c', '#ffab1f')
  c.fillRect(-50, top, 100, -top)
  c.fillRect(-50, bottom, 100, 66 - bottom)
  if (level > 0 && level < 1) {
    c.fillRect(-1.4, 0, 2.8, bottom)
    for (let i = 0; i < 10; i++) {
      const y = ((time * 2.4 + i * .1) % 1) ** 2 * bottom
      oval(c, Math.sin(i * 4) * 3, y, 1.8, 1.8, '#e77c15')
    }
    path(c, 'M-40 ' + bottom + ' Q0 ' + (bottom - 19 * Math.sin(level * Math.PI)) + ' 40 ' + bottom + 'Z', '#ffbf2f')
  }
  c.restore()
  c.lineWidth = 3
  c.strokeStyle = '#398293'
  c.stroke(vessel)
  path(c, 'M-40 -64 Q-39 -37 -13 -17 Q-30 -34 -34 -64 M-40 64 Q-39 37 -13 17 Q-30 34 -34 64', '#ffffffb0')
  for (const y of progress == null ? [-86, 68] : [-86]) {
    box(c, -68, y, 136, 18, 8, frame)
    box(c, -52, y + 6, 104, 3, 1.5, '#a2e5d590')
  }
  if (progress != null) {
    // Match the marks on the rail to the tapered bulb, not to linear height.
    for (let i = 0; i <= 4; i++) {
      const y = 66 * Math.sqrt(1 - i / 4)
      box(c, 50, y - 1, 8, 2, 1, '#cdf1ec')
    }
    c.save()
    c.translate(55, bottom)
    path(c, 'M-11 0 L-2 -5 H7 V5 H-2Z', '#ffc149')
    c.restore()
    box(c, -68, 66, 136, 38, 10, frame)
    box(c, -48, 69, 96, 32, 6, '#102e38', '#d9b371', 1.5)
    for (const x of [-57, 57]) oval(c, x, 85, 3, 3, '#e5bd79')
    readout(c, level, 0, 85, 29, 84, '#ffe1a1')
  }
  if (done) star(c, 0, -28, Math.sin(done * Math.PI) * 18, '#fff')
}

export function train(c, time, done, progress) {
  const travel = complete(progress ?? .5, done)
  c.save()
  box(c, 6, 15, 288, 164, 70, gradient(c.createLinearGradient(0, 15, 0, 168), '#76cee7', '#ffefbe', '#84bd84'), '#fff', 3)
  c.clip()
  oval(c, 220, 55, 23, 23, '#fff4ae')
  for (let i = 0; i < 3; i++) {
    const x = (390 + i * 122 - time * 13 % 366) % 366 - 40
    const y = 44 + i % 2 * 22
    oval(c, x, y, 23, 6, '#ffffffdb')
    oval(c, x - 5, y - 3, 12, 9, '#ffffffdb')
  }
  // Scroll the mountain ridges and near trees at different speeds.
  for (let i = 0; i < 5; i++) {
    c.save()
    c.translate(i * 105 - time * 25 % 105, 0)
    path(c, 'M-83 132 L-6 51 Q0 44 6 51 L90 132 Z', '#519da7')
    path(c, 'M-31 77 L-6 51 Q0 44 6 51 L31 76 L11 67 L4 74 L-7 64 Z', '#fff9e5')
    c.restore()
  }
  c.fillStyle = '#66ae82'
  c.fillRect(0, 102, 300, 52)
  for (let i = 0; i < 13; i++) {
    c.save()
    c.translate(i * 30 - time * 80 % 30, 93 + 9 * Math.cos(i + Math.floor(time * 80 / 30)))
    path(c, 'M0 -18 L17 19 H9 L22 40 H-22 L-9 19 H-17Z', '#258575')
    c.restore()
  }
  c.fillStyle = '#293f51'
  c.fillRect(0, 141, 300, 44)
  c.fillStyle = '#e7d7a4'
  c.fillRect(0, 141, 300, 4)
  for (let i = 0; i < 19; i++) c.fillRect(i * 18 - time * 130 % 18, 145, 7, 5)
  // At the terminus the carriage stays in view so its destination board remains readable.
  const offset = progress == null ? 45 + 245 * done ** 3 : 16 + 65 * travel
  c.translate(offset, Math.sin(time * 20) * 1.2)
  for (let i = 0; i < 5; i++) {
    const t = (time * 1.2 + i / 5) % 1
    c.globalAlpha = 1 - t
    oval(c, 174 - t * 61, 85 - t * 52, 6 + t * 14, 6 + t * 12, '#fff')
  }
  c.globalAlpha = 1
  if (progress == null) {
    box(c, 0, 92, 96, 38, 7, '#ffbf40', '#563641', 2)
    box(c, -3, 88, 102, 9, 4, '#263c55')
    for (let i = 0; i < 4; i++) box(c, i * 22 + 7, 100, 16, 16, 3, '#edffff', '#733837', 2)
  } else {
    box(c, -1, 79, 98, 46, 6, '#ffc74b', '#573642', 2)
    box(c, -5, 75, 106, 8, 4, '#263c55')
    box(c, 4, 87, 86, 34, 4, '#162e3f', '#ec9e33', 2)
    readout(c, travel, 47, 104, 30, 79, '#ffedab')
  }
  box(c, 109, 78, 46, 52, 6, '#e34335', '#53313d', 2)
  box(c, 104, 73, 56, 9, 4, '#263c55')
  box(c, 117, 87, 29, 20, 3, '#c3f4ff', '#722f32', 3)
  box(c, 166, 85, 16, 22, 3, '#2e394b')
  box(c, 162, 83, 24, 7, 3, '#ffbb3e')
  box(c, 152, 100, 46, 29, 8, '#f25c38', '#733837', 2)
  oval(c, 198, 110, 6, 6, '#fff583', '#743732', 2)
  box(c, -2, 123, 209, 8, 4, '#843b3c')
  for (const x of [16, 76, 124, 154, 184]) {
    oval(c, x, 131, 11, 11, '#303e54', '#fff6d3', 1)
    oval(c, x, 131, 5, 5, '#ffb451')
  }
  box(c, 121 + 5 * Math.cos(time * 13), 129 + 5 * Math.sin(time * 13), 66, 4, 2, '#fff8df')
  c.restore()
  if (progress != null) {
    const marker = 58 + travel * 184
    box(c, 58, 161, 184, 4, 2, '#79909e')
    c.fillStyle = '#ffd665'
    c.fillRect(58, 161, marker - 58, 4)
    for (let i = 0; i <= 4; i++) {
      const x = 58 + i * 46
      oval(c, x, 163, 4, 4, x <= marker ? '#ffd665' : '#293f51', '#e5f4f6', 1.5)
    }
    oval(c, marker, 163, 7, 7, '#ff9a35', '#fff', 2)
  }
}

export function camera(c, time, done, progress) {
  const cycle = time % 2.7
  const exposure = complete(progress ?? ease(cycle / 1.9) * (1 - ease((cycle - 2.1) / .6)), done)
  const flash = Math.sin(Math.PI * (done ? clamp(done * 2) : progress == null ? clamp(cycle * 3) : 0))
  c.translate(0, 2 * Math.sin(time * 4))
  const trim = '#392e46'
  box(c, 39, 17, 29, 16, 5, '#ff7051', trim, 3)
  box(c, 17, 30, 166, 104, 18, '#665064', trim, 3)
  box(c, 17, 26, 166, 98, 18, gradient(c.createLinearGradient(16, 26, 160, 134), '#fffef0', '#fcebd3', '#dfb99b'), trim, 3)
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#ef5a52', '#ffb836', '#59c597', '#519ae3'][i]
    c.fillRect(19, 63 + i * 7, 162, 7)
  }
  box(c, 135, 35, 35, 20, 4, '#a4bcc5', trim, 3)
  for (let i = 0; i < 5; i++) box(c, 139 + i * 6, 38, 3, 14, 1, '#f9feff')
  oval(c, 40, 49, 6, 6, '#fc5b50', trim, 2)
  if (progress == null) {
    oval(c, 100, 67, 41, 41, '#fffbeb', trim, 3)
    oval(c, 100, 67, 34, 34, '#534964', trim, 3)
    oval(c, 100, 67, 26, 26, gradient(c.createLinearGradient(80, 43, 115, 91), '#274a66', '#131832', '#7461b6'), '#98a4c3', 2)
    const aperture = 10 + 5 * Math.sin(time * 6) * (1 - done)
    oval(c, 100, 67, aperture, aperture, '#111529', '#445781', 2)
    oval(c, 90, 55, 7, 6, '#a5e7ff')
    oval(c, 110, 79, 4, 4, '#d2aaff')
  } else {
    c.save()
    c.translate(97, 63)
    oval(c, 0, 0, 47, 47, '#242238', '#f7e5d1', 2)
    oval(c, 0, 0, 36, 36, gradient(c.createLinearGradient(-22, -35, 24, 32), '#35627e', '#11172e', '#42386b'))
    oval(c, 0, 0, 41, 41, null, '#554d70', 5)
    c.beginPath()
    c.arc(0, 0, 41, -tau / 4, tau * (exposure - .25))
    c.strokeStyle = gradient(c.createLinearGradient(-42, 0, 42, 0), '#59f4ce', '#8ddaff', '#d1a1ff')
    c.lineWidth = 5
    c.stroke()
    const angle = tau * (exposure - .25)
    oval(c, 41 * Math.cos(angle), 41 * Math.sin(angle), 3.5, 3.5, '#fff')
    oval(c, -9, -23, 8, 3, '#b3f5ff91')
    readout(c, exposure, 0, 0, 26, 65, '#fff')
    c.restore()
  }
  star(c, 151, 44, 32 * flash, '#fffde6')
  box(c, 38, 110, 124, 10, 5, trim)
  c.save()
  c.beginPath()
  c.rect(40, 115, 120, 84)
  c.clip()
  // Keep the blank paper margin at the slot so the first pixels appear immediately.
  c.translate(55, progress == null ? 36 + 79 * exposure : 52 + 63 * exposure)
  box(c, 0, 0, 90, 79, 3, '#fffdf7', '#bda39e', 1.6)
  box(c, 6, 5, 78, 58, 1, gradient(c.createLinearGradient(0, 5, 0, 63), '#638df2', '#ffa3a5', '#ffdc76'))
  oval(c, 55, 32, 12, 12, '#fff7ab')
  path(c, 'M6 45 L26 25 L51 50 L70 37 L84 47 V63 H6Z', '#7664aa')
  path(c, 'M6 55 L20 43 L41 57 L66 42 L84 56 V63 H6Z', '#364572')
  c.restore()
}
