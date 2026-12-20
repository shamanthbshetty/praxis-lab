import { useCallback, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Readout, Note, Toggle } from '../components/Controls'
import { C, line, label, dot, roundRect } from './draw'

export default function OhmsLaw() {
  const [V, setV] = useState(9)
  const [R, setR] = useState(6)
  const [showElectrons, setShowElectrons] = useState(true)
  const progress = useRef(0)
  const params = useRef({})
  params.current = { V, R, showElectrons }

  const draw = useCallback((ctx, w, ht, t, dt) => {
    const { V, R, showElectrons } = params.current
    const I = V / R
    const left = w * 0.16
    const right = w * 0.84
    const top = ht * 0.34
    const bottom = ht * 0.68
    const midY = (top + bottom) / 2

    // wires
    ctx.save()
    ctx.strokeStyle = '#3d506b'
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(left, top)
    ctx.lineTo(right, top)
    ctx.lineTo(right, bottom)
    ctx.lineTo(left, bottom)
    ctx.stroke()
    ctx.restore()

    // battery on left branch
    line(ctx, left - 16, midY - 11, left + 16, midY - 11, C.lime, 3)
    line(ctx, left - 9, midY + 11, left + 9, midY + 11, C.lime, 3)
    line(ctx, left, top, left, midY - 11, '#3d506b', 3)
    line(ctx, left, midY + 11, left, bottom, '#3d506b', 3)
    label(ctx, '+', left + 22, midY - 11, C.lime, 13)
    label(ctx, '−', left + 22, midY + 11, C.muted, 13)
    label(ctx, `${V.toFixed(1)} V`, left - 30, midY - 34, C.text, 11, 'center')

    // resistor zigzag on top branch
    const rx1 = w * 0.40
    const rx2 = w * 0.66
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(rx1, top)
    const n = 9
    for (let i = 1; i < n; i++) {
      const x = rx1 + ((rx2 - rx1) * i) / n
      ctx.lineTo(x, top + (i % 2 ? -13 : 13))
    }
    ctx.lineTo(rx2, top)
    ctx.strokeStyle = C.amber
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
    label(ctx, `R = ${R.toFixed(1)} Ω`, (rx1 + rx2) / 2, top - 30, C.amber, 11, 'center')

    // ammeter on right branch
    ctx.save()
    ctx.beginPath()
    ctx.arc(right, midY, 18, 0, Math.PI * 2)
    ctx.fillStyle = '#0c121d'
    ctx.fill()
    ctx.strokeStyle = C.blue
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
    label(ctx, 'A', right, midY, C.blue, 12, 'center', false)

    // electrons
    if (showElectrons) {
      const segs = [
        { x1: right, y1: bottom, x2: left, y2: bottom },
        { x1: left, y1: bottom, x2: left, y2: midY + 11 },
        { x1: left, y1: midY - 11, x2: left, y2: top },
        { x1: left, y1: top, x2: right, y2: top },
        { x1: right, y1: top, x2: right, y2: bottom },
      ]
      const lens = segs.map((s) => Math.hypot(s.x2 - s.x1, s.y2 - s.y1))
      const total = lens.reduce((a, b) => a + b, 0)
      progress.current = (progress.current + dt * clamp(I * 0.16, 0.03, 0.7)) % 1
      for (let k = 0; k < 16; k++) {
        let d = ((progress.current + k / 16) % 1) * total
        let idx = 0
        while (d > lens[idx] && idx < lens.length - 1) { d -= lens[idx]; idx++ }
        const s = segs[idx]
        const f = d / lens[idx]
        const x = s.x1 + (s.x2 - s.x1) * f
        const y = s.y1 + (s.y2 - s.y1) * f
        ctx.save()
        ctx.shadowColor = C.blue
        ctx.shadowBlur = 8
        dot(ctx, x, y, 3, C.blue)
        ctx.restore()
      }
      label(ctx, 'electron flow', right - 6, bottom + 24, C.dim, 9, 'right')
    }
  }, [])

  const I = V / R
  const P = V * I

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} ariaLabel="Ohm's law circuit with animated charge carriers" />
      </div>
      <aside className="controls">
        <Panel eyebrow="Circuit" title="Source & load">
          <Slider label="Voltage" value={V} min={0} max={24} step={0.5} unit="V" onChange={setV} digits={1} />
          <Slider label="Resistance" value={R} min={1} max={30} step={0.5} unit="Ω" onChange={setR} digits={1} />
          <Toggle label="Show electrons" checked={showElectrons} onChange={setShowElectrons} />
        </Panel>
        <Panel eyebrow="Measurements" title="Live readings">
          <div className="readouts">
            <Readout label="Current (I)" value={I.toFixed(2)} unit="A" tone="blue" />
            <Readout label="Power (P)" value={P.toFixed(1)} unit="W" tone="amber" />
            <Readout label="Voltage (V)" value={V.toFixed(1)} unit="V" />
            <Readout label="Resistance (R)" value={R.toFixed(1)} unit="Ω" />
          </div>
          <Note>I = V / R. Lower the resistance and the carriers visibly speed up — the current rises in step.</Note>
        </Panel>
      </aside>
    </div>
  )
}
