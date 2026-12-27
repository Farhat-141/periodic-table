import data from './extra.json'
import { elements, useStore, type Element } from './store'

export const extra = data as { en: number | null; radius: number | null; ion: number | null; mp: number | null; bp: number | null; iso: [number, number | null, string | null][] }[]
export const PROPS = { en: ['Electronegativity', 'Pauling'], radius: ['Atomic radius', 'pm'], ion: ['First ionisation energy', 'eV'] } as const
export const STATES: Record<string, string> = { Solid: '#8fa9c9', Liquid: '#5fb8a5', Gas: '#f0b070', Unknown: '#c4c4c4' }
export const TABS = ['element', 'trends', 'temperature', 'spectra', 'isotopes', 'explore', 'resources'] as const

export function state(z: number, t: number) {
  const { mp, bp } = extra[z - 1]
  if (bp !== null && t >= bp) return 'Gas'
  if (mp !== null) return t < mp ? 'Solid' : bp === null ? 'Unknown' : 'Liquid'
  if (bp === null) return 'Unknown'
  return z === 2 ? 'Liquid' : 'Solid'
}
export function heat(z: number, prop: keyof typeof PROPS) {
  const v = extra[z - 1][prop]
  if (v === null) return '#c4c4c4'
  const all = extra.map(e => e[prop]).filter(x => x !== null)
  const f = (v - Math.min(...all)) / (Math.max(...all) - Math.min(...all))
  return `hsl(215 60% ${92 - f * 50}%)`
}

export function Trends() {
  const { z, prop, set, pick } = useStore()
  const [name, unit] = PROPS[prop]
  const max = Math.max(...extra.map(e => e[prop] ?? 0))
  const v = extra[z - 1][prop]
  return (
    <div>
      <select aria-label="Property" value={prop} onChange={e => set({ prop: e.target.value as keyof typeof PROPS })}>
        {Object.entries(PROPS).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}
      </select>
      <p>{elements[z - 1].name}: <b>{v === null ? 'no data' : `${v} ${unit}`}</b></p>
      <svg viewBox="0 0 354 160" role="img" aria-label={`${name} against atomic number`} className="chart">
        {extra.map((e, i) => e[prop] !== null && (
          <rect key={i} x={i * 3} y={140 - (e[prop]! / max) * 130} width="2.4" height={(e[prop]! / max) * 130}
            className={i === z - 1 ? 'on' : ''} onClick={() => pick(i + 1)}><title>{elements[i].name}: {e[prop]}</title></rect>
        ))}
        <text x="0" y="155">1</text><text x="354" y="155" textAnchor="end">atomic number 118</text>
        <text x="0" y="9">{max} {unit}</text>
      </svg>
      <p className="note">The table is shaded by this property: darker means higher. Grey means no data.</p>
    </div>
  )
}

export function Temperature() {
  const { z, temp, set } = useStore()
  const { mp, bp } = extra[z - 1]
  const show = (k: number | null) => (k === null ? 'not listed' : `${k} K`)
  return (
    <div>
      <label>Temperature: <b>{temp} K</b> ({Math.round(temp - 273.15)} °C)
        <input type="range" min="0" max="6000" step="1" value={temp} onChange={e => set({ temp: +e.target.value })} />
      </label>
      <button onClick={() => set({ temp: 298 })}>Room temperature</button>
      <p>{elements[z - 1].name} is <b>{state(z, temp).toLowerCase()}</b>. Melting point: {show(mp)}. Boiling point: {show(bp)}.</p>
      <ul className="key">{Object.entries(STATES).map(([n, c]) =>
        <li key={n}><i style={{ background: c }} />{n}: {elements.filter((e: Element) => state(e.z, temp) === n).length}</li>)}</ul>
      <p className="note">At normal pressure. Some elements sublime or behave unusually near these points.</p>
    </div>
  )
}

// Selected strong visible and near-visible lines, wavelengths in nm
const LINES: Record<number, number[]> = {
  1: [410.2, 434, 486.1, 656.3], 2: [447.1, 471.3, 492.2, 501.6, 587.6, 667.8, 706.5], 3: [460.3, 610.4, 670.8],
  10: [585.2, 614.3, 640.2, 650.7, 703.2], 11: [568.8, 589, 589.6, 615.4], 19: [404.4, 404.7, 766.5, 769.9],
  20: [393.4, 396.8, 422.7], 29: [510.6, 515.3, 521.8], 38: [407.8, 421.6, 460.7], 56: [455.4, 493.4, 553.5], 80: [404.7, 435.8, 546.1, 577, 579.1],
}
const colour = (nm: number) => `hsl(${Math.max(0, Math.min(270, (650 - nm) * 1.08))} 100% 55%)`

export function Spectra() {
  const { z, pick } = useStore()
  const lines = LINES[z]
  return (
    <div>
      {lines ? <>
        <svg viewBox="380 0 400 80" className="spectrum" role="img" aria-label={`Emission lines at ${lines.join(', ')} nm`}>
          <rect x="380" width="400" height="60" fill="#000" />
          {lines.map(n => <rect key={n} x={n - 0.8} width="1.6" height="60" fill={colour(n)}><title>{n} nm</title></rect>)}
          {[400, 500, 600, 700].map(n => <text key={n} x={n} y="75" textAnchor="middle">{n}</text>)}
        </svg>
        <p>{elements[z - 1].name} emission lines (nm): {lines.join(', ')}.</p>
      </> : <p>Spectral lines for {elements[z - 1].name} are not included yet.</p>}
      <div className="chips">{Object.keys(LINES).map(k => <button key={k} onClick={() => pick(+k)}>{elements[+k - 1].symbol}</button>)}</div>
      <p className="note">Selected strong lines only. Line brightness is not shown and screen colours are approximate.</p>
    </div>
  )
}

export function Isotopes() {
  const { z, mass, set } = useStore()
  const list = extra[z - 1].iso
  const cur = list.find(i => i[0] === mass)
  return (
    <div>
      <p>Choose an isotope of {elements[z - 1].name} to change the nucleus in the model.</p>
      <div className="chips">{list.map(([a, ab, half]) => (
        <button key={a} aria-pressed={a === mass} onClick={() => set({ mass: a, view: 'shells' })}>
          <b><sup>{a}</sup>{elements[z - 1].symbol}</b><small>{half ? 'radioactive' : 'stable'}</small>
        </button>
      ))}</div>
      {cur && <p>{cur[0] - z} neutrons. {cur[2] ? `Half-life: ${cur[2].replace(/ a$/, ' years')}.` : 'Stable.'} {cur[1] ? `Natural abundance: ${cur[1]}%.` : ''}</p>}
      <p className="note">Shows naturally occurring isotopes and up to five of the longest-lived others.</p>
    </div>
  )
}
