import { useEffect, useMemo, useRef, useState } from 'react'
import { RayScene } from '../three/RayScene'
import { Panel, Slider, Segmented, Readout, Note, ActionButton, Toggle } from '../components/Controls'

const ELEMENTS = [
  { value: 'convexLens', label: 'Convex lens' },
  { value: 'concaveLens', label: 'Concave lens' },
  { value: 'concaveMirror', label: 'Concave mirror' },
  { value: 'convexMirror', label: 'Convex mirror' },
]

export default function RayOptics3D() {
  const [kind, setKind] = useState('convexLens')
  const [f, setF] = useState(15)
  const [u, setU] = useState(30)
  const [h, setH] = useState(7)
  const [showRays, setShowRays] = useState(true)
  const [screen, setScreen] = useState(true)
  const [screenX, setScreenX] = useState(30)

  const host = useRef(null)
  const sceneRef = useRef(null)
  const [metrics, setMetrics] = useState(null)
  const dragUpdate = useRef(null)
  dragUpdate.current = setU
  const mirror = kind === 'concaveMirror' || kind === 'convexMirror'
  const screenCoordinate = mirror ? -screenX : screenX

  useEffect(() => {
    if (!host.current) return
    const s = new RayScene(host.current, { onObjectDrag: (distance) => dragUpdate.current(distance) })
    sceneRef.current = s
    return () => { s.dispose(); sceneRef.current = null }
  }, [])

  useEffect(() => {
    const s = sceneRef.current
    if (!s) return
    const m = s.update({ kind, f, u, h, showRays, screen: screen ? screenCoordinate : null })
    setMetrics(m)
  }, [kind, f, u, h, showRays, screen, screenCoordinate])

  const fitErr = metrics?.real ? Math.abs(metrics.xi - screenCoordinate) : null

  return (
    <div className="lab3d">
      <div className="lab3d__top">
        <div className="stage stage3d" ref={host}>
          <div className="stage3d__tag">3D RAY OPTICS · DRAG TO ORBIT · SCROLL TO ZOOM</div>
        </div>
      </div>

      <div className="lab3d__grid">
        <aside className="controls">
          <Panel eyebrow="Stage" title="Optic & object">
            <Segmented label="Element" options={ELEMENTS} value={kind} onChange={setKind} />
            <Slider label="Focal length" value={f} min={6} max={30} step={0.5} unit="cm" onChange={setF} digits={1} />
            <Slider label="Object distance" value={u} min={6} max={70} step={0.5} unit="cm" onChange={setU} digits={1} />
            <Slider label="Object height" value={h} min={2} max={14} step={0.5} unit="cm" onChange={setH} digits={1} />
            <Toggle label="Show principal rays" checked={showRays} onChange={setShowRays} />
            <Toggle label="Show screen" checked={screen} onChange={setScreen} />
            {screen && <Slider label="Screen position" value={screenX} min={5} max={75} step={0.5} unit="cm" onChange={setScreenX} digits={1} />}
            <ActionButton variant="ghost" onClick={() => { setKind('convexLens'); setF(15); setU(30); setH(7); setScreenX(30) }}>Reset</ActionButton>
          </Panel>
          <Panel eyebrow="Results" title="Image formed">
            <div className="readouts">
              <Readout label="v" value={metrics && Math.abs(metrics.v) < 400 ? Math.abs(metrics.v).toFixed(1) : '∞'} unit="cm" tone={metrics?.real ? 'lime' : 'amber'} />
              <Readout label="magnification" value={metrics ? metrics.mag.toFixed(2) : '—'} sub={metrics?.mag < 0 ? 'inverted' : 'upright'} />
              <Readout label="image height" value={metrics ? (Math.abs(metrics.mag) * h).toFixed(1) : '—'} unit="cm" />
              <Readout label="nature" value={metrics?.real ? 'real' : 'virtual'} tone={metrics?.real ? 'lime' : 'blue'} />
            </div>
            {fitErr != null && <Note>{fitErr < 1.5 ? 'The screen is at the focal-conjugate position — a sharp inverted image is formed.' : `Screen is ${fitErr.toFixed(1)} cm from the image plane; move it to focus.`}</Note>}
          </Panel>
        </aside>

        <div className="lab3d__work">
          <Panel eyebrow="How it works" title="Principal rays">
            <ul className="ray-list">
              <li><i style={{ background: '#7fc5ff' }} /> A ray parallel to the axis passes through the focal point after the optic.</li>
              <li><i style={{ background: '#ffc069' }} /> A ray through the optical centre goes straight on undeviated.</li>
              <li><i style={{ background: '#a8ec6b' }} /> A ray aimed at the focal point emerges parallel to the axis.</li>
            </ul>
            <Note>Dashed segments are virtual extensions — they locate an image that cannot be caught on a screen. Use the bench practical to measure f with the no-parallax method.</Note>
          </Panel>
        </div>
      </div>
    </div>
  )
}
