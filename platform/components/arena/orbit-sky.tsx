'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useI18n } from '@/components/i18n/provider'

const TAU = Math.PI * 2
const stars = Array.from({ length: 270 }, () => ({
  x: Math.random(),
  y: Math.random(),
  phase: Math.random() * TAU,
}))

// Ripple the latitudes of a sphere, then rotate the same point cloud each frame.
function makeGlobe(rows: number) {
  const points = []
  for (let row = 1; row < rows; row++) {
    const lat = (row / rows - 0.5) * Math.PI
    const count = Math.round(rows * 2.5 * Math.cos(lat))
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) / 2) / count) * TAU
      const b = lat + Math.cos(lat) * (0.16 * Math.sin(2 * a + 3 * lat) + 0.07 * Math.cos(3 * a - 5 * lat))
      points.push({ x: Math.cos(b) * Math.cos(a), y: Math.sin(b), z: Math.cos(b) * Math.sin(a) })
    }
  }
  return points
}

function createSky(ctx: CanvasRenderingContext2D, dark: boolean, width: number, height: number) {
  const mobile = width < 768
  const r = mobile ? Math.min(68, width * 0.105) : Math.min(height * 0.285, width * 0.084, 115)
  const globe = makeGlobe(Math.round(r * 0.43 + 10))
  const tracks = [
    { a: mobile ? 1.7 : 2.05, b: 0.43, tilt: -0.08, speed: 0.22 },
    { a: 1.61, b: 0.61, tilt: 0.64, speed: -0.16 },
  ]
  const ink = dark ? '#8edbff' : '#0065bb'
  const bright = dark ? '#ecfbff' : '#0076cd'
  const blue = dark ? '40, 158, 255' : '14, 140, 233'

  function glow(x: number, y: number, r: number, alpha: number) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
    gradient.addColorStop(0, `rgba(${blue}, ${alpha})`)
    gradient.addColorStop(1, `rgba(${blue}, 0)`)
    ctx.fillStyle = gradient
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function spark(x: number, y: number, r: number) {
    glow(x, y, r * 6, 0.55)
    ctx.fillStyle = bright
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
    ctx.fillRect(x - r * 3, y - 0.35, r * 6, 0.7)
    ctx.fillRect(x - 0.35, y - r * 3, 0.7, r * 6)
  }

  return (time: number, dx: number, dy: number) => {
    ctx.clearRect(0, 0, width, height)
    const x = width / 2 + Math.min(width * 0.318, 368) + dx * 7
    const y = (mobile ? 49 + r : height * 0.44) + dy * 6
    glow(x, y, r * 3.4, dark ? 0.18 : 0.12)
    for (const [i, star] of stars.entries()) {
      const sx = star.x * width + dx * (i % 13)
      const sy = star.y * height + dy * (i % 13)
      const size = 0.7 + (i % 5) * 0.24
      const fade = mobile && sy > y + r ? 0.24 : Math.min(1, (star.x + 0.05) ** 2)
      ctx.globalAlpha = (0.45 + 0.31 * Math.sin(time * 0.8 + star.phase)) * fade
      if (i % 19 === 0) spark(sx, sy, size)
      else {
        ctx.fillStyle = ink
        ctx.fillRect(sx, sy, size, size)
      }
    }

    const phase = (time % 8) / 1.6
    if (phase < 1) {
      const mx = x + (1.75 - phase * 3.6) * r
      const my = y + (phase * 1.45 - 1.6) * r
      const trail = ctx.createLinearGradient(mx, my, mx + r, my - r * 0.4)
      trail.addColorStop(0, bright)
      trail.addColorStop(1, `rgba(${blue}, 0)`)
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.75
      ctx.strokeStyle = trail
      ctx.beginPath()
      ctx.moveTo(mx, my)
      ctx.lineTo(mx + r, my - r * 0.4)
      ctx.stroke()
      spark(mx, my, 1.1)
    }

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.32 + dy * 0.08)
    // Paint each orbit in two halves so the far side passes behind the globe.
    function orbits(front: boolean) {
      for (const { a, b, tilt, speed } of tracks) {
        ctx.save()
        ctx.rotate(tilt)
        ctx.globalAlpha = front ? 0.42 : 0.23
        ctx.strokeStyle = ink
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.ellipse(0, 0, a * r, b * r, 0, 0, Math.PI, !front)
        ctx.stroke()
        for (let i = 0; i < 5; i++) {
          const angle = time * speed + (i * TAU) / 5 + tilt
          if ((Math.sin(angle) >= 0) !== front) continue
          ctx.globalAlpha = front ? 1 : 0.68
          spark(Math.cos(angle) * a * r, Math.sin(angle) * b * r, i % 3 === 0 ? 2.3 : 1.15)
        }
        ctx.restore()
      }
    }
    orbits(false)
    ctx.globalAlpha = 1
    const sphere = ctx.createRadialGradient(-r * 0.18, -r * 0.25, 0, 0, 0, r)
    sphere.addColorStop(0, dark ? '#071124' : '#f9fdff')
    sphere.addColorStop(0.84, dark ? '#0a2547' : '#e1f3ff')
    sphere.addColorStop(1, dark ? '#134978' : '#b8e5ff')
    ctx.fillStyle = sphere
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.fill()
    const angle = time * 0.11 + dx * 0.32
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    ctx.fillStyle = ink
    for (const p of globe) {
      const depth = p.z * cos - p.x * sin
      const size = 0.72 + (depth + 1) * 0.48
      ctx.globalAlpha = depth < 0 ? 0.13 : 0.35 + 0.57 * depth
      ctx.fillRect((p.x * cos + p.z * sin) * r, p.y * r, size, size)
    }
    orbits(true)
    ctx.restore()
    ctx.globalAlpha = 1
  }
}

export function OrbitSky() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { resolvedTheme } = useTheme()
  const { t } = useI18n()
  const [paused, setPaused] = useState(false)
  const motion = useRef({ time: 0, x: 0, y: 0 })

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || !resolvedTheme) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const scene = motion.current
    let draw: ReturnType<typeof createSky> | undefined
    let frame = 0
    let last = 0
    let targetX = 0
    let targetY = 0
    let visible = false

    function tick(now: number) {
      if (draw && now - last >= 32) {
        scene.time += Math.min((now - last) / 1000, 0.06)
        last = now
        scene.x += (targetX - scene.x) * 0.07
        scene.y += (targetY - scene.y) * 0.07
        draw(scene.time, scene.x, scene.y)
      }
      frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (visible && !reduced.matches && !paused) frame = requestAnimationFrame(tick)
    }
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      const scale = Math.min(devicePixelRatio, 2)
      el.width = Math.round(width * scale)
      el.height = Math.round(height * scale)
      ctx.scale(scale, scale)
      draw = createSky(ctx, resolvedTheme === 'dark', width, height)
      draw(scene.time, scene.x, scene.y)
    })
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const rect = el.getBoundingClientRect()
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1
      targetY = ((e.clientY - rect.top) / rect.height) * 2 - 1
    }
    const leave = () => {
      targetX = targetY = 0
    }
    const section = el.closest('section')
    section?.addEventListener('pointermove', move)
    section?.addEventListener('pointerleave', leave)
    reduced.addEventListener('change', sync)
    resize.observe(el)
    visibility.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      section?.removeEventListener('pointermove', move)
      section?.removeEventListener('pointerleave', leave)
      reduced.removeEventListener('change', sync)
      resize.disconnect()
      visibility.disconnect()
    }
  }, [paused, resolvedTheme])

  const label = paused ? t('播放背景动效') : t('暂停背景动效')
  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-full w-[100cqw] -translate-x-1/2 [mask-image:linear-gradient(transparent,black_18%_80%,transparent)]"
      />
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={() => setPaused((value) => !value)}
        className="ml-auto grid size-9 shrink-0 place-items-center rounded-full border border-border bg-panel/60 text-text-dim backdrop-blur-md transition-colors hover:border-border-strong hover:text-text motion-reduce:hidden"
      >
        {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
      </button>
    </>
  )
}
