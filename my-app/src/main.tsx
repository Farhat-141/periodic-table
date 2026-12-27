import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BLOCK, TINT, elements, useStore, type Element } from './store'
import { aufbau, block, config, L, ORBITALS } from './chem'
import { Isotopes, Spectra, STATES, TABS, Temperature, Trends, heat, state } from './Panels'
import { Explore, Resources, fieldColour } from './Explore'
import './style.css'
const Atom = lazy(() => import('./Atom'))
const tint = (e: Element, by: string) => (by === 'block' ? BLOCK[block(e.z)] : TINT[e.category])

function Stage() {
  const { z, view, paused, set } = useStore()
  const subs = aufbau(z).filter(([o]) => config(z).some(c => c[0] === o))
  const [choice, setChoice] = useState({ z: 0, sub: '', m: 0 })
  const sub = choice.z === z ? choice.sub : subs.at(-1)![0]
  const l = L.indexOf(sub[1]), m = choice.z === z && choice.sub === sub ? choice.m : 0
  return (
    <figure className="stage">
      <div className="bar">
        <div role="group" aria-label="Atom model">
          <button aria-pressed={view === 'shells'} onClick={() => set({ view: 'shells' })}>Shells</button>
          <button aria-pressed={view === 'cloud'} onClick={() => set({ view: 'cloud' })}>Orbital cloud</button>
        </div>
        <button onClick={() => set({ paused: !paused })}>{paused ? 'Play' : 'Pause'}</button>
      </div>
      {view === 'cloud' && (
        <div className="bar">
          <select aria-label="Subshell" value={sub} onChange={e => setChoice({ z, sub: e.target.value, m: 0 })}>
            {subs.map(([o]) => <option key={o}>{o}</option>)}
          </select>
          <select aria-label="Orbital" value={m} onChange={e => setChoice({ z, sub, m: +e.target.value })}>
            {ORBITALS[l].map(([name], i) => <option key={name} value={i}>{name}</option>)}
          </select>
        </div>
      )}
      <div className="canvas"><Suspense fallback={<p>Loading 3D view…</p>}><Atom orbital={{ n: +sub[0], l, m }} /></Suspense></div>
      <figcaption>
        {view === 'shells'
          ? 'Bohr model, not to scale. Red protons, grey neutrons, blue electrons.'
          : `Where an electron in a ${sub} orbital is likely to be found. Blue and red show the two signs of the wave function. Shapes are for a hydrogen-like atom.`}
        {' '}Drag to rotate, pinch or scroll to zoom.
      </figcaption>
    </figure>
  )
}

function Info() {
  const { z, shell, quiz, pick, set } = useStore()
  const e = elements[z - 1]
  const parts = config(z)
  const core = [86, 54, 36, 18, 10, 2].find(c => c < z)
  const inner = new Map(core ? config(core) : [])
  const neutrons = Math.round(parseFloat(e.mass.replace('[', ''))) - z
  return (
    <article aria-live="polite">
      <header>
        <div className="plate" style={{ background: TINT[e.category] }}><small>{z}</small><b>{e.symbol}</b><small>{e.mass}</small></div>
        <div><h2>{e.name}</h2><p>{e.category}, {block(z)}-block</p></div>
      </header>
      {quiz === null && <nav>
        <button disabled={z === 1} onClick={() => pick(z - 1)}>Previous</button>
        <button disabled={z === 118} onClick={() => pick(z + 1)}>Next</button>
      </nav>}
      <p>{z} protons, {neutrons} neutrons (from the rounded mass) and {z} electrons.</p>
      <h3>Electron configuration</h3>
      <p className="config">{core && `[${elements[core - 1].symbol}] `}
        {parts.filter(([o, n]) => inner.get(o) !== n).map(([o, n]) => <span key={o}>{o}<sup>{n}</sup> </span>)}</p>
      <h3>Electrons in each shell</h3>
      <div className="shells">
        {e.shells.map((n, i) => (
          <button key={i} aria-pressed={shell === i} onClick={() => set({ shell: shell === i ? null : i, view: 'shells' })}>
            <b>{n}</b><small>n = {i + 1}</small>
          </button>
        ))}
      </div>
      <p className="note">{shell === null ? 'Select a shell to highlight it in the model.'
        : `Shell ${shell + 1} holds ${e.shells[shell]} of a possible ${2 * (shell + 1) ** 2} electrons (2n²).`}</p>
    </article>
  )
}

function Table() {
  const { field, measure, year, tab, prop, temp, z, query, colorBy, quiz, score, feedback, set, pick } = useStore()
  const q = query.trim().toLowerCase()
  const match = (e: Element) => !q || e.name.toLowerCase().startsWith(q) || e.symbol.toLowerCase() === q || String(e.z) === q
  const hits = q && quiz === null ? elements.filter(match).slice(0, 6) : []
  return (
    <section>
      <div className="bar">
        {quiz === null && <input type="search" aria-label="Search elements" placeholder="Name, symbol or number" value={query}
          onChange={e => set({ query: e.target.value })} onKeyDown={e => e.key === 'Enter' && hits[0] && pick(hits[0].z)} />}
        <label>Colour by <select value={colorBy} onChange={e => set({ colorBy: e.target.value as 'category' | 'block' })}>
          <option value="category">category</option><option value="block">block</option>
        </select></label>
        <button onClick={() => set({ quiz: quiz === null ? 11 : null, score: 0, feedback: '', query: '' })}>
          {quiz === null ? 'Start quiz' : 'End quiz'}</button>
      </div>
      {hits.length > 0 && <div className="bar">{hits.map(e => <button key={e.z} onClick={() => pick(e.z)}>{e.name}</button>)}</div>}
      {quiz !== null && <p className="quiz" role="status">Find <b>{elements[quiz - 1].name}</b> in the table. Score: {score}. {feedback}</p>}
      <div className="scroll"><div className="grid">
        {elements.map(e => (
          <button key={e.z} aria-label={`${e.name}, ${e.z}`} aria-pressed={e.z === z} className={match(e) ? '' : 'dim'}
            style={{ gridRow: e.row, gridColumn: e.col, ['--c' as string]: tab === 'explore' ? fieldColour(e.z, field, measure, year) : tab === 'trends' ? heat(e.z, prop) : tab === 'temperature' ? STATES[state(e.z, temp)] : tint(e, colorBy) }} onClick={() => pick(e.z)}>
            <small>{e.z}</small><b>{e.symbol}</b>
          </button>
        ))}
      </div></div>
      {tab !== 'explore' && tab !== 'trends' && tab !== 'temperature' && <ul className="key">{Object.entries(colorBy === 'block' ? BLOCK : TINT).map(([name, c]) =>
        <li key={name}><i style={{ background: c }} />{colorBy === 'block' ? `${name}-block` : name}</li>)}</ul>}
    </section>
  )
}

function Side() {
  const { tab, set } = useStore()
  const panel = { element: <Info />, trends: <Trends />, temperature: <Temperature />, spectra: <Spectra />, isotopes: <Isotopes />, explore: <Explore />, resources: <Resources /> }
  return (
    <div className="side">
      <div className="tabs" role="tablist">{TABS.map(t =>
        <button key={t} role="tab" aria-selected={t === tab} onClick={() => set({ tab: t, mass: null })}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
      <div role="tabpanel">{panel[tab]}</div>
    </div>
  )
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem('theme') } catch { /* storage blocked */ }
    return saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  })
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark])
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return <button className="icon" aria-label={label} title={label} onClick={() => {
    setDark(!dark)
    try { localStorage.setItem('theme', dark ? 'light' : 'dark') } catch { /* storage blocked */ }
  }}>
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.500 17.500 19 19M5 19l1.500-1.500M17.500 6.500 19 5" /></>
        : <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />}
    </svg>
  </button>
}

function App() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const { z, quiz, pick } = useStore.getState()
      if (quiz !== null || (e.target as HTMLElement).closest('input,select')) return
      const next = z + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)
      if (next !== z && next >= 1 && next <= 118) pick(next)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  return (
    <main>
      <div className="top"><h1>The periodic table, atom by atom</h1><ThemeToggle /></div>
      <div className="layout"><Table /><Stage /><Side /></div>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
