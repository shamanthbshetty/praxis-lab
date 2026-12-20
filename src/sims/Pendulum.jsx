import { useCallback, useEffect, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Readout, Note, ActionButton, Toggle } from '../components/Controls'
import { C, line, label, dot, roundRect } from './draw'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function Pendulum() {
  const [L, setL] = useState(1.2)
  const [g, setG] = useState(9.8)
  const [amp, setAmp] = useState(28)
  const [damping, setDamping] = useState(0)
  const [showTrace, setShowTrace] = useState(true)
  const [runId, setRunId] = useState(0)

  const sim = useRef({ theta: (amp * Math.PI) / 180, omega: 0, trace: [] })
  useEffect(() => {
    sim.current = { theta: (amp * Math.PI) / 180, omega: 0, trace: [] }
  }, [amp, runId])

  const params = useRef({})
  params.current = { L, g, damping, showTrace, amp }

  const draw = useCallback((ctx, w, ht, t, dt) => {
    const { L, g, damping, showTrace, amp } = params.current
    const s = sim.current
    const steps = 4
    const h = dt / steps
    for (let i = 0; i < steps; i++) {
      const acc = -(g / L) * Math.sin(s.theta) - damping * s.omega
      s.omega += acc * h
      s.theta += s.omega * h
    }
    if (showTrace) {
      s.trace.push(s.theta)
      if (s.trace.length > 160) s.trace.shift()
    }

    const cx = w * 0.5
    const pivotY = ht * 0.16
    const len = clamp(L * 92, 70, ht * 0.58)
    const bx = cx + Math.sin(s.theta) * len
    const by = pivotY + Math.cos(s.theta) * len

    // support
    line(ctx, cx - 90, pivotY, cx + 90, pivotY, '#3d506b', 4)
    for (let x = cx - 84; x < cx + 84; x += 12) line(ctx, x, pivotY - 10, x + 8, pivotY, '#2a3850', 1)
    dot(ctx, cx, pivotY, 4, C.text)

    // arc
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, pivotY, len, Math.PI / 2 - 0.9, Math.PI / 2 + 0.9)
    ctx.strokeStyle = 'rgba(120,150,190,0.16)'
    ctx.setLineDash([4, 6])
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.restore()

    // string
    line(ctx, cx, pivotY, bx, by, '#718499', 1.5)

    // trail
    if (showTrace && s.trace.length > 1) {
      ctx.save()
      ctx.beginPath()
      for (let i = 0; i < s.trace.length; i++) {
        const a = s.trace[i]
        const x = cx + Math.sin(a) * len
        const y = pivotY + Math.cos(a) * len
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = 'rgba(168,236,107,0.35)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()
    }

    // bob
    ctx.save()
    ctx.shadowColor = C.lime
    ctx.shadowBlur = 22
    dot(ctx, bx, by, 15, C.lime)
    ctx.restore()
    ctx.save()
    ctx.beginPath()
    ctx.arc(bx, by, 15, 0, Math.PI * 2)
    ctx.strokeStyle = '#d9ffb0'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.restore()

    label(ctx, `θ = ${((s.theta * 180) / Math.PI).toFixed(1)}°`, bx + 22, by - 12, C.text, 11)
    label(ctx, `L = ${L.toFixed(2)} m`, cx + 54, pivotY + len * 0.45, C.dim, 10)

    // angle-time graph
    if (showTrace) {
      const gx = 22, gy = ht - 118, gw = 168, gh = 88
      roundRect(ctx, gx, gy, gw, gh, 8, 'rgba(10,15,24,0.65)', '#26354b')
      label(ctx, 'ANGLE vs TIME', gx + 10, gy + 13, C.dim, 9)
      line(ctx, gx + 10, gy + gh / 2 + 6, gx + gw - 10, gy + gh / 2 + 6, 'rgba(120,150,190,0.2)', 1)
      ctx.save()
      ctx.beginPath()
      const scale = Math.max(0.25, (amp * Math.PI) / 180)
      for (let i = 0; i < s.trace.length; i++) {
        const x = gx + 10 + (i / 159) * (gw - 20)
        const y = gy + gh / 2 + 6 - (s.trace[i] / scale) * 32
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = C.lime
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.restore()
    }
  }, [])

  const T = 2 * Math.PI * Math.sqrt(L / g)
  const omega0 = Math.sqrt(g / L)

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} ariaLabel="Swinging pendulum with live angle trace" />
      </div>
      <aside className="controls">
        <Panel eyebrow="Pendulum" title="Parameters">
          <Slider label="Length" value={L} min={0.3} max={3} step={0.05} unit="m" onChange={setL} digits={2} />
          <Slider label="Gravity" value={g} min={1.6} max={20} step={0.1} unit="m/s²" onChange={setG} digits={1} />
          <Slider label="Release angle" value={amp} min={5} max={80} unit="°" onChange={setAmp} />
          <Slider label="Damping" value={damping} min={0} max={0.8} step={0.01} onChange={setDamping} digits={2} />
          <Toggle label="Show angle trace" checked={showTrace} onChange={setShowTrace} />
          <ActionButton variant="ghost" onClick={() => setRunId((n) => n + 1)}>Release again</ActionButton>
        </Panel>
        <Panel eyebrow="Theory" title="Period & energy">
          <div className="readouts">
            <Readout label="Period T" value={T.toFixed(2)} unit="s" tone="lime" />
            <Readout label="Frequency" value={(1 / T).toFixed(2)} unit="Hz" />
            <Readout label="ω₀" value={omega0.toFixed(2)} unit="rad/s" />
            <Readout label="T²" value={(T * T).toFixed(2)} unit="s²" tone="blue" />
          </div>
          <Note>T = 2π√(L/g). Double the length and the period grows by √2 — plot T² against L for a straight line.</Note>
        </Panel>
      </aside>
    </div>
  )
}
