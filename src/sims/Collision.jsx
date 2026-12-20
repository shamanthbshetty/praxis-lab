import { useCallback, useEffect, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Readout, Note, ActionButton, Segmented } from '../components/Controls'
import { C, line, label, dot, roundRect } from './draw'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function Collision() {
  const [m1, setM1] = useState(2)
  const [v1, setV1] = useState(5)
  const [m2, setM2] = useState(3)
  const [v2, setV2] = useState(-2)
  const [mode, setMode] = useState('elastic')
  const [runId, setRunId] = useState(0)

  const sim = useRef({ x1: 2, x2: 7, a: v1, b: v2, hit: false, flash: 0, wait: 0 })
  useEffect(() => {
    const e = mode === 'elastic' ? 1 : 0
    const a2 = ((m1 - e * m2) * v1 + (1 + e) * m2 * v2) / (m1 + m2)
    const b2 = ((m2 - e * m1) * v2 + (1 + e) * m1 * v1) / (m1 + m2)
    sim.current = { x1: 2, x2: 7, a: v1, b: v2, hit: false, flash: 0, wait: 0, a2, b2 }
  }, [m1, v1, m2, v2, mode, runId])

  const params = useRef({})
  params.current = { m1, m2 }

  const draw = useCallback((ctx, w, ht, t, dt) => {
    const { m1, m2 } = params.current
    const s = sim.current
    const trackY = ht * 0.62
    const left = 40
    const right = w - 40
    const S = (right - left) / 11

    line(ctx, left, trackY, right, trackY, '#4a5d78', 2)
    for (let x = left; x <= right; x += 18) line(ctx, x, trackY + 2, x - 8, trackY + 10, '#27354a', 1)

    const wCart = (m) => 34 + Math.cbrt(m) * 20
    const hCart = 38
    const gap = (wCart(m1) + wCart(m2)) / 2 / S

    if (!s.hit) {
      s.x1 += s.a * dt * 0.55
      s.x2 += s.b * dt * 0.55
      if (s.x1 + gap >= s.x2) {
        s.hit = true
        s.flash = 1
        s.a = s.a2
        s.b = s.b2
      }
    } else {
      s.x1 += s.a * dt * 0.55
      s.x2 += s.b * dt * 0.55
      s.flash = Math.max(0, s.flash - dt * 2)
      if (s.x1 < -2 && s.x2 < -2 || s.x1 > 12 && s.x2 > 12) {
        s.wait += dt
        if (s.wait > 0.6) {
          s.x1 = 2; s.x2 = 7; s.hit = false; s.flash = 0; s.wait = 0
          s.a = params.current.v1; s.b = params.current.v2
        }
      }
    }

    const cart = (x, mass, vel, color, labelText) => {
      const cx = left + x * S
      const cw = wCart(mass)
      roundRect(ctx, cx - cw / 2, trackY - hCart, cw, hCart, 5, '#1a2637', color)
      roundRect(ctx, cx - cw / 2 + 5, trackY - hCart + 6, cw - 10, 12, 2, color)
      for (const wx of [-cw / 2 + 9, cw / 2 - 9]) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx + wx, trackY + 2, 5, 0, Math.PI * 2)
        ctx.fillStyle = '#0a0e16'
        ctx.fill()
        ctx.strokeStyle = color
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.restore()
      }
      label(ctx, labelText, cx, trackY - hCart - 13, color, 10, 'center')
      const dir = Math.sign(vel)
      if (Math.abs(vel) > 0.05) {
        const len = clamp(Math.abs(vel) * 9, 12, 70)
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(cx, trackY - hCart / 2)
        ctx.lineTo(cx + dir * len, trackY - hCart / 2)
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(cx + dir * len, trackY - hCart / 2)
        ctx.lineTo(cx + dir * (len - 8), trackY - hCart / 2 - 5)
        ctx.lineTo(cx + dir * (len - 8), trackY - hCart / 2 + 5)
        ctx.closePath()
        ctx.fillStyle = color
        ctx.fill()
        ctx.restore()
      }
    }

    if (s.flash > 0) {
      ctx.save()
      ctx.globalAlpha = s.flash
      ctx.shadowColor = C.amber
      ctx.shadowBlur = 30
      dot(ctx, left + s.x1 * S + gap * S * 0.5, trackY - hCart / 2, 16, C.amber, 30)
      ctx.restore()
      label(ctx, 'COLLISION', left + s.x1 * S + gap * S * 0.5, trackY - hCart - 40, C.amber, 11, 'center')
    }

    cart(s.x1, m1, s.hit ? s.a : s.a, C.lime, `m₁=${m1}`)
    cart(s.x2, m2, s.b, C.blue, `m₂=${m2}`)
  }, [])

  params.current.v1 = v1
  params.current.v2 = v2

  const e = mode === 'elastic' ? 1 : 0
  const a2 = ((m1 - e * m2) * v1 + (1 + e) * m2 * v2) / (m1 + m2)
  const b2 = ((m2 - e * m1) * v2 + (1 + e) * m1 * v1) / (m1 + m2)
  const pBefore = m1 * v1 + m2 * v2
  const pAfter = m1 * a2 + m2 * b2
  const keBefore = 0.5 * m1 * v1 ** 2 + 0.5 * m2 * v2 ** 2
  const keAfter = 0.5 * m1 * a2 ** 2 + 0.5 * m2 * b2 ** 2

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} ariaLabel="Two-cart collision with momentum readouts" />
      </div>
      <aside className="controls">
        <Panel eyebrow="Carts" title="Mass & velocity">
          <Slider label="Mass 1" value={m1} min={0.5} max={8} step={0.5} unit="kg" onChange={setM1} digits={1} />
          <Slider label="Velocity 1" value={v1} min={-8} max={8} step={0.5} unit="m/s" onChange={setV1} digits={1} />
          <Slider label="Mass 2" value={m2} min={0.5} max={8} step={0.5} unit="kg" onChange={setM2} digits={1} />
          <Slider label="Velocity 2" value={v2} min={-8} max={8} step={0.5} unit="m/s" onChange={setV2} digits={1} />
          <Segmented label="Collision" options={[{ value: 'elastic', label: 'Elastic' }, { value: 'sticky', label: 'Sticky' }]} value={mode} onChange={setMode} />
          <ActionButton onClick={() => setRunId((n) => n + 1)}>↻ Run collision</ActionButton>
        </Panel>
        <Panel eyebrow="Conservation" title="Before → after">
          <div className="readouts">
            <Readout label="v₁ after" value={a2.toFixed(2)} unit="m/s" tone="lime" />
            <Readout label="v₂ after" value={b2.toFixed(2)} unit="m/s" tone="blue" />
            <Readout label="Momentum p" value={`${pBefore.toFixed(1)}→${pAfter.toFixed(1)}`} />
            <Readout label="Kinetic energy" value={`${keBefore.toFixed(1)}→${keAfter.toFixed(1)}`} tone={mode === 'elastic' ? 'lime' : 'amber'} />
          </div>
          <Note>Momentum is conserved in both cases. Kinetic energy is conserved only in the elastic collision — the sticky one loses it to heat and deformation.</Note>
        </Panel>
      </aside>
    </div>
  )
}
