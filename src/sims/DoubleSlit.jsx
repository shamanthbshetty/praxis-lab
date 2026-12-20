import { useCallback, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Readout, Note } from '../components/Controls'
import { C, line, label, dot } from './draw'

function wavelengthColor(nm) {
  let r = 0, g = 0, b = 0
  if (nm < 440) { r = -(nm - 440) / 60; b = 1 }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1 }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20 }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1 }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65 }
  else { r = 1 }
  const f = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1
  const cv = (v) => Math.round(255 * Math.pow(v * f, 0.8))
  return `rgb(${cv(r)},${cv(g)},${cv(b)})`
}

export default function DoubleSlit() {
  const [lambda, setLambda] = useState(550)
  const [d, setD] = useState(0.5)
  const [D, setScreenD] = useState(2)
  const phase = useRef(0)
  const params = useRef({})
  params.current = { lambda, d, D }

  const draw = useCallback((ctx, w, ht, t, dt) => {
    const { lambda, d, D } = params.current
    const color = wavelengthColor(lambda)
    const cy = ht * 0.5
    const barrier = w * 0.34
    const sx = w * 0.80
    const screenH = ht * 0.58
    const pxPerMm = screenH / 30
    const betaMM = (lambda * D) / (d * 1000)
    const slitGap = Math.max(14, (d * 10) * 3)

    // source
    roundSource(ctx, 54, cy, color)
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 14
    line(ctx, 66, cy, barrier - 8, cy, color, 2)
    ctx.restore()

    // barrier with two slits
    ctx.save()
    ctx.fillStyle = '#1a2637'
    ctx.fillRect(barrier - 5, cy - screenH / 2 - 20, 10, screenH + 40)
    ctx.fillStyle = '#0a0e16'
    ctx.fillRect(barrier - 6, cy - slitGap / 2 - 9, 12, 18)
    ctx.fillRect(barrier - 6, cy + slitGap / 2 - 9, 12, 18)
    ctx.restore()
    label(ctx, 'double slit', barrier, cy - screenH / 2 - 30, C.dim, 9, 'center')

    // waves from slits
    phase.current = (phase.current + dt * 1.1) % 1
    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.strokeStyle = color
    ctx.lineWidth = 1
    for (const sy of [cy - slitGap / 2, cy + slitGap / 2]) {
      for (let k = 0; k < 5; k++) {
        const rr = ((k + phase.current) / 5) * (sx - barrier)
        ctx.beginPath()
        ctx.arc(barrier, sy, rr, -0.75, 0.75)
        ctx.stroke()
      }
    }
    ctx.restore()

    // screen
    ctx.save()
    ctx.fillStyle = '#0a0e16'
    ctx.fillRect(sx, cy - screenH / 2, 34, screenH)
    ctx.strokeStyle = '#2c3b51'
    ctx.lineWidth = 1
    ctx.strokeRect(sx, cy - screenH / 2, 34, screenH)
    ctx.restore()

    // fringe pattern
    for (let y = cy - screenH / 2 + 1; y < cy + screenH / 2 - 1; y += 2) {
      const mm = (cy - y) / pxPerMm
      const arg = (Math.PI * mm) / betaMM
      let I = Math.cos(arg) ** 2
      const envArg = (Math.PI * 0.09 * Math.sin(arg * 0.02)) / (lambda * 1e-6)
      const env = Math.abs(envArg) < 0.001 ? 1 : (Math.sin(envArg) / envArg) ** 2
      I *= Math.max(0, Math.min(1, env))
      ctx.save()
      ctx.globalAlpha = 0.08 + 0.92 * I
      ctx.fillStyle = color
      ctx.fillRect(sx + 2, y, 30, 2)
      ctx.shadowColor = color
      ctx.shadowBlur = I * 8
      ctx.fillRect(sx + 2, y, 30, 2)
      ctx.restore()
    }

    // intensity curve
    ctx.save()
    ctx.beginPath()
    let started = false
    for (let y = cy - screenH / 2; y <= cy + screenH / 2; y += 2) {
      const mm = (cy - y) / pxPerMm
      const I = Math.cos((Math.PI * mm) / betaMM) ** 2
      const x = sx + 40 + I * Math.min(90, w - sx - 60)
      if (!started) { ctx.moveTo(x, y); started = true }
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()
    label(ctx, 'INTENSITY', sx + 46, cy - screenH / 2 - 14, C.dim, 9)

    // fringe markers
    for (let k = -2; k <= 2; k++) {
      const y = cy - k * betaMM * pxPerMm
      if (y > cy - screenH / 2 && y < cy + screenH / 2) dot(ctx, sx + 17, y, 2, '#0a0e16')
    }
  }, [])

  const beta = (lambda * D) / (d * 1000)
  const visible = Math.max(1, Math.floor(30 / beta))
  const color = wavelengthColor(lambda)

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} ariaLabel="Young's double slit interference pattern" />
      </div>
      <aside className="controls">
        <Panel eyebrow="Setup" title="Wave & slits">
          <Slider label="Wavelength" value={lambda} min={380} max={750} step={5} unit="nm" onChange={setLambda} />
          <div className="lambda-swatch" style={{ background: color }} />
          <Slider label="Slit separation (d)" value={d} min={0.1} max={1.5} step={0.05} unit="mm" onChange={setD} digits={2} />
          <Slider label="Screen distance (D)" value={D} min={0.5} max={5} step={0.1} unit="m" onChange={setScreenD} digits={1} />
        </Panel>
        <Panel eyebrow="Pattern" title="Fringes">
          <div className="readouts">
            <Readout label="Fringe spacing β" value={beta.toFixed(2)} unit="mm" tone="lime" />
            <Readout label="Visible fringes" value={String(visible)} />
            <Readout label="Wavelength" value={String(lambda)} unit="nm" />
            <Readout label="D / d" value={(D / (d * 0.001)).toFixed(0)} />
          </div>
          <Note>β = λD / d. Longer wavelengths or a wider screen spread the fringes; moving slits closer packs them tighter.</Note>
        </Panel>
      </aside>
    </div>
  )
}

function roundSource(ctx, x, y, color) {
  ctx.save()
  ctx.shadowColor = color
  ctx.shadowBlur = 18
  ctx.beginPath()
  ctx.arc(x, y, 9, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, 15, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
}
