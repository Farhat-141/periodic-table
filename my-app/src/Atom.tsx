import { useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Color, InstancedMesh, Object3D } from 'three'
import { elements, useStore } from './store'
import { sample } from './chem'

const RED = '#c0442c', BLUE = '#3b7fd4', GREY = '#9a9da3'
const dummy = new Object3D()
function place(mesh: InstancedMesh, i: number, x: number, y: number, z: number) {
  dummy.position.set(x, y, z); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix)
}

function Nucleus({ protons, total }: { protons: number; total: number }) {
  const ref = useRef<InstancedMesh>(null!)
  useLayoutEffect(() => {
    let used = 0
    for (let i = 0; i < total; i++) {
      const y = 1 - (2 * (i + 0.5)) / total, s = Math.sqrt(1 - y * y), a = i * 2.39996
      const r = total > 1 ? 0.21 * Math.cbrt(total) * Math.cbrt(((i * 0.618034) % 1) + 0.08) : 0
      place(ref.current, i, r * s * Math.cos(a), r * y, r * s * Math.sin(a))
      const proton = Math.floor(((i + 1) * protons) / total) > used
      if (proton) used++
      ref.current.setColorAt(i, new Color(proton ? RED : GREY))
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor!.needsUpdate = true
  }, [protons, total])
  return (
    <instancedMesh key={`${protons}-${total}`} ref={ref} args={[undefined, undefined, total]}>
      <sphereGeometry args={[0.21, 20, 20]} /><meshStandardMaterial roughness={0.55} />
    </instancedMesh>
  )
}

function Shell({ count, index }: { count: number; index: number }) {
  const ref = useRef<InstancedMesh>(null!)
  const time = useRef(0)
  const active = useStore(s => s.shell)
  const radius = 2.2 + (index + 1) * 0.8
  const on = active === index
  useFrame((_, delta) => {
    if (!useStore.getState().paused) time.current += Math.min(delta, 0.05)
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + time.current / (index + 1.5)
      place(ref.current, k, radius * Math.cos(a), 0, radius * Math.sin(a))
    }
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group rotation={[index * 0.22, 0, index * 0.12]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, on ? 0.05 : 0.01, 8, 160]} /><meshBasicMaterial color={on ? RED : '#8b9099'} />
      </mesh>
      <instancedMesh key={count} ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[on ? 0.18 : 0.13, 20, 20]} />
        <meshStandardMaterial color={active === null || on ? BLUE : '#b9c3d4'} roughness={0.3} />
      </instancedMesh>
    </group>
  )
}

function Cloud({ n, l, m }: { n: number; l: number; m: number }) {
  const [pos, col] = useMemo(() => {
    const pts = sample(n, l, m), a = new Color(BLUE), b = new Color(RED)
    return [new Float32Array(pts.flatMap(p => p.pos)), new Float32Array(pts.flatMap(p => (p.sign > 0 ? a : b).toArray()))]
  }, [n, l, m])
  return (
    <points key={`${n}${l}${m}`}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} vertexColors transparent opacity={0.7} depthWrite={false} />
    </points>
  )
}

export default function Atom({ orbital }: { orbital: { n: number; l: number; m: number } }) {
  const { z, view, paused, mass } = useStore()
  const el = elements[z - 1]
  const outer = view === 'cloud' ? 6 : 2.2 + el.shells.length * 0.8
  return (
    <Canvas key={view + el.shells.length} camera={{ position: [0, outer * 1.2, outer * 2.1], fov: 45 }} dpr={[1, 2]}>
      <ambientLight intensity={1.3} />
      <directionalLight position={[5, 8, 6]} intensity={2} />
      {view === 'shells' ? (
        <>
          <Nucleus protons={z} total={mass ?? Math.round(parseFloat(el.mass.replace('[', '')))} />
          {el.shells.map((n, i) => <Shell key={i} index={i} count={n} />)}
        </>
      ) : <Cloud {...orbital} />}
      <OrbitControls enablePan={false} minDistance={4} maxDistance={45} autoRotate={view === 'cloud' && !paused} />
    </Canvas>
  )
}
