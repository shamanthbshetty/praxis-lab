import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BenchScene, AXIS_Y, TIP_Y } from '../three/BenchScene'
import { Panel, Slider, Segmented, Readout, Note, ActionButton, Toggle } from '../components/Controls'
import Canvas2D from '../components/Canvas2D'

const MODES = [
  { value: 'concaveMirror', label: 'Concave mirror' },
  { value: 'convexLens', label: 'Convex lens' },
  { value: 'convexMirror', label: 'Convex mirror' },
  { value: 'concaveLens', label: 'Concave lens' },
  { value: 'screenImages', label: 'Screen images' },
]

const QUIZ = [
  {
    q: 'A convex lens of f = 15 cm has its object at 30 cm. The image forms at…',
    options: ['15 cm', '30 cm', '60 cm'],
    correct: 1,
    why: 'At u = 2f the image is also at 2f — same size, real and inverted.',
  },
  {
    q: 'You move the object needle closer to F. The image needle must move…',
    options: ['closer to the lens', 'further away', 'nowhere'],
    correct: 1,
    why: 'As u → f⁺, v = fu/(u−f) grows without bound, so the image moves away.',
  },
  {
    q: 'Moving your eye right, the image tip appears right of the needle tip. The image is…',
    options: ['nearer to you than the needle', 'further from you than the needle', 'at the needle'],
    correct: 1,
    why: 'The nearer object shifts more. If the image appears to the right, it is the farther one — so the needle must come forward until parallax vanishes.',
  },
  {
    q: 'The 1/u–1/v line cuts the 1/u axis at 0.066 cm⁻¹. f is about…',
    options: ['6.6 cm', '15 cm', '66 cm'],
    correct: 1,
    why: 'Both intercepts equal 1/f, so f ≈ 1/0.066 ≈ 15 cm.',
  },
  {
    q: 'Why does the convex-mirror experiment need a convex lens?',
    options: ['to magnify the image', 'it forms only virtual images of real objects', 'to remove parallax'],
    correct: 1,
    why: 'A convex mirror only gives virtual images. The lens first converges the rays toward a point that acts as a virtual object for the mirror.',
  },
]

const TOUR = [
  ['Welcome to the bench', 'This 3D lab lets you find focal length the same way you do in the practical: by removing parallax and reading positions off the scale.'],
  ['The aim', 'Find f of a mirror or lens using the no-parallax method, then plot 1/u against 1/v. Use Exam when you are ready to be tested.'],
  ['The apparatus', 'A metre bench with uprights: an object needle, the optic, an image needle, an index rod, and a screen with a candle for real images.'],
  ['Object needle', 'This amber upright is your object. Drag it along the rail, or use the slider, to set the object distance u.'],
  ['The optic', 'Swap between concave mirror, convex lens, convex mirror and concave lens. Its holder sits on the middle upright.'],
  ['Image needle', 'The lime upright is the needle you slide until it sits exactly where the image is.'],
  ['Scale inset', 'The magnified ruler reads the needle position to a tenth of a centimetre — just like the half-metre scale on the real bench.'],
  ['Eye view', 'Drag sideways in this circle to move your eye. If the two tips shift against each other, parallax remains; slide the image needle until they move together.'],
  ['Index rod', 'Use the green rod as a reference. Measure the signed zero error on the real bench, then enter the object-side and image-side corrections in the controls before recording.'], 
  ['Illuminated box', 'Switch the object to a glowing mesh box to catch a real image on the screen — the focus readout tells you when the screen is sharp.'],
  ['Record & graph', 'Press Record reading for each parallax-free position. The table and 1/v–1/u graph compute f from the intercept.'],
  ['Predict & exam', 'Try Predict to commit to an answer before testing it. Exam gives you ten minutes with an unknown mirror — exactly like the practical viva.'],
]

function imageOf(mode, fMag, xo, xl) {
  const u = Math.abs(xl - xo)
  const converging = mode === 'concaveMirror' || mode === 'convexLens' || mode === 'screenImages'
  const f = converging ? fMag : -fMag
  const mirror = mode === 'concaveMirror' || mode === 'convexMirror'
  let v
  if (Math.abs(u - f) < 0.08) v = 1000
  else v = (f * u) / (u - f)
  v = Math.max(-1000, Math.min(1000, v))
  const xi = mirror ? xl - v : xl + v
  const real = v > 0 && Math.abs(v) < 900
  const mag = -v / u
  return { u, v, xi, real, mag, mirror, f }
}

function fitLine(readings) {
  const pts = readings.filter((r) => r.u > 2 && r.v > 2)
  if (pts.length < 2) return null
  const n = pts.length
  const sx = pts.reduce((a, p) => a + 1 / p.u, 0)
  const sy = pts.reduce((a, p) => a + 1 / p.v, 0)
  const sxx = pts.reduce((a, p) => a + (1 / p.u) ** 2, 0)
  const sxy = pts.reduce((a, p) => a + (1 / p.u) * (1 / p.v), 0)
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx)
  const c = (sy - m * sx) / n
  return { m, c, f: c > 0 ? 1 / c : null }
}

export default function OpticsBench3D() {
  const [mode, setMode] = useState('convexLens')
  const [fMag, setFMag] = useState(15)
  const [objectPos, setObjectPos] = useState(18)
  const [opticPos, setOpticPos] = useState(48)
  const [imagePos, setImagePos] = useState(82)
  const [screenPos, setScreenPos] = useState(80)
  const [objectKind, setObjectKind] = useState('needle')
  const [theme, setTheme] = useState('space')
  const [showRays, setShowRays] = useState(true)
  const [showIndex, setShowIndex] = useState(false)
  const [eyeOffset, setEyeOffset] = useState(0)
  const [panel, setPanel] = useState(null)
  const [readings, setReadings] = useState([])
  const [quiz, setQuiz] = useState({})
  const [exam, setExam] = useState(null)
  const [tour, setTour] = useState(null)
  const [uCorrection, setUCorrection] = useState(0)
  const [vCorrection, setVCorrection] = useState(0)
  const [showMenu, setShowMenu] = useState(false)
  const [notice, setNotice] = useState('')

  const stateRef = useRef({})
  const hostRef = useRef(null)
  const stageRef = useRef(null)
  const sceneRef = useRef(null)

  const img = useMemo(() => imageOf(mode, exam?.f ?? fMag, objectPos, opticPos), [mode, exam?.f, fMag, objectPos, opticPos])
  const usingScreen = objectKind === 'meshbox' || mode === 'screenImages'
  const uReading = Math.abs(opticPos - objectPos)
  const measuredV = Math.abs((usingScreen ? screenPos : imagePos) - opticPos)
  const parallax = Math.abs(img.xi - imagePos)
  const focusErr = Math.abs(img.xi - screenPos)

  stateRef.current = { mode, fMag, objectPos, opticPos, imagePos, screenPos, showRays, img, exam, objectKind }

  const onDrag = useCallback((name, cm) => {
    const s = stateRef.current
    if (name === 'object' || name === 'meshbox') {
      setObjectPos(Math.min(cm, s.opticPos - 5))
    } else if (name === 'optic') {
      const lower = s.objectPos + 5
      const imageOnObjectSide = s.img.xi < s.opticPos
      const upper = imageOnObjectSide && s.imagePos < s.opticPos ? 100 : s.imagePos - 5
      setOpticPos(Math.max(lower, Math.min(cm, upper)))
    } else if (name === 'image') {
      setImagePos(s.img.xi < s.opticPos ? Math.min(s.opticPos - 5, cm) : Math.max(s.opticPos + 5, cm))
    }
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('praxis-optics-tour-seen')) setTour(0)
  }, [])

  const closeTour = useCallback(() => {
    localStorage.setItem('praxis-optics-tour-seen', '1')
    setTour(null)
  }, [])

  useEffect(() => {
    if (!hostRef.current) return
    const scene = new BenchScene(hostRef.current, { onDrag })
    sceneRef.current = scene
    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [onDrag])

  useEffect(() => {
    const s = sceneRef.current
    if (!s) return
    s.setOptic(img.mirror ? 'mirror' : 'lens', img.f > 0)
  }, [mode, img.mirror, img.f])

  useEffect(() => {
    const s = sceneRef.current
    if (!s) return
    s.setObject(objectKind)
    if (mode === 'screenImages') {
      s.setVisible('object', false)
      s.setVisible('meshbox', false)
      s.setVisible('image', false)
    }
    s.setVisible('candle', mode === 'screenImages')
    s.setVisible('screen', usingScreen)
    s.setPositions({
      object: objectPos,
      meshbox: objectPos,
      optic: opticPos,
      image: imagePos,
      candle: objectPos,
      screen: usingScreen ? screenPos : -50,
    })
    s.updateScreenImage({
      visible: usingScreen && img.real,
      x: screenPos,
      scale: img.mag,
      kind: objectKind,
      inverted: img.mag < 0,
      sharpness: Math.max(0.18, 1 - focusErr / 14),
    })
    s.setTheme(theme)
    s.setIndexRod({ visible: showIndex, x: opticPos })
    s.setRayVisible(showRays)
    s.updateRays({
      show: showRays,
      xo: objectPos,
      xl: opticPos,
      xi: img.xi,
      f: img.f,
      mirror: img.mirror,
      real: img.real,
      mag: img.mag,
    })
  }, [mode, objectPos, opticPos, imagePos, screenPos, theme, showRays, showIndex, img, objectKind, usingScreen, focusErr])

  // "?" replays the guided tour, like the real lab
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '?' && !/input|textarea/i.test(e.target.tagName || '')) setTour(0)
      if (e.key === 'Escape') { setTour(null); setShowMenu(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // exam countdown
  useEffect(() => {
    if (!exam?.active) return
    const id = setInterval(() => {
      setExam((e) => {
        if (!e?.active) return e
        if (e.seconds <= 1) return { ...e, seconds: 0, active: false, submitted: true }
        return { ...e, seconds: e.seconds - 1 }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [exam?.active])

  const uCorr = Math.max(1, uReading + uCorrection)
  const vCorr = Math.max(1, measuredV + vCorrection)
  const aligned = usingScreen ? img.real && focusErr < 1.5 : img.real && parallax < 0.6
  const canRecord = aligned && uCorr >= 5 && vCorr >= 5 && Number.isFinite(img.v)

  const record = () => {
    if (!canRecord) {
      setNotice(usingScreen ? 'Focus the real image on the screen before recording.' : 'Remove parallax between the image and needle before recording.')
      return
    }
    setReadings((r) => [
      ...r.slice(-11),
      { u: uCorr, v: vCorr, f: (uCorr * vCorr) / (uCorr + vCorr), iu: 1 / uCorr, iv: 1 / vCorr },
    ])
    setNotice('Aligned reading recorded with the entered scale corrections.')
  }

  const saveLab = () => {
    const data = { mode, f: exam?.f ?? fMag, objectPos, opticPos, imagePos, screenPos, objectKind, uCorrection, vCorrection, readings }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'praxis-optics-readings.json'
    a.click()
    URL.revokeObjectURL(a.href)
    setNotice('Readings saved as JSON.')
  }

  const shareLab = async () => {
    const url = `${location.origin}${location.pathname}${location.hash}`
    try { await navigator.clipboard.writeText(url); setNotice('Lab link copied to clipboard.') }
    catch { setNotice(url) }
  }

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else stageRef.current?.requestFullscreen?.()
  }

  const startExam = () => {
    const fs = [12, 15, 18, 20, 25]
    const f = fs[Math.floor(Math.random() * fs.length)]
    setMode('concaveMirror')
    setObjectKind('needle')
    setFMag(15)
    setObjectPos(5)
    setOpticPos(75)
    setImagePos(35)
    setUCorrection(0)
    setVCorrection(0)
    setReadings([])
    setPanel('exam')
    setExam({ active: true, seconds: 600, f, answer: '', submitted: false, checks: 0 })
  }

  const setModeSafe = (m) => {
    const next = imageOf(m, fMag, objectPos, opticPos)
    setMode(m)
    setExam(null)
    if (m === 'screenImages') setScreenPos(Math.max(opticPos + 5, Math.min(100, Math.round(next.xi))))
    else if (next.xi < opticPos) setImagePos(Math.max(0, Math.min(opticPos - 5, Math.round(next.xi))))
    else setImagePos(Math.max(opticPos + 5, Math.min(100, Math.round(next.xi))))
  }

  const fit = useMemo(() => fitLine(readings), [readings])
  const meanF = readings.length ? readings.reduce((a, r) => a + r.f, 0) / readings.length : null
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="lab3d">
      <div className="lab3d__actions">
        <button onClick={() => setTour(0)}>📖 Guided tour</button>
        <button onClick={saveLab}>💾 Save</button>
        <button onClick={shareLab}>🔗 Share</button>
        <button className="lab3d__fs" onClick={toggleFullscreen}>⛶ Fullscreen</button>
        <div className="lab3d__menu-wrap">
          <button onClick={() => setShowMenu((v) => !v)}>☰</button>
          {showMenu && (
            <div className="lab3d__menu">
              <button onClick={() => { setTour(0); setShowMenu(false) }}>🧭 Replay guided tour</button>
              <button onClick={() => { setPanel('lab'); setShowMenu(false) }}>📋 Lab procedure</button>
              <button onClick={() => { setPanel('theory'); setShowMenu(false) }}>📖 Theory</button>
              <button onClick={() => { saveLab(); setShowMenu(false) }}>💾 Save readings</button>
              <button onClick={() => { setReadings([]); setShowMenu(false) }}>↺ Clear readings</button>
            </div>
          )}
        </div>
        {notice && <span className="lab3d__notice" onAnimationEnd={() => setNotice('')}>{notice}</span>}
      </div>

      <div className="lab3d__top" ref={stageRef}>
        <div className="stage stage3d" ref={hostRef}>
          <div className="stage3d__tag">3D LAB · DRAG UPRIGHTS · ORBIT TO VIEW</div>
          <div className="stage3d__pills">
            <span>{objectKind === 'meshbox' ? 'Illuminated box' : 'Object needle'} at {objectPos.toFixed(1)} cm</span>
            <span>Optic at {opticPos.toFixed(1)} cm</span>
            <span>{usingScreen ? 'Screen' : 'Image needle'} at {(usingScreen ? screenPos : imagePos).toFixed(1)} cm</span>
          </div>
        </div>

        <div className="lab3d__overlays">
          <ScaleInset pos={usingScreen ? screenPos : imagePos} />
          {!usingScreen && (
            <EyeInset
              eyeOffset={eyeOffset}
              setEyeOffset={setEyeOffset}
              needleX={imagePos}
              imageX={img.xi}
              parallax={parallax}
            />
          )}
        </div>

        {tour !== null && (
          <div className="tour" role="dialog" aria-label="Guided tour">
            <div className="tour__head">
              <span>GUIDED TOUR · {TOUR.length} SHORT STOPS · ABOUT 2 MIN</span>
              <button onClick={closeTour} aria-label="Close tour">✕</button>
            </div>
            <h3>{TOUR[tour][0]}</h3>
            <p>{TOUR[tour][1]}</p>
            <div className="tour__bar"><i style={{ width: `${((tour + 1) / TOUR.length) * 100}%` }} /></div>
            <div className="tour__foot">
              <button onClick={closeTour}>Skip tour</button>
              <div>
                <button disabled={tour === 0} onClick={() => setTour((t) => Math.max(0, t - 1))}>← Back</button>
                <button className="tour__next" onClick={() => tour === TOUR.length - 1 ? closeTour() : setTour((t) => t + 1)}>
                  {tour === TOUR.length - 1 ? 'Finish' : 'Next →'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="lab3d__toolbar">
        <div className="modes">
          {MODES.map((m) => (
            <button key={m.value} className={mode === m.value ? 'is-active' : ''} onClick={() => setModeSafe(m.value)}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="mode-tools">
          <div className="seg-mini">
            <button className={objectKind === 'needle' ? 'is-active' : ''} onClick={() => setObjectKind('needle')}>Needle</button>
            <button className={objectKind === 'meshbox' ? 'is-active' : ''} onClick={() => { setObjectKind('meshbox'); setExam(null) }}>Illuminated box</button>
          </div>
          <button className={showRays ? 'is-active' : ''} onClick={() => setShowRays((v) => !v)}>✦ Show rays</button>
          <button className={showIndex ? 'is-active' : ''} onClick={() => setShowIndex((v) => !v)}>📐 Index rod</button>
          {showIndex && <span className="lab3d__index-hint">Use the calibration fields below</span>}
          <button onClick={() => setEyeOffset(0)}>↔ Reset eye</button>
          <button onClick={() => setTheme((t) => (t === 'space' ? 'day' : 'space'))}>
            {theme === 'space' ? '☀ Daylight' : '☾ Night'}
          </button>
        </div>
      </div>

      <div className="lab3d__grid">
        <aside className="controls">
          <Panel eyebrow="Bench" title="Uprights & optic">
            <Slider label={objectKind === 'meshbox' ? 'Illuminated box' : 'Object needle'} value={objectPos} min={2} max={Math.max(6, opticPos - 5)} step={0.5} unit="cm" onChange={setObjectPos} digits={1} />
            <Slider
              label="Optic"
              value={opticPos}
              min={Math.min(96, objectPos + 5)}
              max={img.xi < opticPos && imagePos < opticPos ? 100 : Math.max(10, imagePos - 5)}
              step={0.5}
              unit="cm"
              onChange={setOpticPos}
              digits={1}
            />
            {!usingScreen && (
              <Slider
                label="Image needle"
                value={imagePos}
                min={img.xi < opticPos ? 0 : Math.min(98, opticPos + 5)}
                max={img.xi < opticPos ? Math.max(0, opticPos - 5) : 100}
                step={0.5}
                unit="cm"
                onChange={setImagePos}
                digits={1}
              />
            )}
            {usingScreen && (
              <Slider
                label="Screen"
                value={screenPos}
                min={img.xi < opticPos ? 0 : opticPos + 5}
                max={img.xi < opticPos ? Math.max(5, opticPos - 5) : 100}
                step={0.5}
                unit="cm"
                onChange={setScreenPos}
                digits={1}
              />
            )}
            {exam ? (
              <Note>Focal length hidden during exam. Determine it from your observations and graph.</Note>
            ) : (
              <Slider label="Focal length" value={fMag} min={8} max={30} step={0.5} unit="cm" onChange={setFMag} digits={1} />
            )}
            <ActionButton onClick={record} disabled={!canRecord}>📏 Record reading</ActionButton>
            <ActionButton variant="ghost" onClick={() => {
              setMode('convexLens'); setObjectKind('needle'); setObjectPos(18); setOpticPos(48)
              setImagePos(82); setScreenPos(80); setFMag(15); setUCorrection(0); setVCorrection(0)
              setReadings([]); setExam(null); setPanel(null); setShowRays(true)
            }}>
              Reset bench
            </ActionButton>
          </Panel>

          <Panel eyebrow="Measurements" title="Live readings">
            <div className="readouts">
              <Readout label="u (object)" value={uReading.toFixed(1)} unit="cm" />
              <Readout label="v (needle/screen)" value={measuredV.toFixed(1)} unit="cm" tone={img.real ? 'lime' : 'amber'} />
              {usingScreen ? (
                <Readout label="Screen focus" value={img.real ? focusErr.toFixed(1) : '—'} unit="cm" tone={img.real && focusErr < 1.5 ? 'lime' : 'amber'} sub={img.real && focusErr < 1.5 ? 'sharp image' : 'slide screen'} />
              ) : (
                <Readout label="Parallax" value={parallax.toFixed(1)} unit="cm" tone={parallax < 0.6 ? 'lime' : 'amber'} sub={parallax < 0.6 ? 'no parallax' : 'keep adjusting'} />
              )}
              <Readout label="Image" value={img.real ? 'real' : 'virtual'} sub={img.mag < 0 ? 'inverted' : 'upright'} tone={img.real ? 'lime' : 'blue'} />
            </div>
            <div className="index-calibration">
              <label>u correction <input type="number" step="0.1" value={uCorrection} onChange={(e) => setUCorrection(Number(e.target.value) || 0)} /> cm</label>
              <label>v correction <input type="number" step="0.1" value={vCorrection} onChange={(e) => setVCorrection(Number(e.target.value) || 0)} /> cm</label>
              <button onClick={() => { setUCorrection(0); setVCorrection(0) }}>clear</button>
            </div>
            <Note>{usingScreen
              ? (img.real
                ? (focusErr < 1.5 ? 'Sharp inverted image formed on the screen — record u and v.' : 'Move the screen to the image position until the glowing image is crisp.')
                : 'This optic gives a virtual image — it cannot be caught on a screen. Switch to a concave mirror or convex lens with the object beyond F.')
              : (!img.real
              ? 'This is a virtual image. It cannot be caught on a screen; the practical uses an auxiliary optical element for a measured real image.'
              : (parallax < 0.6 ? 'No parallax — the needle is at the real image. Record u and v.' : 'Move the eye sideways: if the tips shift against each other, slide the image needle until they stay together.'))}</Note>
          </Panel>
        </aside>

        <div className="lab3d__work">
          <Panel eyebrow="Record" title="Observations & 1/u – 1/v graph">
            <ObservationsTable readings={readings} fit={fit} meanF={meanF} />
            <Graph readings={readings} fit={fit} />
            <div className="panel-actions">
              <ActionButton variant="ghost" onClick={() => setReadings([])}>Clear table</ActionButton>
            </div>
          </Panel>
        </div>
      </div>

      <div className="lab3d__panels">
        <div className="panel-tabs">
          <button className={panel === 'lab' ? 'is-active' : ''} onClick={() => setPanel(panel === 'lab' ? null : 'lab')}>🧪 Record</button>
          <button className={panel === 'theory' ? 'is-active' : ''} onClick={() => setPanel(panel === 'theory' ? null : 'theory')}>📖 Theory</button>
          <button className={panel === 'predict' ? 'is-active' : ''} onClick={() => setPanel(panel === 'predict' ? null : 'predict')}>🎯 Predict</button>
          <button className={`exam-tab ${exam?.active ? 'is-live' : ''}`} onClick={() => setPanel(panel === 'exam' ? null : 'exam')}>
            ⏱ {exam?.active ? mmss(exam.seconds) : 'Exam'}
          </button>
        </div>

        {panel === 'lab' && (
          <Panel eyebrow="Practical" title="Finding f by the u–v method">
            <ol className="procedure">
              <li>Mount the optic on its upright between the object and image needles.</li>
              <li>Note the index correction with the index rod if your bench needs one.</li>
              <li>Place the object needle beyond F and look through the optic for the inverted image.</li>
              <li>Remove parallax between the image needle and the image.</li>
              <li>Record the positions; repeat for at least six object positions.</li>
              <li>Plot u–v and 1/u–1/v graphs and read f from the intercepts.</li>
            </ol>
            <Note>Aim: find the focal length by plotting 1/u against 1/v. Apparatus: optical bench with three uprights, object and image needles, optic holder, index rod and scale.</Note>
          </Panel>
        )}

        {panel === 'theory' && (
          <Panel eyebrow="Theory" title="Formulae & parallax">
            <div className="math-block">
              <div><span>Mirror</span> 1/v + 1/u = 1/f &nbsp;·&nbsp; f = R/2 &nbsp;·&nbsp; m = −v/u</div>
              <div><span>Lens</span> 1/v − 1/u = 1/f &nbsp;·&nbsp; m = v/u</div>
              <div className="math-note">Using positive distances for a real object and real image: 1/f = 1/u + 1/v, so the 1/u–1/v line has slope −1 and both intercepts at 1/f.</div>
            </div>
            <p className="theory-p"><b>Parallax.</b> Two things at different distances shift against each other as you move your eye. The image needle is at the image only when the tips stay together from every eye position — that is <em>no parallax</em>.</p>
            <p className="theory-p"><b>Convex mirror with a convex lens.</b> A convex mirror gives only virtual images of real objects, so a convex lens first converges the rays toward a point that becomes a virtual object for the mirror.</p>
            <p className="theory-p"><b>Lenses in contact.</b> 1/F = 1/f₁ + 1/f₂.</p>
          </Panel>
        )}

        {panel === 'predict' && (
          <Panel eyebrow="Predict" title="Guess first, then test">
            <div className="quiz">
              {QUIZ.map((item, i) => (
                <div key={i} className="quiz__q">
                  <p><span>{i + 1}.</span> {item.q}</p>
                  <div className="quiz__opts">
                    {item.options.map((o, j) => (
                      <button
                        key={j}
                        className={`${quiz[i] === j ? (j === item.correct ? 'is-right' : 'is-wrong') : ''}`}
                        onClick={() => setQuiz((q) => ({ ...q, [i]: j }))}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                  {quiz[i] != null && <p className={`quiz__why ${quiz[i] === item.correct ? 'ok' : ''}`}>{quiz[i] === item.correct ? '✓ ' : '✗ '}{item.why}</p>}
                </div>
              ))}
            </div>
          </Panel>
        )}

        {panel === 'exam' && (
          <Panel eyebrow="Timed exam" title="Find the unknown focal length">
            {!exam ? (
              <>
                <p className="theory-p">You get 10 minutes and an unknown concave mirror. Take at least five parallax-free readings, enter u and v in the table, then submit your value of f.</p>
                <ActionButton onClick={startExam}>Start 10-minute exam →</ActionButton>
              </>
            ) : (
              <div className="exam">
                <div className="exam__head">
                  <strong className={exam.active ? '' : 'is-done'}>{exam.active ? `⏱ ${mmss(exam.seconds)} remaining` : 'Time up / submitted'}</strong>
                  <span>At least 5 readings: {readings.length} ✓</span>
                </div>
                <p className="theory-p"><b>Task.</b> Find the focal length of the unknown concave mirror on the bench. Take five parallax-free readings, record u and v, use the 1/u–1/v graph, then type f below.</p>
                <div className="exam__answer">
                  <label>f (cm)</label>
                  <input value={exam.answer} onChange={(e) => setExam({ ...exam, answer: e.target.value })} inputMode="decimal" placeholder="e.g. 15" disabled={exam.submitted} />
                  <ActionButton onClick={() => setExam({ ...exam, submitted: true, active: false })} disabled={exam.submitted || readings.length < 5 || !exam.answer.trim()}>
                    {readings.length < 5 ? `Need ${5 - readings.length} more readings` : 'Submit'}
                  </ActionButton>
                  <ActionButton variant="ghost" onClick={() => setExam(null)}>End exam</ActionButton>
                </div>
                {exam.submitted && (
                  <div className="exam__result">
                    <strong>Actual f = {exam.f} cm</strong>
                    <span>Your answer: {exam.answer || '—'} cm · readings: {readings.length}</span>
                    <span className={Math.abs(Number(exam.answer) - exam.f) < 1.5 ? 'ok' : ''}>
                      {Math.abs(Number(exam.answer) - exam.f) < 1.5 ? '✓ Within tolerance' : '✗ Outside ±1.5 cm — recheck your graph'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </Panel>
        )}
      </div>
    </div>
  )
}

function ScaleInset({ pos }) {
  return (
    <div className="inset inset--scale">
      <span className="inset__title">Scale at the image needle</span>
      <Canvas2D className="inset__canvas" draw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        const lo = Math.max(0, Math.floor(pos) - 5)
        const hi = Math.min(100, lo + 10)
        const x = (v) => ((v - lo) / (hi - lo)) * w
        ctx.fillStyle = '#eef1f5'
        ctx.fillRect(0, 22, w, 44)
        ctx.strokeStyle = '#1b2330'
        ctx.fillStyle = '#1b2330'
        ctx.lineWidth = 1.5
        ctx.font = '10px monospace'
        ctx.textAlign = 'center'
        for (let cm = Math.ceil(lo); cm <= hi; cm++) {
          const px = x(cm)
          ctx.beginPath()
          ctx.moveTo(px, 22)
          ctx.lineTo(px, cm % 5 === 0 ? 52 : 40)
          ctx.stroke()
          if (cm % 2 === 0) ctx.fillText(String(cm), px, 78)
        }
        const mx = x(pos)
        ctx.fillStyle = '#ff9f43'
        ctx.beginPath()
        ctx.moveTo(mx, 20)
        ctx.lineTo(mx - 7, 8)
        ctx.lineTo(mx + 7, 8)
        ctx.closePath()
        ctx.fill()
        ctx.fillRect(mx - 1, 20, 2, 46)
        ctx.fillStyle = '#ffc069'
        ctx.font = 'bold 13px monospace'
        ctx.fillText(`${pos.toFixed(1)} cm`, w / 2, h - 4)
      }} />
    </div>
  )
}

function EyeInset({ eyeOffset, setEyeOffset, needleX, imageX, parallax }) {
  const drag = useRef(false)
  return (
    <div className="inset inset--eye">
      <span className="inset__title">Eye view · drag to move your eye</span>
      <Canvas2D
        className="inset__canvas"
        onPointer={(phase, p) => {
          if (phase === 'down') drag.current = true
          if (phase === 'move' && drag.current) setEyeOffset((v) => Math.max(-16, Math.min(16, v + (p.dx || 0) / 3)))
          if (phase === 'up') drag.current = false
        }}
        draw={(ctx, w, h) => {
          ctx.clearRect(0, 0, w, h)
          const cx = w / 2
          const cy = h / 2 + 8
          const r = Math.min(w, h) / 2 - 8
          const eyeX = needleX + 24
          const dN = Math.max(6, Math.abs(eyeX - needleX))
          const dI = Math.max(6, Math.abs(eyeX - imageX))
          const shN = (eyeOffset / dN) * 34
          const shI = (eyeOffset / dI) * 34
          ctx.save()
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.clip()
          const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r)
          g.addColorStop(0, '#2b3340')
          g.addColorStop(1, '#0c1119')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, w, h)
          // image (real or virtual) — white/blue
          ctx.strokeStyle = '#9fd8ff'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(cx + shI, cy - 44)
          ctx.lineTo(cx + shI, cy + 16)
          ctx.stroke()
          ctx.fillStyle = '#d8f0ff'
          ctx.beginPath()
          ctx.arc(cx + shI, cy - 46, 4, 0, Math.PI * 2)
          ctx.fill()
          // image needle — amber/red
          ctx.strokeStyle = '#ffc069'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(cx + shN, cy - 44)
          ctx.lineTo(cx + shN, cy + 30)
          ctx.stroke()
          ctx.fillStyle = '#ff5b5b'
          ctx.fillRect(cx + shN - 6, cy + 24, 12, 8)
          ctx.restore()
          ctx.strokeStyle = '#41506a'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
          ctx.stroke()
          if (parallax < 0.6) {
            ctx.fillStyle = '#a8ec6b'
            ctx.font = 'bold 12px monospace'
            ctx.textAlign = 'center'
            ctx.fillText('NO PARALLAX', cx, h - 4)
          }
        }}
      />
    </div>
  )
}

function ObservationsTable({ readings, fit, meanF }) {
  if (!readings.length) return <div className="empty-table">No readings yet — drag the image needle to remove parallax, then press <b>Record reading</b>.</div>
  return (
    <div className="obs">
      <table className="data-table">
        <thead><tr><th>#</th><th>u (cm)</th><th>v (cm)</th><th>1/u</th><th>1/v</th><th>f (cm)</th></tr></thead>
        <tbody>
          {readings.slice(-8).map((r, i) => (
            <tr key={i}><td>{i + 1}</td><td>{r.u.toFixed(1)}</td><td>{r.v.toFixed(1)}</td><td>{r.iu.toFixed(4)}</td><td>{r.iv.toFixed(4)}</td><td>{r.f.toFixed(1)}</td></tr>
          ))}
        </tbody>
      </table>
      {readings.length >= 2 && (
        <div className="obs__fit">
          <span>mean f = <b>{meanF.toFixed(2)} cm</b></span>
          <span>graph f = <b>{fit?.f ? fit.f.toFixed(2) + ' cm' : '—'}</b></span>
          <span>slope = <b>{fit ? fit.m.toFixed(2) : '—'}</b> (expect −1)</span>
        </div>
      )}
    </div>
  )
}

function Graph({ readings, fit }) {
  return (
    <div className="graph-wrap">
      <span className="graph-label">1/v vs 1/u</span>
      <Canvas2D className="graph" draw={(ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        const pad = 26
        const max = Math.max(0.09, ...readings.flatMap((r) => [r.iu, r.iv])) * 1.15
        const X = (v) => pad + (v / max) * (w - pad - 10)
        const Y = (v) => h - pad - (v / max) * (h - pad - 10)
        ctx.strokeStyle = '#263349'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(pad, 8); ctx.lineTo(pad, h - pad); ctx.lineTo(w - 8, h - pad)
        ctx.stroke()
        ctx.fillStyle = '#5c6a7f'
        ctx.font = '9px monospace'
        ctx.fillText('1/u', w - 24, h - 8)
        ctx.fillText('1/v', 4, 14)
        if (fit && max > 0) {
          ctx.strokeStyle = '#a8ec6b'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(X(0), Y(fit.c))
          ctx.lineTo(X(max), Y(fit.m * max + fit.c))
          ctx.stroke()
        }
        for (const r of readings) {
          ctx.fillStyle = '#ffc069'
          ctx.beginPath()
          ctx.arc(X(r.iu), Y(r.iv), 3.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }} />
    </div>
  )
}
