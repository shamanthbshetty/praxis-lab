import { useEffect, useRef } from 'react'

/** Lightweight DPR-aware 2D canvas with an rAF draw loop and pointer deltas. */
export default function Canvas2D({ draw, onPointer, className = '', ariaLabel }) {
  const ref = useRef(null)
  const drawRef = useRef(draw)
  const ptrRef = useRef(onPointer)
  const last = useRef(null)
  drawRef.current = draw
  ptrRef.current = onPointer

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const r = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.round(r.width * dpr))
      const h = Math.max(1, Math.round(r.height * dpr))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    const loop = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      ctx.clearRect(0, 0, w, h)
      drawRef.current?.(ctx, w, h)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const info = (e) => {
      const r = canvas.getBoundingClientRect()
      const x = e.clientX - r.left
      const dx = last.current == null ? 0 : x - last.current
      last.current = x
      return { x, y: e.clientY - r.top, w: r.width, h: r.height, dx, ev: e }
    }
    const down = (e) => { canvas.setPointerCapture?.(e.pointerId); last.current = null; ptrRef.current?.('down', info(e)) }
    const move = (e) => ptrRef.current?.('move', info(e))
    const up = (e) => { ptrRef.current?.('up', info(e)); last.current = null }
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

  return <canvas ref={ref} className={className} aria-label={ariaLabel} role="img" />
}
