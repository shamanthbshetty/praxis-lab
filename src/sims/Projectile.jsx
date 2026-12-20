import { useCallback, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Readout, Note, ActionButton } from '../components/Controls'
import { C, line, label, dot, roundRect } from './draw'

export default function Projectile() {
  const [speed, setSpeed] = useState(22)
  const [angle, setAngle] = useState(48)
  const [height, setHeight] = useState(0)
  const [g, setG] = useState(9.8)
  const [runId, setRunId] = useState(0)
  const elapsed = useRef(0)
  const lastRun = useRef(-1)
  const params = useRef({})
  params.current = { speed, angle, height, g }

  const draw = useCallback((ctx, w, ht, t, dt) => {
    const { speed, angle, height, g } = params.current
    if (lastRun.current !== runIdRef.current) {
      lastRun.current = runIdRef.current
      elapsed.current = 0
    }
    const rad = (angle * Math.PI) / 180
    const vx = speed * Math.cos(rad)
    const vy = speed * Math.sin(rad)
    const flight = (vy + Math.sqrt(vy * vy + 2 * g * height)) / g
    const range = vx * flight
    const maxH = height + (vy * vy) / (2 * g)

    const ground = ht - 54
    const x0 = 54
    const span = Math.max(range * 1.15, 10)
    const S = Math.min((w - 100) / span, (ground - 50) / Math.max(maxH * 1.2, 5))
    const px = (x) => x0 + x * S
    const py = (y) => ground - y * S

    // ground
    line(ctx, 20, ground, w - 20, ground, '#4a5d78', 2)
    for (let x = 24; x < w - 24; x += 22) line(ctx, x, ground + 2, x - 8, ground + 10, '#2a3850', 1)

    // predicted arc
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= 60; i++) {
      const tt = (i / 60) * flight
      const x = px(vx * tt)
      const y = py(height + vy * tt - 0.5 * g * tt * tt)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = 'rgba(168,236,107,0.45)'
    ctx.setLineDash([6, 6])
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()

    // apex marker
    const apexX = px(vx * (vy / g))
    const apexY = py(maxH)
    dot(ctx, apexX, apexY, 3, C.dim)
    label(ctx, `${maxH.toFixed(1)} m`, apexX + 8, apexY - 4, C.dim, 9)

    // animate
    elapsed.current += dt
    if (elapsed.current > flight + 0.8) elapsed.current = 0
    const tt = Math.min(elapsed.current, flight)
    const bx = px(vx * tt)
    const by = py(Math.max(0, height + vy * tt - 0.5 * g * tt * tt))

    // trail
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= 26; i++) {
      const st = Math.max(0, tt - (i / 26) * Math.min(tt, 0.9))
      const x = px(vx * st)
      const y = py(Math.max(0, height + vy * st - 0.5 * g * st * st))
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = 'rgba(255,192,105,0.5)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()

    // launcher
    roundRect(ctx, x0 - 14, py(height), 16, Math.max(16, height * S), 3, '#26354b', '#3d506b')
    line(ctx, x0 - 6, py(height), x0 + Math.cos(rad) * 22 - 6, py(height) - Math.sin(rad) * 22, C.amber, 2)

    ctx.save()
    ctx.shadowColor = C.amber
    ctx.shadowBlur = 20
    dot(ctx, bx, by, 8, C.amber)
    ctx.restore()
    label(ctx, `${(vx * tt).toFixed(1)} m`, bx + 12, by - 12, C.muted, 9)
  }, [])

  const runIdRef = useRef(runId)
  runIdRef.current = runId

  const rad = (angle * Math.PI) / 180
  const vx = speed * Math.cos(rad)
  const vy = speed * Math.sin(rad)
  const flight = (vy + Math.sqrt(vy * vy + 2 * g * height)) / g
  const range = vx * flight
  const maxH = height + (vy * vy) / (2 * g)

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} ariaLabel="Projectile motion with predicted trajectory" />
      </div>
      <aside className="controls">
        <Panel eyebrow="Launcher" title="Initial conditions">
          <Slider label="Speed" value={speed} min={5} max={45} unit="m/s" onChange={setSpeed} />
          <Slider label="Angle" value={angle} min={5} max={85} unit="°" onChange={setAngle} />
          <Slider label="Launch height" value={height} min={0} max={30} unit="m" onChange={setHeight} />
          <Slider label="Gravity" value={g} min={1.6} max={20} step={0.1} unit="m/s²" onChange={setG} digits={1} />
          <ActionButton onClick={() => setRunId((n) => n + 1)}>↻ Launch again</ActionButton>
        </Panel>
        <Panel eyebrow="Predictions" title="Flight data">
          <div className="readouts">
            <Readout label="Range" value={range.toFixed(1)} unit="m" tone="lime" />
            <Readout label="Max height" value={maxH.toFixed(1)} unit="m" tone="amber" />
            <Readout label="Time of flight" value={flight.toFixed(2)} unit="s" />
            <Readout label="Impact speed" value={Math.hypot(vx, vy - g * flight).toFixed(1)} unit="m/s" />
          </div>
          <Note>The dashed arc is the analytic path. Motion repeats automatically so you can compare settings quickly.</Note>
        </Panel>
      </aside>
    </div>
  )
}
