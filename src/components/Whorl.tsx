import { memo, useMemo } from 'react'

// A thumbprint, drawn as ridges. The same rings read as sound spreading from a voice,
// which is the whole idea: the thumbprint that signed for her becomes her voice.

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function whorlPaths(rings: number, seed = 7): string[] {
  const rand = rng(seed)
  const paths: string[] = []
  for (let i = 0; i < rings; i++) {
    const t = (i + 1) / rings
    const rx = 4 + t * 44
    const ry = rx * (0.74 + 0.08 * t)
    // The core drifts a little, like a real whorl.
    const cx = 50 + (1 - t) * 3
    const cy = 50 - (1 - t) * 4
    // Each ridge breaks once, at a different place.
    const gapAt = rand() * Math.PI * 2
    const gap = 0.22 + rand() * 0.3
    const pts: string[] = []
    const steps = 72
    for (let k = 0; k <= steps; k++) {
      const a = gapAt + gap / 2 + (k / steps) * (Math.PI * 2 - gap)
      const wobble = 1 + Math.sin(a * 3 + i) * 0.018 + (rand() - 0.5) * 0.006
      const x = cx + Math.cos(a) * rx * wobble
      const y = cy + Math.sin(a) * ry * wobble
      pts.push(`${k ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`)
    }
    paths.push(pts.join(''))
  }
  return paths
}

interface Props {
  rings?: number
  strokeWidth?: number
  live?: boolean
  className?: string
  seed?: number
}

export const Whorl = memo(function Whorl({ rings = 14, strokeWidth = 1.4, live = false, className = '', seed }: Props) {
  const paths = useMemo(() => whorlPaths(rings, seed), [rings, seed])
  return (
    <svg viewBox="0 0 100 100" className={`whorl ${live ? 'is-live' : ''} ${className}`} aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} strokeWidth={strokeWidth} style={live ? { animationDelay: `${i * 70}ms` } : undefined} />
      ))}
    </svg>
  )
})

export function Mark({ className = '' }: { className?: string }) {
  return <Whorl rings={6} strokeWidth={5} className={className} seed={3} />
}
