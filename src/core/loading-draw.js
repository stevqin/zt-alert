export const tau = Math.PI * 2
export const clamp = value => Math.min(1, Math.max(0, value))
export const ease = t => 1 - (1 - clamp(t)) ** 3

export function percent(value) {
  return (value >= 1 ? 100 : Math.min(99, Math.round(value * 100))) + '%'
}

// Constrain the four-character end state without resizing the surrounding artwork.
export function readout(c, value, x, y, size, width, color) {
  c.save()
  c.font = 'bold ' + size + 'px Arial, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(percent(value), x, y + size * .04, width)
  c.restore()
}

export function gradient(g, ...colors) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

export function oval(c, x, y, rx, ry, fill, stroke, width = 1) {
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

export function path(c, data, fill) {
  c.fillStyle = fill
  c.fill(new Path2D(data))
}

export function ball(c, x, y, r, light, dark) {
  const glass = c.createRadialGradient(x - r * .32, y - r * .46, 0, x, y, r)
  oval(c, x, y, r, r, gradient(glass, '#fff', light, dark), '#ffffff80')
  oval(c, x - r * .29, y - r * .48, r * .21, r * .14, '#fff')
}

// Use arcTo instead of roundRect for the older WebKit and Chromium targets.
export function box(c, x, y, w, h, r, fill, stroke, width = 1) {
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
