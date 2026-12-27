import { create } from 'zustand'
import data from './elements.json'
export type Element = (typeof data)[number]
export const elements: Element[] = data
export const TINT: Record<string, string> = {
  'Alkali metal': '#f2c4b8', 'Alkaline earth metal': '#f6dca8', 'Transition metal': '#c9d8ea',
  'Post-transition metal': '#cbdfd3', Metalloid: '#dfe0b4', Nonmetal: '#c4e3bd', Halogen: '#bfe2e4',
  'Noble gas': '#dacfe8', Lanthanide: '#efcddd', Actinide: '#e4c3c3',
}
export const BLOCK: Record<string, string> = { s: '#f2c4b8', p: '#c4e3bd', d: '#c9d8ea', f: '#efcddd' }
type State = {
  tab: 'element' | 'trends' | 'temperature' | 'spectra' | 'isotopes' | 'explore' | 'resources'; field: string; measure: 'conduct' | 'tc' | 'dens' | 'stiff'; year: number; prop: 'en' | 'radius' | 'ion'; temp: number; mass: number | null
  z: number; query: string; colorBy: 'category' | 'block'; paused: boolean; view: 'shells' | 'cloud'
  shell: number | null; quiz: number | null; score: number; feedback: string
  set: (s: Partial<State>) => void; pick: (z: number) => void
}
const random = () => 1 + Math.floor(Math.random() * 36)
export const useStore = create<State>((set, get) => ({
  tab: 'element', field: 'engineering', measure: 'conduct', year: 1869, prop: 'en', temp: 298, mass: null, z: 6, query: '', colorBy: 'category', view: 'shells', shell: null, quiz: null, score: 0, feedback: '', set,
  paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
  pick: z => {
    const { quiz, score } = get()
    if (quiz === null) return set({ z, shell: null, query: '', mass: null })
    if (z !== quiz) return set({ feedback: `That is ${elements[z - 1].name}. Try again.` })
    let next = random(); while (next === z) next = random()
    set({ z, mass: null, shell: null, quiz: next, score: score + 1, feedback: `Correct, that is ${elements[z - 1].name}.` })
  },
}))
