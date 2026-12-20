import { useCallback, useRef, useState } from 'react'
import SimCanvas from '../components/SimCanvas'
import { Panel, Slider, Segmented, Readout, Note, ActionButton } from '../components/Controls'
import { C, line, label, dot, arrowV, bracket } from './draw'

const TYPES = [
  { value: 'convexLens', label: 'Convex lens' },
  { value: 'concaveLens', label: 'Concave lens' },
  { value: 'concaveMirror', label: 'Concave mirror' },
  { value: 'convexMirror', label: 'Convex mirror' },
]

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function OpticsBench() {
  const [type, setType] = useState('convexLens')
  const [f, setF] = useState(12)
  const [u, setU] = useState(30)
  const [h, setH] = useState(7)

  const params = useRef({})
  params.current = { type, f, u, h }
  const dragging = useRef(false)

  const draw = useCallback((ctx, w, ht, t) => {
    const { type, f, u, h } = params.current
    const isMirror = type === 'concaveMirror' || type === 'convexMirror'
    const converging = type === 'convexLens' || type === 'concaveMirror'
    const fSigned = converging ? Math.abs(f) : -Math.abs(f)

    const S = Math.min(w / 150, ht / 84)
    const cx = w / 2
    const cy = ht * 0.48
    const xo = cx - u * S
    const oy = cy - h * S

    let v
    if (Math.abs(u - fSigned) < 0.05) v = 900
    else v = (fSigned * u) / (u - fSigned)
    v = clamp(v, -900, 900)
    const m = -v / u
    const ix = isMirror ? cx - v * S : cx + v * S
    const iy = cy - m * h * S
    const real = v > 0

    // optical axis
    line(ctx, 12, cy, w - 12, cy, C.faint, 1)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(w - 12, cy)
    ctx.lineTo(w - 22, cy - 4)
    ctx.lineTo(w - 22, cy + 4)
    ctx.closePath()
    ctx.fillStyle = C.dim
    ctx.fill()
    ctx.restore()
    label(ctx, 'principal axis', w - 18, cy + 15, C.dim, 9, 'right')

    // focal markers
    for (const side of [-1, 1]) {
      const fx = cx + side * Math.abs(fSigned) * S
      line(ctx, fx, cy - 7, fx, cy + 7, C.dim, 1)
      dot(ctx, fx, cy, 2, C.dim)
      label(ctx, side === -1 ? 'F₁' : 'F₂', fx, cy + 17, C.dim, 9, 'center')
    }

    // element
    const half = Math.min(78, ht * 0.3)
    ctx.save()
    if (!isMirror) {
      const bulge = converging ? 16 : -11
      ctx.beginPath()
      ctx.moveTo(cx, cy - half)
      ctx.bezierCurveTo(cx + bulge, cy - half * 0.5, cx + bulge, cy + half * 0.5, cx, cy + half)
      ctx.bezierCurveTo(cx - bulge, cy + half * 0.5, cx - bulge, cy - half * 0.5, cx, cy - half)
      ctx.closePath()
      ctx.fillStyle = converging ? 'rgba(168,236,107,0.10)' : 'rgba(127,197,255,0.10)'
      ctx.fill()
      ctx.strokeStyle = converging ? C.lime : C.blue
      ctx.lineWidth = 2
      ctx.stroke()
    } else {
      const bulge = converging ? 17 : -17
      ctx.beginPath()
      ctx.moveTo(cx - 8, cy - half)
      ctx.quadraticCurveTo(cx + bulge, cy, cx - 8, cy + half)
      ctx.strokeStyle = C.amber
      ctx.lineWidth = 3
      ctx.stroke()
      for (let y = cy - half + 8; y < cy + half; y += 11) {
        const x = cx + bulge * 0.45
        line(ctx, x, y, x + 8, y + 6, C.dim, 1)
      }
    }
    ctx.restore()
    label(ctx, type.replace('Lens', ' lens').replace('Mirror', ' mirror').replace('concave', 'Concave').replace('convex', 'Convex'), cx, cy - half - 14, C.muted, 10, 'center')

    // rays
    ctx.save()
    ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 1.6)

    const drawOut = (ex, ey, tx, ty, color) => {
      if (real) {
        line(ctx, ex, ey, tx, ty, color, 1.7)
      } else {
        const dx = ex - tx
        const dy = ey - ty
        const L = Math.hypot(dx, dy) || 1
        line(ctx, ex, ey, ex + (dx / L) * 170, ey + (dy / L) * 170, color, 1.7)
        line(ctx, ex, ey, tx, ty, color, 1, [5, 6])
      }
    }
    const drawOutH = (y, color) => {
      const dir = real ? Math.sign(ix - cx) || 1 : -(Math.sign(ix - cx) || 1)
      line(ctx, cx, y, cx + dir * 190, y, color, 1.5)
      if (!real) line(ctx, cx, y, ix, y, color, 1, [5, 6])
    }

    // 1: parallel ray
    line(ctx, xo, oy, cx, oy, C.blue, 1.7)
    drawOut(cx, oy, ix, iy, C.blue)

    // 2: ray through optical centre / vertex
    line(ctx, xo, oy, cx, cy, C.amber, 1.7)
    drawOut(cx, cy, ix, iy, C.amber)

    // 3: ray through (or toward) the focal point, emerges parallel
    const nf = cx - fSigned * S
    const denom = nf - xo
    if (Math.abs(denom) > 0.5) {
      const y3 = oy + (cy - oy) * ((cx - xo) / denom)
      line(ctx, xo, oy, cx, y3, C.lime, 1.4)
      drawOutH(y3, C.lime)
    }
    ctx.restore()

    // object & image
    arrowV(ctx, xo, cy, oy, C.text, 9, 3)
    label(ctx, 'object', xo, oy - 14, C.text, 10, 'center')
    dot(ctx, xo, cy, 2.5, C.text)

    if (Math.abs(m) < 40 && Math.abs(ix) < w * 3) {
      const col = real ? C.lime : C.amber
      ctx.save()
      if (!real) ctx.globalAlpha = 0.8
      arrowV(ctx, ix, cy, iy, col, 9, 3)
      label(ctx, real ? 'real image' : 'virtual image', ix, iy + (m < 0 ? 16 : -14), col, 10, 'center')
      ctx.restore()
      dot(ctx, ix, cy, 2.5, col)
    }

    // dimension lines
    const uy = Math.min(ht - 26, cy + Math.max(h * S, 26) + 18)
    bracket(ctx, xo, cx, uy, `u = ${u} cm`, C.dim)
    if (Math.abs(v) > 1.5 && Math.abs(v * S) < w * 0.55) {
      const vy = uy + 26 > ht - 8 ? uy - 26 : uy + 26
      bracket(ctx, cx, ix, vy, `v = ${Math.abs(v) >= 900 ? '∞' : Math.abs(v).toFixed(1)} cm`, real ? C.lime : C.amber)
    }
  }, [])

  const onPointer = useCallback((phase, p) => {
    const { u: curU, f: curF } = params.current
    const S = Math.min(p.w / 150, p.h / 84)
    const cx = p.w / 2
    const ox = cx - curU * S
    if (phase === 'down' && Math.abs(p.x - ox) < 34) dragging.current = true
    if (phase === 'move') {
      const near = Math.abs(p.x - ox) < 34
      if (p.ev?.target) p.ev.target.style.cursor = dragging.current ? 'grabbing' : near ? 'grab' : 'default'
      if (dragging.current) {
        const next = Math.round((cx - p.x) / S)
        setU(clamp(next, 4, 70))
      }
    }
    if (phase === 'up') dragging.current = false
    void curF
  }, [])

  const fSigned = converging(type) ? Math.abs(f) : -Math.abs(f)
  let v = Math.abs(u - fSigned) < 0.05 ? 900 : (fSigned * u) / (u - fSigned)
  const m = -v / u
  const real = v > 0
  const nature = real ? (m < 0 ? 'Real & inverted' : 'Real & upright') : (m > 0 ? 'Virtual & upright' : 'Virtual & inverted')

  return (
    <div className="sim-layout">
      <div className="stage">
        <SimCanvas draw={draw} onPointer={onPointer} ariaLabel="Optical ray diagram with movable object" />
        <span className="stage__hint">DRAG THE OBJECT ALONG THE AXIS</span>
      </div>

      <aside className="controls">
        <Panel eyebrow="Setup" title="Optical element">
          <Segmented label="Element" options={TYPES} value={type} onChange={setType} />
          <Slider label="Focal length" value={f} min={5} max={30} step={1} unit="cm" onChange={setF} />
          <Slider label="Object distance" value={u} min={4} max={70} step={1} unit="cm" onChange={setU} />
          <Slider label="Object height" value={h} min={2} max={14} step={0.5} unit="cm" onChange={setH} digits={1} />
          <ActionButton variant="ghost" onClick={() => setU(2 * Math.abs(f))}>Place object at 2F</ActionButton>
        </Panel>

        <Panel eyebrow="Results" title="Image formed">
          <div className="readouts">
            <Readout label="Image dist (v)" value={Math.abs(v) >= 900 ? '∞' : Math.abs(v).toFixed(1)} unit="cm" tone={real ? 'lime' : 'amber'} />
            <Readout label="Magnification" value={m.toFixed(2)} sub={m < 0 ? 'inverted' : 'upright'} />
            <Readout label="Image height" value={(Math.abs(m) * h).toFixed(1)} unit="cm" />
            <Readout label="Nature" value={nature.split(' ')[0]} sub={nature.split(' ').slice(1).join(' ')} tone={real ? 'lime' : 'amber'} />
          </div>
          <Note>Lens uses 1/f = 1/v + 1/u. Mirrors use the same form with a sign flip for reflection; rays are drawn toward the computed image.</Note>
        </Panel>
      </aside>
    </div>
  )
}

function converging(type) {
  return type === 'convexLens' || type === 'concaveMirror'
}
