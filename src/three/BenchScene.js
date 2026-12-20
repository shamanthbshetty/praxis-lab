import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export const AXIS_Y = 8
export const TIP_Y = 16
export const cmToX = (cm) => cm - 50

const COL = {
  lime: 0xa8ec6b,
  amber: 0xffc069,
  blue: 0x7fc5ff,
  ink: 0x111722,
  metal: 0x7d8b9e,
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.25, ...opts })
}

function rulerTexture() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 96
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#e9edf2'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.strokeStyle = '#1c2430'
  ctx.fillStyle = '#1c2430'
  ctx.lineWidth = 2
  ctx.font = 'bold 30px monospace'
  ctx.textAlign = 'center'
  for (let cm = 0; cm <= 100; cm++) {
    const x = (cm / 100) * c.width
    const major = cm % 10 === 0
    const mid = cm % 5 === 0
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, major ? 46 : mid ? 32 : 18)
    ctx.stroke()
    if (major) ctx.fillText(String(cm), x, 78)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * A 3D optical bench. Owns its renderer, scene and animation loop.
 * React only feeds it state through update() and receives drag callbacks.
 */
export class BenchScene {
  constructor(container, { onDrag, onOrbit } = {}) {
    this.container = container
    this.onDrag = onDrag
    this.onOrbit = onOrbit
    this.drag = null
    this.theme = 'space'
    this.disposed = false

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x05070c)
    this.scene.fog = new THREE.FogExp2(0x05070c, 0.0022)

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000)
    this.camera.position.set(58, 46, 96)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    container.appendChild(this.renderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.set(0, 8, 0)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.minDistance = 45
    this.controls.maxDistance = 240
    this.controls.maxPolarAngle = Math.PI * 0.49
    this.controls.addEventListener('start', () => this.onOrbit?.())

    // lights
    this.ambient = new THREE.AmbientLight(0xbfd4ff, 0.55)
    this.scene.add(this.ambient)
    this.key = new THREE.DirectionalLight(0xfff1d8, 2.1)
    this.key.position.set(40, 90, 60)
    this.scene.add(this.key)
    this.rim = new THREE.DirectionalLight(0x7fc5ff, 1.1)
    this.rim.position.set(-60, 30, -50)
    this.scene.add(this.rim)

    this.stars = this.makeStars()
    this.scene.add(this.stars)

    this.buildTable()
    this.buildUprights()
    this.rayGroup = new THREE.Group()
    this.scene.add(this.rayGroup)

    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2)
    this.tmp = new THREE.Vector3()

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.resize()

    const el = this.renderer.domElement
    this._down = (e) => this.pointerDown(e)
    this._move = (e) => this.pointerMove(e)
    this._up = () => this.pointerUp()
    el.addEventListener('pointerdown', this._down)
    el.addEventListener('pointermove', this._move)
    window.addEventListener('pointerup', this._up)

    this._loop = () => {
      if (this.disposed) return
      this.raf = requestAnimationFrame(this._loop)
      this.controls.update()
      if (this.flame) this.flame.scale.setScalar(1 + Math.sin(performance.now() * 0.012) * 0.08)
      this.renderer.render(this.scene, this.camera)
    }
    this.raf = requestAnimationFrame(this._loop)
  }

  makeStars() {
    const n = 420
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const r = 260 + Math.random() * 180
      const th = Math.random() * Math.PI * 2
      const ph = Math.acos(2 * Math.random() - 1)
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th)
      pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.7 + 10
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fb4d8, size: 1.2, sizeAttenuation: true, transparent: true, opacity: 0.7 }))
  }

  buildTable() {
    // bench top
    const table = new THREE.Mesh(new THREE.BoxGeometry(168, 5, 78), mat(0x4a382c, { roughness: 0.9, metalness: 0.05 }))
    table.position.set(0, -4.5, 0)
    this.scene.add(table)
    this.table = table

    // rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(116, 2.6, 7), mat(0x202834, { roughness: 0.4, metalness: 0.7 }))
    rail.position.set(0, 0.2, 0)
    this.scene.add(rail)

    // ruler face
    const ruler = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 3.2),
      new THREE.MeshBasicMaterial({ map: rulerTexture(), side: THREE.DoubleSide }),
    )
    ruler.position.set(0, 0.3, 3.56)
    this.scene.add(ruler)

    // rail end feet
    for (const x of [-52, 52]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(9, 3, 12), mat(0x18202b, { metalness: 0.6 }))
      foot.position.set(x, -3, 0)
      this.scene.add(foot)
    }
  }

  makeUpright(kind, color) {
    const g = new THREE.Group()
    const base = new THREE.Mesh(new THREE.BoxGeometry(7, 2.4, 9), mat(COL.ink, { metalness: 0.5 }))
    base.position.y = 2.6
    g.add(base)
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 13, 10), mat(COL.metal, { metalness: 0.8, roughness: 0.25 }))
    rod.position.y = 9
    g.add(rod)

    let top
    if (kind === 'needle') {
      top = new THREE.Group()
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5, 8), mat(0xc9d3e0, { metalness: 0.7 }))
      body.position.y = 16
      top.add(body)
      const tipMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.3 })
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), tipMat)
      tip.position.y = 18.7
      top.add(tip)
      const glow = new THREE.PointLight(color, 0.7, 14)
      glow.position.y = 18.7
      top.add(glow)
      g.add(top)
    } else if (kind === 'meshbox') {
      top = new THREE.Group()
      const glowMat = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffa93c, emissiveIntensity: 1.8, wireframe: true })
      const shell = new THREE.Mesh(new THREE.BoxGeometry(7, 7, 7), glowMat)
      shell.position.y = 15
      top.add(shell)
      const inner = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 3.6, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xa8ec6b, emissive: 0x8ee14f, emissiveIntensity: 1.5, wireframe: true }),
      )
      inner.position.y = 15
      top.add(inner)
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(6.6, 6.6, 6.6),
        new THREE.MeshBasicMaterial({ color: 0xffc069, transparent: true, opacity: 0.09 }),
      )
      core.position.y = 15
      top.add(core)
      const lamp = new THREE.PointLight(0xffb45c, 3, 34)
      lamp.position.y = 15
      top.add(lamp)
      g.add(top)
    } else if (kind === 'lens') {
      top = this.makeLens(color)
      top.position.y = AXIS_Y
      g.add(top)
    } else if (kind === 'mirror') {
      top = this.makeMirror(color)
      top.position.y = AXIS_Y
      g.add(top)
    } else if (kind === 'candle') {
      top = new THREE.Group()
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 7, 12), mat(0xf1e7d2))
      wax.position.y = 12
      top.add(wax)
      this.flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 2.6, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9a3c, emissiveIntensity: 2.2 }),
      )
      this.flame.position.y = 17
      top.add(this.flame)
      const fl = new THREE.PointLight(0xffb45c, 2.2, 26)
      fl.position.y = 17
      top.add(fl)
      g.add(top)
    } else if (kind === 'screen') {
      top = new THREE.Group()
      const card = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), mat(0xf2f0e8, { roughness: 0.95, side: THREE.DoubleSide, emissive: 0x2a2418 }))
      card.rotation.y = Math.PI / 2
      card.position.y = AXIS_Y
      top.add(card)
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 16, 16), mat(0x384454, { metalness: 0.5 }))
      frame.position.set(-0.4, AXIS_Y, 0)
      top.add(frame)
      g.add(top)
    }

    // invisible hit target for dragging
    const hit = new THREE.Mesh(new THREE.BoxGeometry(9, 22, 11), new THREE.MeshBasicMaterial({ visible: false }))
    hit.position.y = 10
    hit.userData.upright = g
    g.add(hit)
    g.userData.hit = hit
    g.userData.top = top
    g.userData.kind = kind
    this.scene.add(g)
    return g
  }

  makeLens(color) {
    const convex = this.lensConvex !== false
    const shape = new THREE.Shape()
    const half = 6.5
    const thick = 2.6
    const profile = (y) => 0.25 + thick * (convex ? 1 - (y / half) ** 2 : (y / half) ** 2)
    shape.moveTo(profile(-half), -half)
    for (let i = 1; i <= 20; i++) {
      const y = -half + (i / 20) * 2 * half
      shape.lineTo(profile(y), y)
    }
    for (let i = 20; i >= 0; i--) {
      const y = -half + (i / 20) * 2 * half
      shape.lineTo(-profile(y), y)
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2, curveSegments: 6 })
    geo.translate(0, 0, -0.8)
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      color, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0,
      side: THREE.DoubleSide, depthWrite: false, clearcoat: 1,
    }))
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.28, 8, 32), mat(0x394657, { metalness: 0.7 }))
    ring.rotation.y = Math.PI / 2
    const grp = new THREE.Group()
    grp.add(mesh, ring)
    return grp
  }

  makeMirror(color) {
    const geo = new THREE.SphereGeometry(11, 32, 16, 0, Math.PI * 2, 0, 0.52)
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0xdfe8f5, metalness: 1, roughness: 0.08, side: THREE.DoubleSide,
    }))
    const back = new THREE.Mesh(new THREE.SphereGeometry(11.4, 32, 16, 0, Math.PI * 2, 0, 0.52), mat(0x27313f, { metalness: 0.5, side: THREE.DoubleSide }))
    const grp = new THREE.Group()
    grp.add(mesh, back)
    grp.userData.mirrorMeshes = [mesh, back]
    // default concave facing the object (-X): rotate +Z by +90deg maps pole +Y to -X
    grp.rotation.z = Math.PI / 2
    void color
    return grp
  }

  buildUprights() {
    this.uprights = {
      object: this.makeUpright('needle', COL.amber),
      meshbox: this.makeUpright('meshbox', COL.amber),
      optic: this.makeUpright('lens', COL.blue),
      image: this.makeUpright('needle', COL.lime),
      candle: this.makeUpright('candle', COL.amber),
      screen: this.makeUpright('screen', COL.blue),
    }
    this.hitTargets = Object.entries(this.uprights).map(([name, g]) => g.userData.hit)
    for (const [name, g] of Object.entries(this.uprights)) g.userData.name = name
    this.uprights.candle.visible = false
    this.uprights.screen.visible = false
    this.uprights.meshbox.visible = false

    // projected image shown on the screen when a real image is in focus
    this.screenImage = new THREE.Group()
    this.scene.add(this.screenImage)

    // index rod used for the index-correction reading
    this.indexRod = new THREE.Group()
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xa8ec6b, emissive: 0x6fbf38, emissiveIntensity: 0.9 })
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 13, 10), rodMat)
    rod.position.y = 9
    this.indexRod.add(rod)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), rodMat)
    tip.position.y = 15.8
    this.indexRod.add(tip)
    const base = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 8), mat(0x243027, { metalness: 0.5 }))
    base.position.y = 2.6
    this.indexRod.add(base)
    this.indexRod.visible = false
    this.scene.add(this.indexRod)
  }

  setIndexRod({ visible, x }) {
    this.indexRod.visible = !!visible
    if (visible) this.indexRod.position.x = cmToX(x)
  }

  setObject(kind) {
    // 'needle' | 'meshbox' — the image needle is only used with the needle method
    this.uprights.object.visible = kind === 'needle'
    this.uprights.meshbox.visible = kind === 'meshbox'
    this.uprights.image.visible = kind === 'needle'
  }

  updateScreenImage({ visible, x, scale = 1, kind = 'meshbox', inverted = true, sharpness = 1 }) {
    while (this.screenImage.children.length) {
      const c = this.screenImage.children[0]
      this.screenImage.remove(c)
      c.traverse((o) => {
        o.geometry?.dispose?.()
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose())
        else o.material?.dispose?.()
      })
    }
    this.screenImage.visible = !!visible
    if (!visible) return
    const size = THREE.MathUtils.clamp(Math.abs(scale), 0.16, 1.6)
    const opacity = THREE.MathUtils.clamp(sharpness, 0.18, 1)
    const mat = new THREE.MeshBasicMaterial({ color: 0xa8ec6b, wireframe: kind === 'meshbox', transparent: opacity < 1, opacity })
    let obj
    if (kind === 'meshbox') {
      obj = new THREE.Mesh(new THREE.BoxGeometry(7 * size, 7 * size, 0.6), mat)
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.75 * size, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc069, transparent: opacity < 1, opacity }))
      marker.position.set(-2.2 * size, 2.2 * size, 0.4)
      obj.add(marker)
    } else {
      const h = 8 * size
      obj = new THREE.Mesh(new THREE.ConeGeometry(0.8 * size, h, 12), mat)
      obj.rotation.z = inverted ? 0 : Math.PI
    }
    if (inverted) obj.rotation.z = Math.PI
    this.screenImage.add(obj)
    // Camera and the screen's white side face +X; put the projection on that face.
    this.screenImage.position.set(cmToX(x) + 0.9, AXIS_Y, 0)
    this.screenImage.rotation.y = Math.PI / 2
  }

  setOptic(kind, convex) {
    const g = this.uprights.optic
    // keep base+rod, replace top and dispose old GPU resources
    if (g.userData.top) {
      g.remove(g.userData.top)
      g.userData.top.traverse((o) => {
        o.geometry?.dispose?.()
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose())
        else o.material?.dispose?.()
      })
    }
    this.lensConvex = convex
    let top
    if (kind === 'lens') top = this.makeLens(COL.blue)
    else top = this.makeMirror(COL.blue)
    top.position.y = AXIS_Y
    if (kind === 'mirror') {
      // concave mirror faces the object (-X); convex mirror faces +X
      top.rotation.z = convex ? Math.PI / 2 : -Math.PI / 2
    }
    g.add(top)
    g.userData.top = top
  }

  setVisible(name, visible) {
    if (this.uprights[name]) this.uprights[name].visible = visible
  }

  setTheme(theme) {
    this.theme = theme
    const space = theme === 'space'
    this.scene.background = new THREE.Color(space ? 0x05070c : 0xc9d6e6)
    this.scene.fog.color.set(space ? 0x05070c : 0xc9d6e6)
    this.stars.visible = space
    this.ambient.intensity = space ? 0.55 : 1.25
    this.key.intensity = space ? 2.1 : 2.6
    this.table.material.color.set(space ? 0x4a382c : 0x8a6a4c)
  }

  setPositions(p) {
    for (const name of ['object', 'meshbox', 'optic', 'image', 'candle', 'screen']) {
      if (p[name] != null && this.uprights[name]) this.uprights[name].position.x = cmToX(p[name])
    }
  }

  clearRays() {
    while (this.rayGroup.children.length) {
      const c = this.rayGroup.children[0]
      this.rayGroup.remove(c)
      c.geometry?.dispose()
      c.material?.dispose()
    }
  }

  addRay(points, color, dashed = false) {
    const geo = new THREE.BufferGeometry().setFromPoints(points.map(([x, y, z = 0]) => new THREE.Vector3(cmToX(x), y, z)))
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 })
    const line = new THREE.Line(geo, m)
    if (dashed) {
      const dm = new THREE.LineDashedMaterial({ color, dashSize: 1.6, gapSize: 1.2, transparent: true, opacity: 0.6 })
      line.material = dm
      line.computeLineDistances()
      m.dispose()
    }
    this.rayGroup.add(line)
  }

  updateRays(info) {
    this.clearRays()
    if (!info || !info.show) return
    const { xo, xl, xi, f, mirror, real, mag } = info
    const tipY = TIP_Y
    const imgTip = AXIS_Y - mag * (tipY - AXIS_Y)

    // ray 1: parallel to axis, then through focus/image
    this.addRay([[xo, tipY], [xl, tipY]], COL.blue)
    const end = real ? [xi, imgTip] : [xl + (mirror ? -1 : 1) * 34, AXIS_Y - ((tipY - AXIS_Y) * 34) / Math.abs(f || 15)]
    this.addRay([[xl, tipY], end], COL.blue, !real)

    // ray 2: through optical centre, undeviated
    this.addRay([[xo, tipY], [xl, AXIS_Y]], COL.amber)
    this.addRay([[xl, AXIS_Y], [xi, imgTip]], COL.amber, !real)

    // ray 3: toward focus, emerges parallel
    const fpt = xl - (mirror ? -1 : 1) * Math.abs(f)
    if (Math.abs(xo - fpt) > 0.5) {
      const yAtLens = tipY + (AXIS_Y - tipY) * ((xl - xo) / (fpt - xo))
      this.addRay([[xo, tipY], [xl, yAtLens]], COL.lime)
      this.addRay([[xl, yAtLens], [real ? xi : xl + (mirror ? -1 : 1) * 34, yAtLens]], COL.lime, !real)
    }
  }

  setRayVisible(v) { this.rayGroup.visible = v }

  pointerNDC(e) {
    const r = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  }

  pointerDown(e) {
    this.pointerNDC(e)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObjects(this.hitTargets.filter((h) => h.parent?.visible), false)
    if (hits.length) {
      this.drag = hits[0].object.userData.upright.userData.name
      this.controls.enabled = false
      this.renderer.domElement.style.cursor = 'grabbing'
      e.preventDefault()
    }
  }

  pointerMove(e) {
    if (!this.drag) {
      this.pointerNDC(e)
      this.raycaster.setFromCamera(this.pointer, this.camera)
      const hits = this.raycaster.intersectObjects(this.hitTargets.filter((h) => h.parent?.visible), false)
      this.renderer.domElement.style.cursor = hits.length ? 'grab' : 'default'
      return
    }
    this.pointerNDC(e)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    if (this.raycaster.ray.intersectPlane(this.plane, this.tmp)) {
      const cm = Math.round(Math.max(0, Math.min(100, this.tmp.x + 50)) * 10) / 10
      this.onDrag?.(this.drag, cm)
    }
  }

  pointerUp() {
    if (this.drag) {
      this.drag = null
      this.controls.enabled = true
      this.renderer.domElement.style.cursor = 'default'
    }
  }

  resize() {
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.resizeObserver.disconnect()
    const el = this.renderer.domElement
    el.removeEventListener('pointerdown', this._down)
    el.removeEventListener('pointermove', this._move)
    window.removeEventListener('pointerup', this._up)
    this.controls.dispose()
    this.scene.traverse((o) => {
      o.geometry?.dispose?.()
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose())
      else o.material?.dispose?.()
    })
    this.renderer.dispose()
    el.remove()
  }
}
