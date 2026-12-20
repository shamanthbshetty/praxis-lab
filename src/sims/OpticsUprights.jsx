import { useCallback, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Segmented, Readout, Note, ActionButton } from '../components/Controls'
import { C, line, label, dot, arrowV, roundRect } from './draw'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function OpticsUprights() {
  const [f, setF] = useState(15)
  const [objX, setObjX] = useState(15)
  const [lensX, setLensX] = useState(45)
  const [screenX, setScreenX] = useState(75)
  const [objH, setObjH] = useState(8)
  const [kind, setKind] = useState('convex')

  const params = useRef({})
  params.current = { f, objX, lensX, screenX, objH, kind }
  const drag = useRef(null)

  const draw = useCallback((ctx, w, ht, t) => {
    const { f, objX, lensX, screenX, objH, kind } = params.current
    const S = Math.min((w - 120) / 110, 5.4)
    const left = w / 2 - 55 * S
    const px = (cm) => left + cm * S

    const railTop = ht * 0.76
    const railBottom = ht * 0.89
    const baseY = ht * 0.845
    const axisY = baseY - 128
    const objP = px(objX)
    const lensP = px(lensX)
    const scrP = px(screenX)

    const fSigned = kind === 'convex' ? Math.abs(f) : -Math.abs(f)
    const u = Math.max(0.5, lensX - objX)
    let v
    if (Math.abs(u - fSigned) < 0.05) v = 900
    else v = (fSigned * u) / (u - fSigned)
    v = clamp(v, -900, 900)
    const m = -v / u
    const imgX = lensX + v
    const imgP = px(imgX)
    const real = v > 0

    // ---- rail ----
    ctx.save()
    const grad = ctx.createLinearGradient(0, railTop, 0, railBottom)
    grad.addColorStop(0, '#1b2636')
    grad.addColorStop(1, '#0d1420')
    ctx.beginPath()
    ctx.moveTo(left - 12, railTop)
    ctx.lineTo(left + 110 * S + 12, railTop)
    ctx.lineTo(left + 110 * S + 26, railBottom)
    ctx.lineTo(left - 26, railBottom)
    ctx.closePath()
    ctx.fillStyle = grad
    ctx.fill()
    ctx.strokeStyle = '#2b3a51'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.restore()

    line(ctx, left - 12, railTop, left + 110 * S + 12, railTop, '#3d506b', 1.5)
    line(ctx, left - 26, railBottom, left + 110 * S + 26, railBottom, '#3d506b', 1.5)

    // scale ticks
    for (let cm = 0; cm <= 110; cm += 10) {
      const x = px(cm)
      line(ctx, x, railBottom - 2, x, railBottom - 10, cm % 20 === 0 ? '#5b6f8d' : '#3b4a61', 1)
      if (cm % 20 === 0) label(ctx, String(cm), x, railBottom + 12, C.dim, 9, 'center')
    }
    label(ctx, 'cm', left - 34, railBottom + 12, C.dim, 9, 'left')

    // optical axis
    line(ctx, left - 10, axisY, left + 110 * S + 10, axisY, 'rgba(120,150,190,0.12)', 1, [4, 6])

    // ---- rays above the rail ----
    ctx.save()
    ctx.globalAlpha = 0.68 + 0.24 * Math.sin(t * 1.7)
    const flameY = axisY - objH * 5
    const imgY = axisY - m * objH * 5
    const out = (ex, ey, tx, ty, color) => {
      if (real) line(ctx, ex, ey, tx, ty, color, 1.6)
      else {
        const dx = ex - tx, dy = ey - ty, L = Math.hypot(dx, dy) || 1
        line(ctx, ex, ey, ex + dx / L * 200, ey + dy / L * 200, color, 1.6)
        line(ctx, ex, ey, tx, ty, color, 1, [5, 6])
      }
    }
    line(ctx, objP, flameY, lensP, flameY, C.blue, 1.5)
    out(lensP, flameY, imgP, imgY, C.blue)
    line(ctx, objP, flameY, lensP, axisY, C.amber, 1.5)
    out(lensP, axisY, imgP, imgY, C.amber)
    ctx.restore()

    // ---- uprights ----
    const drawBase = (x, color) => {
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(x - 13, baseY)
      ctx.lineTo(x + 13, baseY)
      ctx.lineTo(x + 17, baseY + 9)
      ctx.lineTo(x - 17, baseY + 9)
      ctx.closePath()
      ctx.fillStyle = '#202c3e'
      ctx.fill()
      ctx.strokeStyle = color
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.restore()
    }

    // object upright — candle
    drawBase(objP, C.amber)
    line(ctx, objP, baseY, objP, axisY + 18, '#6f819b', 3)
    roundRect(ctx, objP - 7, axisY - 20, 14, 38, 2, '#d8e2f0', '#9fb0c6')
    const flick = Math.sin(t * 9) * 2 + Math.sin(t * 5.3) * 1.5
    ctx.save()
    ctx.shadowColor = C.amber
    ctx.shadowBlur = 18
    ctx.beginPath()
    ctx.ellipse(objP, axisY - 31 + flick * 0.3, 5, 10 + flick, 0, 0, Math.PI * 2)
    ctx.fillStyle = C.amber
    ctx.fill()
    ctx.restore()
    label(ctx, 'OBJECT', objP, railTop - 16, C.muted, 9, 'center')

    // lens upright
    drawBase(lensP, C.blue)
    line(ctx, lensP, baseY, lensP, axisY + 6, '#6f819b', 3)
    line(ctx, lensP - 16, axisY, lensP + 16, axisY, '#445872', 1)
    ctx.save()
    ctx.beginPath()
    if (kind === 'convex') {
      ctx.moveTo(lensP, axisY - 34)
      ctx.bezierCurveTo(lensP + 13, axisY - 16, lensP + 13, axisY + 16, lensP, axisY + 34)
      ctx.bezierCurveTo(lensP - 13, axisY + 16, lensP - 13, axisY - 16, lensP, axisY - 34)
    } else {
      ctx.moveTo(lensP, axisY - 34)
      ctx.bezierCurveTo(lensP - 8, axisY - 16, lensP - 8, axisY + 16, lensP, axisY + 34)
      ctx.bezierCurveTo(lensP + 8, axisY + 16, lensP + 8, axisY - 16, lensP, axisY - 34)
    }
    ctx.closePath()
    ctx.fillStyle = 'rgba(127,197,255,0.12)'
    ctx.fill()
    ctx.strokeStyle = C.blue
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
    label(ctx, kind === 'convex' ? 'CONVEX LENS' : 'CONCAVE LENS', lensP, railTop - 16, C.blue, 9, 'center')

    // screen upright — angled face
    drawBase(scrP, C.lime)
    line(ctx, scrP, baseY, scrP, axisY - 42, '#6f819b', 3)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(scrP, axisY - 46)
    ctx.lineTo(scrP + 40, axisY - 58)
    ctx.lineTo(scrP + 40, axisY + 48)
    ctx.lineTo(scrP, axisY + 36)
    ctx.closePath()
    ctx.fillStyle = '#e8eef6'
    ctx.fill()
    ctx.strokeStyle = '#9fb0c6'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.clip()

    if (real && Math.abs(m) < 8) {
      const err = Math.abs(imgX - screenX)
      const sharp = err < 2.5
      ctx.globalAlpha = clamp(1 - err / 14, 0.18, 1)
      if (!sharp) { ctx.shadowColor = '#e8eef6'; ctx.shadowBlur = err * 2 }
      const screenCx = scrP + 20
      const imgHp = clamp(Math.abs(m) * objH * 5, 4, 70)
      const topY = axisY - (m > 0 ? imgHp : -imgHp)
      arrowV(ctx, screenCx, axisY, topY, '#202a38', Math.min(9, imgHp * 0.4), 4)
      ctx.shadowBlur = 0
    }
    ctx.restore()
    label(ctx, 'SCREEN', scrP + 20, railTop - 22, C.muted, 9, 'center')

    // markers
    dot(ctx, objP, baseY, 2.5, C.amber)
    dot(ctx, lensP, baseY, 2.5, C.blue)
    dot(ctx, scrP, baseY, 2.5, C.lime)
  }, [])

  const onPointer = useCallback((phase, p) => {
    const { objX: o, lensX: l, screenX: s } = params.current
    const S = Math.min((p.w - 120) / 110, 5.4)
    const left = p.w / 2 - 55 * S
    const px = (cm) => left + cm * S
    if (phase === 'down') {
      const targets = [['obj', px(o)], ['lens', px(l)], ['screen', px(s)]]
      let best = null
      for (const [name, x] of targets) {
        const d = Math.abs(p.x - x)
        if (d < 30 && (!best || d < best.d)) best = { name, d }
      }
      drag.current = best?.name || null
    }
    if (phase === 'move') {
      if (drag.current) {
        const cm = Math.round((p.x - left) / S)
        if (drag.current === 'obj') setObjX(clamp(cm, 0, lensX - 6))
        if (drag.current === 'lens') setLensX(clamp(cm, objX + 6, screenX - 6))
        if (drag.current === 'screen') setScreenX(clamp(cm, lensX + 6, 108))
      } else {
        const near = Math.min(Math.abs(p.x - px(o)), Math.abs(p.x - px(l)), Math.abs(p.x - px(s))) < 30
        if (p.ev?.target) p.ev.target.style.cursor = near ? 'grab' : 'default'
      }
    }
    if (phase === 'up') drag.current = null
  }, [])

  const fSigned = kind === 'convex' ? Math.abs(f) : -Math.abs(f)
  const u = Math.max(0.5, lensX - objX)
  let v = Math.abs(u - fSigned) < 0.05 ? 900 : (fSigned * u) / (u - fSigned)
  const m = -v / u
  const imgX = lensX + v
  const err = Math.abs(imgX - screenX)
  const focused = v > 0 && err < 2.5

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} onPointer={onPointer} ariaLabel="Optical bench with draggable uprights" />
        <span className="stage__hint">DRAG AN UPRIGHT ALONG THE RAIL</span>
      </div>

      <aside className="controls">
        <Panel eyebrow="Bench" title="Uprights & lens">
          <Slider label="Object position" value={objX} min={0} max={60} unit="cm" onChange={setObjX} />
          <Slider label="Lens position" value={lensX} min={20} max={80} unit="cm" onChange={setLensX} />
          <Slider label="Screen position" value={screenX} min={45} max={108} unit="cm" onChange={setScreenX} />
          <Slider label="Focal length" value={f} min={5} max={30} unit="cm" onChange={setF} />
          <Slider label="Candle height" value={objH} min={3} max={12} step={0.5} unit="cm" onChange={setObjH} digits={1} />
          <Segmented label="Lens" options={[{ value: 'convex', label: 'Convex' }, { value: 'concave', label: 'Concave' }]} value={kind} onChange={setKind} />
          <ActionButton variant="ghost" onClick={() => { setF(15); setObjX(15); setLensX(45); setScreenX(75); setObjH(8); setKind('convex') }}>
            Reset bench
          </ActionButton>
        </Panel>

        <Panel eyebrow="Measurements" title="Image on screen">
          <div className="readouts">
            <Readout label="Object dist (u)" value={u.toFixed(1)} unit="cm" />
            <Readout label="Image dist (v)" value={Math.abs(v) >= 900 ? '∞' : Math.abs(v).toFixed(1)} unit="cm" tone={v > 0 ? 'lime' : 'amber'} />
            <Readout label="Magnification" value={m.toFixed(2)} sub={m < 0 ? 'inverted' : 'upright'} />
            <Readout label="Screen offset" value={Math.abs(v) >= 900 ? '—' : err.toFixed(1)} unit="cm" tone={focused ? 'lime' : ''} />
          </div>
          <Note>
            {v <= 0
              ? 'A diverging lens forms a virtual image — it cannot be caught on the screen. Slide the candle and lens to explore.'
              : focused
                ? 'Sharp image formed. The screen is at the focal-conjugate position.'
                : `Image forms ${imgX > screenX ? 'behind' : 'in front of'} the screen. Slide the screen ${Math.abs(err).toFixed(1)} cm ${imgX > screenX ? 'forward' : 'back'} to focus.`}
          </Note>
        </Panel>
      </aside>
    </div>
  )
}
