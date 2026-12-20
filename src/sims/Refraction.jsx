import { useCallback, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Readout, Note, ActionButton } from '../components/Controls'
import { C, line, label, dot } from './draw'

export default function Refraction() {
  const [theta1, setTheta1] = useState(42)
  const [n1, setN1] = useState(1.0)
  const [n2, setN2] = useState(1.5)
  const pulse = useRef(0)
  const params = useRef({})
  params.current = { theta1, n1, n2 }

  const draw = useCallback((ctx, w, ht, t, dt) => {
    const { theta1, n1, n2 } = params.current
    const cx = w * 0.5
    const cy = ht * 0.5
    const r1 = (theta1 * Math.PI) / 180
    const sin2 = (n1 / n2) * Math.sin(r1)
    const tir = sin2 > 1
    const r2 = tir ? 0 : Math.asin(sin2)
    const L = Math.min(w, ht) * 0.55

    // media
    ctx.save()
    ctx.fillStyle = 'rgba(127,197,255,0.035)'
    ctx.fillRect(0, 0, w, cy)
    ctx.fillStyle = 'rgba(255,192,105,0.035)'
    ctx.fillRect(0, cy, w, ht - cy)
    ctx.restore()
    line(ctx, 20, cy, w - 20, cy, '#5b6f8d', 2)
    line(ctx, cx, 40, cx, ht - 40, 'rgba(120,150,190,0.28)', 1, [5, 6])
    label(ctx, `n₁ = ${n1.toFixed(2)}`, w - 24, cy - 20, C.blue, 11, 'right')
    label(ctx, `n₂ = ${n2.toFixed(2)}`, w - 24, cy + 20, C.amber, 11, 'right')
    label(ctx, 'normal', cx + 8, 48, C.dim, 9)

    const ix = cx - Math.sin(r1) * L
    const iy = cy - Math.cos(r1) * L
    const rx = cx + Math.sin(r1) * L
    const ry = cy - Math.cos(r1) * L
    const tx = cx + Math.sin(r2) * L
    const ty = cy + Math.cos(r2) * L

    // incident
    ctx.save()
    ctx.shadowColor = C.blue
    ctx.shadowBlur = 10
    line(ctx, ix, iy, cx, cy, C.blue, 3)
    ctx.restore()

    // reflected
    line(ctx, cx, cy, rx, ry, '#5b6f8d', 2)
    label(ctx, 'reflected', rx, ry - 10, C.dim, 9, 'right')

    // refracted / TIR
    if (tir) {
      line(ctx, cx, cy, tx, ty, C.amber, 3)
      label(ctx, 'total internal reflection', cx + 14, cy + 44, C.amber, 10)
    } else {
      ctx.save()
      ctx.shadowColor = C.amber
      ctx.shadowBlur = 10
      line(ctx, cx, cy, tx, ty, C.amber, 3)
      ctx.restore()
      label(ctx, `θ₂ = ${((r2 * 180) / Math.PI).toFixed(1)}°`, tx, ty + 14, C.amber, 10, 'right')
    }

    // angle arcs
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, 46, -Math.PI / 2 - r1, -Math.PI / 2)
    ctx.strokeStyle = 'rgba(127,197,255,0.7)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    if (!tir) {
      ctx.beginPath()
      ctx.arc(cx, cy, 60, Math.PI / 2 - r2, Math.PI / 2)
      ctx.strokeStyle = 'rgba(255,192,105,0.7)'
      ctx.stroke()
    }
    ctx.restore()
    label(ctx, `θ₁ = ${theta1.toFixed(0)}°`, cx - 62, cy - 52, C.blue, 10, 'center')

    // travelling pulse
    pulse.current = (pulse.current + dt * 0.45) % 1
    const p = pulse.current
    dot(ctx, ix + (cx - ix) * p, iy + (cy - iy) * p, 4, C.text, 14)
    if (!tir) dot(ctx, cx + (tx - cx) * p, cy + (ty - cy) * p, 4, '#fff3d8', 14)
  }, [])

  const sin2 = (n1 / n2) * Math.sin((theta1 * Math.PI) / 180)
  const tir = sin2 > 1
  const theta2 = tir ? 0 : (Math.asin(sin2) * 180) / Math.PI
  const crit = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} ariaLabel="Refraction of a light ray between two media" />
      </div>
      <aside className="controls">
        <Panel eyebrow="Boundary" title="Media & angle">
          <Slider label="Angle of incidence" value={theta1} min={0} max={89} unit="°" onChange={setTheta1} />
          <Slider label="n₁ (upper)" value={n1} min={1} max={2.5} step={0.01} unit="" onChange={setN1} digits={2} />
          <Slider label="n₂ (lower)" value={n2} min={1} max={2.5} step={0.01} unit="" onChange={setN2} digits={2} />
          <div className="preset-row">
            <ActionButton variant="ghost" onClick={() => { setN1(1); setN2(1.5); setTheta1(42) }}>Air → Glass</ActionButton>
            <ActionButton variant="ghost" onClick={() => { setN1(1.5); setN2(1); setTheta1(42) }}>Glass → Air</ActionButton>
          </div>
        </Panel>
        <Panel eyebrow="Snell's law" title="Results">
          <div className="readouts">
            <Readout label="θ₂" value={tir ? '—' : theta2.toFixed(1)} unit="°" tone={tir ? 'amber' : 'lime'} />
            <Readout label="Critical angle" value={crit === null ? '—' : crit.toFixed(1)} unit="°" />
            <Readout label="n₁ sin θ₁" value={(n1 * Math.sin((theta1 * Math.PI) / 180)).toFixed(3)} />
            <Readout label="Speed v₂/v₁" value={(n1 / n2).toFixed(2)} />
          </div>
          <Note>n₁ sin θ₁ = n₂ sin θ₂. Past the critical angle, no refracted ray exists and the beam reflects completely.</Note>
        </Panel>
      </aside>
    </div>
  )
}
