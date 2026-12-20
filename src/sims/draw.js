export const C = {
  lime: '#a8ec6b',
  amber: '#ffc069',
  blue: '#7fc5ff',
  text: '#e9eff9',
  muted: '#8796ab',
  dim: '#5c6a7f',
  line: '#33445e',
  faint: 'rgba(120,150,190,0.16)',
}

export function line(ctx, x1, y1, x2, y2, color = C.line, width = 1.5, dash = []) {
  ctx.save()
  ctx.beginPath()
  ctx.setLineDash(dash)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

export function label(ctx, text, x, y, color = C.muted, size = 11, align = 'left', mono = true) {
  ctx.save()
  ctx.font = `${size}px ${mono ? "'Plex Mono', monospace" : "'Space Grotesk', sans-serif"}`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
  ctx.restore()
}

export function dot(ctx, x, y, r, color, glow = 0) {
  ctx.save()
  if (glow) {
    ctx.shadowColor = color
    ctx.shadowBlur = glow
  }
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
}

export function arrowV(ctx, x, yBase, yTop, color, head = 9, width = 2.5) {
  const dir = Math.sign(yTop - yBase) || 1
  line(ctx, x, yBase, x, yTop, color, width)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, yTop)
  ctx.lineTo(x - head * 0.7, yTop - dir * head)
  ctx.lineTo(x + head * 0.7, yTop - dir * head)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
}

export function arrowH(ctx, x1, y, x2, color, head = 8, width = 2) {
  const dir = Math.sign(x2 - x1) || 1
  line(ctx, x1, y, x2, y, color, width)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x2, y)
  ctx.lineTo(x2 - dir * head, y - head * 0.6)
  ctx.lineTo(x2 - dir * head, y + head * 0.6)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
}

export function bracket(ctx, x1, x2, y, text, color = C.dim) {
  const tick = 5
  line(ctx, x1, y - tick, x1, y + tick, color, 1)
  line(ctx, x2, y - tick, x2, y + tick, color, 1)
  line(ctx, x1, y, x2, y, color, 1)
  label(ctx, text, (x1 + x2) / 2, y - 10, color, 10, 'center')
}

export function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke() }
  ctx.restore()
}
