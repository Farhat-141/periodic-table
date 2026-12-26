export const L = 'spdf'
const ORDER = '1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p'.split(' ')
export function aufbau(z: number) {
  const out: [string, number][] = []
  for (const o of ORDER) {
    if (z <= 0) break
    const n = Math.min(z, 4 * L.indexOf(o[1]) + 2)
    out.push([o, n]); z -= n
  }
  return out
}
// Elements whose measured ground state differs from the filling rule: [from, to, electrons]
const EXC: Record<number, [string, string, number]> = {}
const add = (zs: number[], from: string, to: string, k = 1) => zs.forEach(z => (EXC[z] = [from, to, k]))
add([24, 29], '4s', '3d'); add([41, 42, 44, 45, 47], '5s', '4d'); add([46], '5s', '4d', 2)
add([57, 58, 64], '4f', '5d'); add([78, 79], '6s', '5d'); add([89, 91, 92, 93, 96], '5f', '6d')
add([90], '5f', '6d', 2); add([103], '6d', '7p')
export function config(z: number) {
  const m = new Map(aufbau(z))
  const e = EXC[z]
  if (e) { m.set(e[0], m.get(e[0])! - e[2]); m.set(e[1], (m.get(e[1]) ?? 0) + e[2]) }
  return [...m].filter(([, n]) => n > 0).sort((a, b) => +a[0][0] - +b[0][0] || L.indexOf(a[0][1]) - L.indexOf(b[0][1]))
}
export const block = (z: number) => aufbau(z).at(-1)![0][1]

type F = (x: number, y: number, z: number) => number
export const ORBITALS: [string, F][][] = [
  [['s', () => 1]],
  [['pz', (_x, _y, z) => z], ['px', x => x], ['py', (_x, y) => y]],
  [['dz²', (_x, _y, z) => 3 * z * z - 1], ['dxz', (x, _y, z) => x * z], ['dyz', (_x, y, z) => y * z],
    ['dx²−y²', (x, y) => x * x - y * y], ['dxy', (x, y) => x * y]],
  [['fz³', (_x, _y, z) => z * (5 * z * z - 3)], ['fxz²', (x, _y, z) => x * (5 * z * z - 1)],
    ['fyz²', (_x, y, z) => y * (5 * z * z - 1)], ['fxyz', (x, y, z) => x * y * z],
    ['fz(x²−y²)', (x, y, z) => z * (x * x - y * y)], ['fx(x²−3y²)', (x, y) => x * (x * x - 3 * y * y)],
    ['fy(3x²−y²)', (x, y) => y * (3 * x * x - y * y)]],
]

/** Points drawn from |ψ|² of a hydrogen-like orbital. sign is the phase of ψ. */
export function sample(n: number, l: number, m: number, count = 9000) {
  const radial = (r: number) => {
    const p = (2 * r) / n, k = n - l - 1, a = 2 * l + 1
    let prev = 1, cur = k ? 1 + a - p : 1
    for (let i = 1; i < k; i++) [prev, cur] = [cur, ((2 * i + 1 + a - p) * cur - (i + a) * prev) / (i + 1)]
    return p ** l * Math.exp(-p / 2) * cur
  }
  const max = 2.5 * n * n + 10, steps = 3000, cdf: number[] = []
  let sum = 0
  for (let i = 0; i < steps; i++) { const r = ((i + 0.5) / steps) * max; sum += (r * radial(r)) ** 2; cdf.push(sum) }
  const edge = (cdf.findIndex(v => v > 0.99 * sum) / steps) * max
  const f = ORBITALS[l][m][1]
  const dir = () => {
    const z = 2 * Math.random() - 1, a = 2 * Math.PI * Math.random(), s = Math.sqrt(1 - z * z)
    return [s * Math.cos(a), s * Math.sin(a), z] as const
  }
  let peak = 0
  for (let i = 0; i < 4000; i++) peak = Math.max(peak, Math.abs(f(...dir())))
  const points: { pos: [number, number, number]; sign: number }[] = []
  while (points.length < count) {
    const d = dir(), v = f(...d)
    if (Math.random() > (v / peak) ** 2) continue
    const u = Math.random() * sum
    let lo = 0, hi = steps - 1
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid }
    const r = ((lo + Math.random()) / steps) * max, s = 5 / edge
    // z is drawn as "up"
    points.push({ pos: [d[0] * r * s, d[2] * r * s, d[1] * r * s], sign: Math.sign(v * radial(r)) })
  }
  return points
}
