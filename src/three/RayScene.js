import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const C = { lime: 0xa8ec6b, amber: 0xffc069, blue: 0x7fc5ff, text: 0xe9eff9 }

function line(points, color, dashed = false) {
  const g = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)))
  const m = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 1.4, gapSize: 1.1, transparent: true, opacity: 0.7 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 })
  const l = new THREE.Line(g, m)
  if (dashed) l.computeLineDistances()
  return l
}

/** Minimal 3D ray-optics stage: optical axis, element, object/image arrows and rays. */
export class RayScene {
  constructor(container, { onObjectDrag } = {}) {
    this.container = container
    this.onObjectDrag = onObjectDrag
    this.draggingObject = false
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x070b12)
    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 800)
    this.camera.position.set(4, 16, 82)
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    container.appendChild(this.renderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.set(0, 0, 0)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.minDistance = 18
    this.controls.maxDistance = 130

    this.scene.add(new THREE.AmbientLight(0xcfe0ff, 1.1))
    const key = new THREE.DirectionalLight(0xffffff, 1.8)
    key.position.set(20, 40, 30)
    this.scene.add(key)

    // faint floor grid
    this.grid = new THREE.GridHelper(160, 40, 0x1d2a3d, 0x141d2b)
    this.grid.position.y = -14
    this.scene.add(this.grid)

    // optical axis
    this.scene.add(line([[-70, 0, 0], [70, 0, 0]], 0x3c4d66))

    this.element = new THREE.Group()
    this.objectArrow = new THREE.Group()
    this.imageArrow = new THREE.Group()
    this.rays = new THREE.Group()
    this.scene.add(this.element, this.objectArrow, this.imageArrow, this.rays)
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
    this.dragPoint = new THREE.Vector3()

    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: 0xe8eef6, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    )
    this.screen.rotation.y = Math.PI / 2
    this.scene.add(this.screen)

    this._down = (e) => this.pointerDown(e)
    this._move = (e) => this.pointerMove(e)
    this._up = () => this.pointerUp()
    this.renderer.domElement.addEventListener('pointerdown', this._down)
    this.renderer.domElement.addEventListener('pointermove', this._move)
    window.addEventListener('pointerup', this._up)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(container)
    this.resize()
    this._loop = () => {
      if (this.disposed) return
      this.raf = requestAnimationFrame(this._loop)
      this.controls.update()
      this.renderer.render(this.scene, this.camera)
    }
    this.raf = requestAnimationFrame(this._loop)
  }

  clear(group) {
    while (group.children.length) {
      const c = group.children.pop()
      c.geometry?.dispose?.()
      if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose())
      else c.material?.dispose?.()
    }
  }

  arrow(group, x, height, color, opacity = 1) {
    this.clear(group)
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, transparent: opacity < 1, opacity })
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, Math.max(0.1, Math.abs(height)), 10), mat)
    shaft.position.set(x, height / 2, 0)
    group.add(shaft)
    const dir = Math.sign(height) || 1
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 12), mat)
    head.position.set(x, height + dir * 1.1, 0)
    head.rotation.z = dir > 0 ? 0 : Math.PI
    group.add(head)
    group.visible = Math.abs(height) > 0.05 && Number.isFinite(height)
  }

  setElement(kind, focal) {
    this.clear(this.element)
    const convex = kind === 'convexLens' || kind === 'concaveMirror'
    if (kind === 'convexLens' || kind === 'concaveLens') {
      // a 2D lens profile in the XY plane, extruded along Z: tall in Y, thin in X
      const shape = new THREE.Shape()
      const half = 12
      const thick = 2.8
      const profile = (y) => 0.28 + thick * (convex ? 1 - (y / half) ** 2 : (y / half) ** 2)
      shape.moveTo(profile(-half), -half)
      for (let i = 1; i <= 24; i++) {
        const y = -half + (i / 24) * 2 * half
        shape.lineTo(profile(y), y)
      }
      for (let i = 24; i >= 0; i--) {
        const y = -half + (i / 24) * 2 * half
        shape.lineTo(-profile(y), y)
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2, curveSegments: 8 })
      geo.translate(0, 0, -1.3)
      const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
        color: C.blue, transparent: true, opacity: 0.42, roughness: 0.05,
        side: THREE.DoubleSide, depthWrite: false, clearcoat: 1,
      }))
      this.element.add(mesh)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(12.4, 0.32, 8, 44), new THREE.MeshStandardMaterial({ color: 0x3c4a5e, metalness: 0.7 }))
      ring.rotation.y = Math.PI / 2
      this.element.add(ring)
    } else {
      const rot = convex ? Math.PI / 2 : -Math.PI / 2
      const geo = new THREE.SphereGeometry(22, 40, 20, 0, Math.PI * 2, 0, 0.42)
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe2eaf5, metalness: 1, roughness: 0.07, side: THREE.DoubleSide }))
      mesh.rotation.z = rot
      this.element.add(mesh)
      const back = new THREE.Mesh(new THREE.SphereGeometry(22.5, 40, 20, 0, Math.PI * 2, 0, 0.42), new THREE.MeshStandardMaterial({ color: 0x252f3e, metalness: 0.5, side: THREE.DoubleSide }))
      back.rotation.z = rot
      this.element.add(back)
    }
    void focal
  }

  update(o) {
    const { kind, f, u, h, showRays, screen } = o
    const mirror = kind === 'concaveMirror' || kind === 'convexMirror'
    const converging = kind === 'convexLens' || kind === 'concaveMirror'
    const fSigned = converging ? Math.abs(f) : -Math.abs(f)
    const xObj = -u
    const denom = u - fSigned
    const v = Math.abs(denom) < 0.05 ? 900 : (fSigned * u) / denom
    const xi = mirror ? -v : v
    const mag = -v / u
    const real = v > 0 && Math.abs(v) < 400

    this.setElement(kind, f)
    this.arrow(this.objectArrow, xObj, h, C.text)
    this.arrow(this.imageArrow, xi, mag * h, real ? C.lime : C.amber, real ? 1 : 0.65)

    this.screen.position.set(screen, 0, 0)
    this.screen.visible = !!screen && kind === 'screenImages'

    this.clear(this.rays)
    if (showRays) {
      const tip = h
      const imgTip = mag * h
      const outgoingSign = mirror ? -1 : 1
      const projectedY = (x) => {
        if (Math.abs(xi) < 0.001) return imgTip
        return tip + (imgTip - tip) * (x / xi)
      }
      const outgoingX = real ? xi : outgoingSign * 45
      const outgoingTipY = real ? imgTip : projectedY(outgoingX)

      // Ray parallel to the axis: refracts/reflects through the image (or its extension).
      this.rays.add(line([[xObj, tip, 0.6], [0, tip, 0.6]], C.blue))
      this.rays.add(line([[0, tip, 0.6], [outgoingX, outgoingTipY, 0.6]], C.blue))
      if (!real) this.rays.add(line([[0, tip, 0.6], [xi, imgTip, 0.6]], C.blue, true))

      // Ray through the lens centre is undeviated; at a mirror pole it reflects symmetrically.
      this.rays.add(line([[xObj, tip, 0], [0, 0, 0]], C.amber))
      if (real) this.rays.add(line([[0, 0, 0], [xi, imgTip, 0]], C.amber))
      else {
        const poleOutY = projectedY(outgoingSign * 45)
        this.rays.add(line([[0, 0, 0], [outgoingSign * 45, poleOutY, 0]], C.amber))
        this.rays.add(line([[0, 0, 0], [xi, imgTip, 0]], C.amber, true))
      }

      // Aimed through the object-side focal point, then parallel to the principal axis.
      const fpt = -fSigned
      if (Math.abs(xObj - fpt) > 0.5) {
        const yAtElement = tip + (0 - tip) * ((0 - xObj) / (fpt - xObj))
        this.rays.add(line([[xObj, tip, -0.6], [0, yAtElement, -0.6]], C.lime))
        this.rays.add(line([[0, yAtElement, -0.6], [outgoingSign * 45, yAtElement, -0.6]], C.lime))
      }
    }
    return { u, v, xi, mag, real, f: fSigned, mirror }
  }

  pointerNDC(e) {
    const r = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  }

  pointerDown(e) {
    this.pointerNDC(e)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    if (this.raycaster.intersectObjects(this.objectArrow.children, false).length) {
      this.draggingObject = true
      this.controls.enabled = false
      this.renderer.domElement.style.cursor = 'grabbing'
      e.preventDefault()
    }
  }

  pointerMove(e) {
    if (!this.draggingObject) {
      this.pointerNDC(e)
      this.raycaster.setFromCamera(this.pointer, this.camera)
      this.renderer.domElement.style.cursor = this.raycaster.intersectObjects(this.objectArrow.children, false).length ? 'grab' : 'default'
      return
    }
    this.pointerNDC(e)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragPoint)) {
      this.onObjectDrag?.(Math.max(6, Math.min(70, -this.dragPoint.x)))
    }
  }

  pointerUp() {
    if (!this.draggingObject) return
    this.draggingObject = false
    this.controls.enabled = true
    this.renderer.domElement.style.cursor = 'default'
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
    this.ro.disconnect()
    this.renderer.domElement.removeEventListener('pointerdown', this._down)
    this.renderer.domElement.removeEventListener('pointermove', this._move)
    window.removeEventListener('pointerup', this._up)
    this.controls.dispose()
    this.scene.traverse((o) => {
      o.geometry?.dispose?.()
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose())
      else o.material?.dispose?.()
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

