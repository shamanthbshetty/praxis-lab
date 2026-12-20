import { useEffect, useRef } from 'react'

/**
 * A DPR-aware canvas that runs a single requestAnimationFrame loop.
 * The draw callback is stored in a ref so animation never re-renders React.
 */
export default function SimCanvas({ draw, onPointer, className = '', ariaLabel }) {
  const canvasRef = useRef(null)
  const drawRef = useRef(draw)
  const pointerRef = useRef(onPointer)
  drawRef.current = draw
  pointerRef.current = onPointer

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()
    const start = last

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const r = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.round(r.width * dpr))
      const h = Math.max(1, Math.round(r.height * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      ctx.clearRect(0, 0, w, h)
      drawRef.current?.(ctx, w, h, (now - start) / 1000, dt)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const pos = (e) => {
      const r = canvas.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height, ev: e }
    }
    const down = (e) => {
      canvas.setPointerCapture?.(e.pointerId)
      pointerRef.current?.('down', pos(e))
    }
    const move = (e) => pointerRef.current?.('move', pos(e))
    const up = (e) => pointerRef.current?.('up', pos(e))

    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    }
  }, [])

  return <canvas ref={canvasRef} className={`sim-canvas ${className}`} aria-label={ariaLabel} role="img" />
}
