import data from './field.json'
import { More, moreColour } from './Fields'
import { TINT, elements, useStore } from './store'

type Row = { hard: number | null; rho: number | null; tc: number | null; stiff: number | null; dens: number | null; year: number | null; crust: number | null; risk: number | null; rec: string | null; uses: string | null }
const rows = data as Row[]
export const FIELDS = { engineering: 'Engineering', light: 'Light', earth: 'Earth', history: 'History', space: 'Space origins', chemistry: 'Chemistry', materials: 'Materials', energy: 'Energy and nuclear', biology: 'Biology and medicine' } as const
export const MEASURES = { conduct: 'Electrical conductivity', tc: 'Thermal conductivity (W/m·K)', dens: 'Density (g/cm³)', stiff: 'Stiffness, Young’s modulus (GPa)' } as const
const NONE = '#c4c4c4'
const CONDUCT: Record<string, string> = { Conductor: '#f0b070', Semiconductor: '#a9c98a', 'Poor conductor or insulator': '#a9bddd', 'No data': NONE }
const LIGHT: Record<string, string> = { 'Transparent gas': '#bfe2e4', 'Transparent solid form': '#dacfe8', 'Passes infrared': '#f2c4b8', Opaque: '#a8a49b', 'Not listed': '#e4e2dd' }
const GASES = [1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86]

function conduct(z: number) {
  if (GASES.includes(z)) return 'Poor conductor or insulator'
  if ([5, 14, 32, 34, 52].includes(z)) return 'Semiconductor'
  const r = rows[z - 1].rho
  return r === null ? 'No data' : r <= 1e-5 ? 'Conductor' : 'Poor conductor or insulator'
}
function light(z: number) {
  if (GASES.includes(z)) return 'Transparent gas'
  if (z === 6) return 'Transparent solid form'
  if ([14, 32, 34].includes(z)) return 'Passes infrared'
  return /metal|Lanthanide|Actinide/.test(elements[z - 1].category) && elements[z - 1].category !== 'Nonmetal' && z < 100 ? 'Opaque' : 'Not listed'
}
function scale(z: number, key: 'tc' | 'dens' | 'stiff' | 'crust') {
  const v = rows[z - 1][key]
  if (v === null || v <= 0) return NONE
  const all = rows.map(r => r[key]).filter((x): x is number => x !== null && x > 0).map(Math.log)
  const f = (Math.log(v) - Math.min(...all)) / (Math.max(...all) - Math.min(...all))
  return `hsl(28 70% ${92 - f * 45}%)`
}
export function fieldColour(z: number, field: string, measure: string, year: number) {
  if (field === 'engineering') return measure === 'conduct' ? CONDUCT[conduct(z)] : scale(z, measure as 'tc')
  if (field === 'light') return LIGHT[light(z)]
  if (field === 'earth') return scale(z, 'crust')
  if (field !== 'history') return moreColour(z, field, rows[z - 1].hard)
  return (rows[z - 1].year ?? 0) <= year ? TINT[elements[z - 1].category] : 'transparent'
}

// Skip radioactive and very reactive elements in suggestions
const AVOID = [3, 11, 19, 20, 37, 38, 43, 55, 56, 61]
const best = (score: (r: Row) => number) => elements
  .filter(e => e.z < 84 && !AVOID.includes(e.z) && !GASES.includes(e.z) && Number.isFinite(score(rows[e.z - 1])))
  .sort((a, b) => score(rows[b.z - 1]) - score(rows[a.z - 1])).slice(0, 6)
const PICKS = [
  ['Wiring', best(r => (r.rho ? 1 / r.rho : NaN))],
  ['Heat sinks', best(r => r.tc ?? NaN)],
  ['Stiff and light parts', best(r => (r.stiff && r.dens ? r.stiff / r.dens : NaN))],
] as const

const Key = ({ items }: { items: Record<string, string> }) =>
  <ul className="key">{Object.entries(items).map(([n, c]) => <li key={n}><i style={{ background: c }} />{n}</li>)}</ul>

export function Explore() {
  const { z, field, measure, year, set, pick } = useStore()
  const r = rows[z - 1], name = elements[z - 1].name
  const v = (x: number | string | null, unit = '') => (x === null ? 'no data' : `${x}${unit}`)
  return (
    <div>
      <label>Explore by field <select value={field} onChange={e => set({ field: e.target.value })}>
        {Object.entries(FIELDS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      {r.uses && <p><b>{name} in use:</b> {r.uses}</p>}
      {!['engineering', 'light', 'earth', 'history'].includes(field) && <More mohs={r.hard} />}
      {field === 'engineering' && <>
        <select aria-label="Shade table by" value={measure} onChange={e => set({ measure: e.target.value as keyof typeof MEASURES })}>
          {Object.entries(MEASURES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        {measure === 'conduct' ? <Key items={CONDUCT} /> : <p className="note">Darker is higher (logarithmic scale). Grey means no data.</p>}
        <p>{name}: {conduct(z).toLowerCase()}. Resistivity {r.rho === null ? 'no data' : `${r.rho.toExponential(2)} Ω·m`}. Thermal conductivity {v(r.tc, ' W/m·K')}. Density {v(r.dens, ' g/cm³')}. Young’s modulus {v(r.stiff, ' GPa')}.</p>
        {z === 6 && <p>Carbon depends on its form: graphite conducts and is opaque, while diamond is an insulator and transparent.</p>}
        <h3>Top candidates on one property</h3>
        {PICKS.map(([title, list]) => <div key={title}><p>{title}</p><div className="chips">{list.map(e =>
          <button key={e.z} onClick={() => pick(e.z)}>{e.symbol}</button>)}</div></div>)}
        <p className="note">Real material choices also weigh cost, strength, corrosion and toxicity.</p>
      </>}
      {field === 'light' && <>
        <p>{name}: {light(z).toLowerCase()}.</p><Key items={LIGHT} />
        <p className="note">Light depends on the form of a material, not a single atom. Very thin metal films can pass some light.</p>
      </>}
      {field === 'earth' && <>
        <p>Abundance in Earth’s crust: {v(r.crust, ' mg/kg')}. Recycling rate: {v(r.rec, '%')}. Relative supply risk: {v(r.risk)} (higher is riskier).</p>
        <p className="note">The table is darker where an element is more abundant.</p>
      </>}
      {field === 'history' && <>
        <label>Known by the year <b>{year}</b>
          <input type="range" min="1650" max="2026" value={year} onChange={e => set({ year: +e.target.value })} /></label>
        <p>{name}: {r.year === null ? 'known since early times, or no year listed' : `discovered in ${r.year}`}. Elements known by {year}: {rows.filter(x => (x.year ?? 0) <= year).length}.</p>
      </>}
    </div>
  )
}

const LINKS = [
  ['Study', 'Royal Society of Chemistry periodic table', 'https://periodic-table.rsc.org/'],
  ['Study', 'PhET simulations', 'https://phet.colorado.edu'],
  ['Research', 'NIST Atomic Spectra Database', 'https://www.nist.gov/pml/atomic-spectra-database'],
  ['Research', 'PubChem periodic table', 'https://pubchem.ncbi.nlm.nih.gov/periodic-table/'],
  ['Research', 'IAEA Live Chart of Nuclides', 'https://www.iaea.org/resources/databases/livechart-of-nuclides-advanced-version'],
  ['Research', 'Materials Project', 'https://materialsproject.org'],
]
const PROJECTS: [string, number[], string, string][] = [
  ['CD spectroscope', [1, 11, 80], 'A card tube, a narrow slit and a piece of old CD. Look at different lamps and compare their lines.', 'Never point it at the sun or a laser.'],
  ['Electromagnet', [26, 29], 'Wind insulated copper wire around an iron nail and connect one AA cell. Count how many paper clips it lifts.', 'The wire and cell heat up, so connect for a few seconds only.'],
  ['Lemon battery', [29, 30], 'Push a copper strip and a zinc-coated nail into a lemon. Join several in series to try lighting a red LED.', 'Throw the lemons away afterwards.'],
  ['Pencil circuit', [6], 'Draw a thick graphite line and use it as a resistor with a 9 V battery, a 470 Ω resistor and an LED. A shorter line should glow brighter.', 'Never join the battery terminals directly.'],
  ['Salt crystals', [11, 17], 'Dissolve table salt in warm water until no more dissolves, hang a string in the jar and leave it for several days.', 'Use warm, not boiling, water.'],
  ['Rust race', [26, 8], 'Put iron nails in dry air, tap water and salt water. Photograph them each day and compare.', 'Handle rusty nails with care.'],
  ['Copper-coated nail', [29, 26], 'Soak dull copper coins in vinegar with salt, take them out, then dip a clean iron nail in the liquid.', 'Wear eye protection and do not drink the liquid.'],
  ['Conductivity tester', [29, 13, 6], 'Join a battery, resistor and LED with two loose probes. Touch coins, foil, graphite, wood and plastic.', 'Use batteries only, never mains electricity.'],
  ['Water electrolysis', [1, 8], 'Put two pencil leads in water with baking soda and connect a 9 V battery. Watch gas bubbles form on both.', 'Use baking soda, never salt, which can release chlorine. Keep flames away.'],
  ['Aluminium-air cell', [13, 6, 8], 'Stack foil, salt-water paper towel and crushed activated charcoal, with a copper wire in the charcoal. Measure the voltage.', 'Do not let the foil touch the charcoal directly.'],
  ['Magnet sorting', [26, 28, 27], 'Test coins, clips and cans with a fridge magnet and record which metals stick.', 'Keep small strong magnets away from young children.'],
  ['Arduino continuity sorter', [29, 14], 'Use an Arduino input with a pull-down resistor to detect whether a sample closes the circuit, and light an LED if it does.', 'Power it from USB and never test anything connected to mains.'],
]
export function Resources() {
  const pick = useStore(s => s.pick)
  return (
    <div>
      {['Study', 'Research'].map(group => <div key={group}><h3>{group}</h3><ul>{LINKS.filter(l => l[0] === group).map(([, n, url]) =>
        <li key={url}><a href={url} target="_blank" rel="noreferrer">{n}</a></li>)}</ul></div>)}
      <h3>Projects ({PROJECTS.length})</h3>
      <p className="note">Do these with an adult if you are under 18.</p>
      {PROJECTS.map(([title, zs, how, safety]) => <details key={title}><summary>{title}</summary>
        <p>{how}</p><p><b>Safety:</b> {safety}</p>
        <div className="chips">{zs.map(n => <button key={n} onClick={() => pick(n)}>{elements[n - 1].name}</button>)}</div></details>)}
    </div>
  )
}
