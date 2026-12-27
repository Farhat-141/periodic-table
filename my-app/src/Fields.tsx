import { useState } from 'react'
import data from './field.json'
import { extra } from './Panels'
import { elements, useStore } from './store'

const ox = (data as { ox: number[] }[]).map(r => r.ox)
const has = (list: number[], z: number) => list.includes(z)
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const sym = (z: number) => elements[z - 1].symbol

// Simplified: the main source of each element, after Jennifer Johnson's chart
const SPACE: [string, string, number[]][] = [
  ['Big Bang', '#f2c4b8', [1, 2]],
  ['Cosmic ray collisions', '#f6dca8', [4, 5]],
  ['Dying low-mass stars', '#dfe0b4', [3, 6, 7, 38, 39, 40, 41, 56, 57, 58, 59, 60, 82]],
  ['Exploding massive stars', '#c9d8ea', [...range(8, 21), ...range(29, 37)]],
  ['Exploding white dwarfs', '#bfe2e4', range(22, 28)],
  ['Merging neutron stars', '#dacfe8', [44, 45, 46, 47, 52, 53, 54, 55, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 75, 76, 77, 78, 79, 90, 92]],
  ['Radioactive decay', '#e4c3c3', [43, 61, ...range(84, 89), 91]],
  ['Mainly made by people', '#b9b6ae', range(93, 118)],
]
const BIO: [string, string, number[], string][] = [
  ['Major part of the body', '#c4e3bd', [1, 6, 7, 8, 11, 12, 15, 16, 17, 19, 20], 'Builds water, proteins, DNA, bone and body fluids.'],
  ['Essential in traces', '#dfe0b4', [25, 26, 27, 29, 30, 34, 42, 53], 'Needed in small amounts, often by enzymes or hormones. Too much can harm.'],
  ['Used in medicine', '#c9d8ea', [3, 9, 22, 31, 43, 47, 56, 64, 71, 78, 83, 88], 'Used in particular compounds or devices, such as implants, scans or cancer treatment.'],
  ['Notably toxic', '#f2c4b8', [4, 33, 48, 80, 81, 84, 94], 'Harmful even in small amounts, depending on the form.'],
]
const ENERGY: [string, string, number[]][] = [
  ['Nuclear fuel', '#f2c4b8', [90, 92, 94]],
  ['Reactor control and cladding', '#f6dca8', [5, 40, 48, 72]],
  ['Batteries', '#c4e3bd', [3, 23, 25, 27, 28, 82]],
  ['Solar cells', '#bfe2e4', [14, 31, 33, 48, 49, 52]],
  ['Wind and motor magnets', '#dacfe8', [60, 66]],
  ['Hydrogen and fusion', '#c9d8ea', [1, 77, 78]],
]
const ALLOYS: [string, number[], string][] = [
  ['Steel', [26, 6], 'structures and tools'], ['Stainless steel', [26, 24, 28], 'cutlery and pipes'],
  ['Bronze', [29, 50], 'bearings and statues'], ['Brass', [29, 30], 'fittings and instruments'],
  ['Duralumin', [13, 29, 12], 'aircraft parts'], ['Lead-free solder', [50, 47, 29], 'electronics'],
  ['Nitinol', [28, 22], 'shape-memory wire'], ['Neodymium magnet', [60, 26, 5], 'motors and speakers'],
]
const group = (list: [string, string, number[], ...unknown[]][], z: number) => list.find(g => has(g[2], z))
const Key = ({ list }: { list: [string, string, ...unknown[]][] }) =>
  <ul className="key">{list.map(([n, c]) => <li key={n}><i style={{ background: c }} />{n}</li>)}</ul>

export function moreColour(z: number, field: string, mohs: number | null) {
  if (field === 'space') return group(SPACE, z)?.[1] ?? '#e4e2dd'
  if (field === 'biology') return group(BIO, z)?.[1] ?? '#e4e2dd'
  if (field === 'energy') return group(ENERGY, z)?.[1] ?? '#e4e2dd'
  if (field === 'materials') return mohs === null ? '#c4c4c4' : `hsl(28 60% ${92 - mohs * 4.5}%)`
  return ox[z - 1].length ? `hsl(150 35% ${92 - Math.min(ox[z - 1].length, 9) * 5}%)` : '#c4c4c4'
}

const CATIONS: [number, number][] = [[11, 1], [19, 1], [12, 2], [20, 2], [13, 3], [30, 2], [26, 2], [26, 3], [29, 2]]
const ANIONS: [number, number][] = [[9, 1], [17, 1], [35, 1], [8, 2], [16, 2], [7, 3]]
function Compound() {
  const [a, setA] = useState(0), [b, setB] = useState(1)
  const [m, p] = CATIONS[a], [n, q] = ANIONS[b]
  const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x)
  const g = gcd(p, q), sub = (k: number) => (k > 1 ? <sub>{k}</sub> : null)
  return (
    <>
      <h3>Ionic compound builder</h3>
      <select aria-label="Positive ion" value={a} onChange={e => setA(+e.target.value)}>
        {CATIONS.map(([z, c], i) => <option key={i} value={i}>{sym(z)} {c}+</option>)}</select>{' '}
      <select aria-label="Negative ion" value={b} onChange={e => setB(+e.target.value)}>
        {ANIONS.map(([z, c], i) => <option key={i} value={i}>{sym(z)} {c}−</option>)}</select>
      <p className="config">{sym(m)}{sub(q / g)}{sym(n)}{sub(p / g)}</p>
      <p className="note">This balances the charges. It does not mean every result is a stable compound.</p>
    </>
  )
}

function Decay({ z }: { z: number }) {
  const unstable = extra[z - 1].iso.find(i => i[2])
  const [atoms, setAtoms] = useState<boolean[]>(() => Array(100).fill(true))
  const [steps, setSteps] = useState(0)
  return (
    <>
      <h3>Decay simulation</h3>
      <p>{unstable ? `${elements[z - 1].name}-${unstable[0]}, half-life ${unstable[2]}.` : 'A general radioactive sample.'} Each atom has a 50% chance of decaying in each half-life.</p>
      <div className="dots" aria-hidden="true">{atoms.map((alive, i) => <i key={i} className={alive ? 'alive' : ''} />)}</div>
      <p role="status">{atoms.filter(Boolean).length} of 100 left after {steps} half-lives.</p>
      <button onClick={() => { setAtoms(atoms.map(x => x && Math.random() < 0.5)); setSteps(steps + 1) }}>Next half-life</button>{' '}
      <button onClick={() => { setAtoms(Array(100).fill(true)); setSteps(0) }}>Reset</button>
    </>
  )
}

export function More({ mohs }: { mohs: number | null }) {
  const { z, field, pick } = useStore()
  const name = elements[z - 1].name
  if (field === 'space') return <><p>{name}: {group(SPACE, z)?.[0].toLowerCase() ?? 'a mix of stellar sources'}.</p><Key list={SPACE} />
    <p className="note">Shows one main source. Many elements have several, and research is still refining the shares.</p></>
  if (field === 'biology') { const g = group(BIO, z); return <><p>{name}: {g ? `${g[0].toLowerCase()}. ${g[3]}` : 'not highlighted here.'}</p><Key list={BIO} />
    <p className="note">A selection for learning, not medical advice.</p></> }
  if (field === 'energy') return <><p>{name}: {group(ENERGY, z)?.[0].toLowerCase() ?? 'no highlighted energy role'}.</p><Key list={ENERGY} />
    <Decay key={z} z={z} /></>
  if (field === 'materials') return <>
    <p>{name}: Mohs hardness {mohs ?? 'no data'}. {has([26, 27, 28], z) ? 'Ferromagnetic at room temperature.' : z === 64 ? 'Ferromagnetic below about 20 °C.' : 'Not a common ferromagnet.'}</p>
    <h3>Common alloys</h3>
    {ALLOYS.map(([n, zs, use]) => <p key={n}><b>{n}</b> ({use}) <span className="chips">{zs.map(x => <button key={x} onClick={() => pick(x)}>{sym(x)}</button>)}</span></p>)}</>
  return <><p>{name}: main oxidation states {ox[z - 1].length ? ox[z - 1].map(n => (n > 0 ? `+${n}` : n)).join(', ') : 'no data'}.</p>
    <p className="note">Darker tiles have more oxidation states.</p><Compound /></>
}
