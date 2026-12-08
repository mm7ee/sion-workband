import { Html, OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { contractorById } from '@/data/generate';
import { mulberry32 } from '@/data/rng';
import type { Level, Worker } from '@/data/types';
import { SceneCanvas } from './SceneCanvas';

export interface MineSceneProps {
  workers: Worker[];
  presence: Record<string, string>;
  byLevel: Record<Level, number>;
  levelLabels: Record<Level, string>;
  countLabel: (n: number) => string;
  filter: Level | null;
  onFilter: (l: Level | null) => void;
  active: boolean;
  reduced: boolean;
  mobile: boolean;
  /** contractor id to highlight; other contractors' dots are dimmed */
  highlight?: string | null;
}

const LEVEL_Y: Record<Level, number> = { surface: 2.12, L1: 0.7, L2: -0.5, L3: -1.7, L4: -2.9 };
const SHAFT_X = -2.9;
const DRIFT_END = 3.4;
const DEPTH = 1.4;

interface Dot { level: Level; x: number; speed: number; z: number; color: THREE.Color; shaft: boolean; phase: number; contractor: string }

function Dots({ workers, presence, filter, reduced, highlight = null }: Pick<MineSceneProps, 'workers' | 'presence' | 'filter' | 'reduced' | 'highlight'>) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const MAX = 260;
  const dots = useMemo<Dot[]>(() => {
    const r = mulberry32(5);
    const out: Dot[] = [];
    for (const w of workers) {
      const p = presence[w.id];
      if (!p || p === 'off') continue;
      const level = p as Level;
      const shaft = level !== 'surface' && r() < 0.06;
      out.push({ level, x: SHAFT_X + 0.5 + r() * (DRIFT_END - SHAFT_X - 0.7), speed: (r() - 0.5) * 0.5, z: (r() - 0.5) * 0.5, color: new THREE.Color(contractorById(w.contractorId).color), shaft, phase: r() * 10, contractor: w.contractorId });
      if (out.length >= MAX) break;
    }
    return out;
  }, [workers, presence]);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const dim = useMemo(() => new THREE.Color('#33465f'), []);
  const c = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!mesh.current) return;
    mesh.current.count = dots.length;
    dots.forEach((d, i) => {
      const off = (filter && filter !== d.level) || (highlight && highlight !== d.contractor);
      c.copy(off ? dim : d.color);
      mesh.current!.setColorAt(i, c);
    });
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [dots, filter, highlight, dim, c]);

  useFrame(({ clock }, dt) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime;
    dots.forEach((d, i) => {
      if (!reduced) {
        d.x += d.speed * dt;
        if (d.x > DRIFT_END - 0.1 || d.x < SHAFT_X + 0.35) d.speed *= -1;
      }
      let y = LEVEL_Y[d.level] - (d.level === 'surface' ? -0.12 : 0.02);
      let x = d.x;
      if (d.shaft) {
        x = SHAFT_X;
        const span = LEVEL_Y.surface - LEVEL_Y[d.level];
        y = LEVEL_Y[d.level] + ((Math.sin(t * 0.25 + d.phase) + 1) / 2) * span;
      }
      tmp.position.set(x, y, d.z);
      const off = (filter && filter !== d.level) || (highlight && highlight !== d.contractor);
      const pulse = highlight && !off && !reduced ? 1.25 + Math.sin(t * 4 + d.phase) * 0.15 : 1;
      tmp.scale.setScalar(off ? 0.6 : pulse);
      tmp.updateMatrix();
      mesh.current!.setMatrixAt(i, tmp.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false} renderOrder={10}>
      <sphereGeometry args={[0.075, 12, 12]} />
      <meshBasicMaterial toneMapped={false} transparent depthTest={false} />
    </instancedMesh>
  );
}

function Strata() {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const r = mulberry32(3);
    for (let k = 0; k < 9; k++) {
      const y0 = 1.6 - k * 0.6;
      for (let i = 0; i < 40; i++) {
        const x0 = -4.5 + (i / 40) * 9;
        const x1 = -4.5 + ((i + 1) / 40) * 9;
        const f = (x: number) => y0 + Math.sin(x * 0.7 + k) * 0.12 + (r() - 0.5) * 0.02;
        pts.push(new THREE.Vector3(x0, f(x0), DEPTH / 2 + 0.001), new THREE.Vector3(x1, f(x1), DEPTH / 2 + 0.001));
      }
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#2a4a73" transparent opacity={0.5} />
    </lineSegments>
  );
}

function MineModel({ byLevel, levelLabels, countLabel, filter, onFilter }: Pick<MineSceneProps, 'byLevel' | 'levelLabels' | 'countLabel' | 'filter' | 'onFilter'>) {
  const [hover, setHover] = useState<Level | null>(null);
  const levels: Level[] = ['surface', 'L1', 'L2', 'L3', 'L4'];
  return (
    <group>
      {/* rock body, cut away */}
      <mesh position={[0, -0.6, 0]}>
        <boxGeometry args={[9, 5.4, DEPTH]} />
        <meshStandardMaterial color="#0e2240" transparent opacity={0.5} roughness={0.9} depthWrite={false} />
      </mesh>
      <lineSegments position={[0, -0.6, 0]}>
        <edgesGeometry args={[new THREE.BoxGeometry(9, 5.4, DEPTH)]} />
        <lineBasicMaterial color="#14A89B" transparent opacity={0.35} />
      </lineSegments>
      <Strata />
      {/* surface ground */}
      <mesh position={[0, 2.06, 0]}>
        <boxGeometry args={[9, 0.06, DEPTH]} />
        <meshStandardMaterial color="#1b5e5a" emissive="#14A89B" emissiveIntensity={0.15} />
      </mesh>
      {/* shaft */}
      <mesh position={[SHAFT_X, -0.4, 0]}>
        <boxGeometry args={[0.34, 5.0, 0.4]} />
        <meshStandardMaterial color="#07152a" emissive="#F28C28" emissiveIntensity={0.08} />
      </mesh>
      <lineSegments position={[SHAFT_X, -0.4, 0]}>
        <edgesGeometry args={[new THREE.BoxGeometry(0.34, 5.0, 0.4)]} />
        <lineBasicMaterial color="#F28C28" transparent opacity={0.7} />
      </lineSegments>
      {/* headframe */}
      <group position={[SHAFT_X, 2.1, 0]}>
        {[-0.28, 0.28].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]} rotation={[0, 0, x > 0 ? 0.18 : -0.18]}>
            <boxGeometry args={[0.05, 1.15, 0.05]} />
            <meshStandardMaterial color="#9fb3cc" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.03, 8, 24]} />
          <meshStandardMaterial color="#F28C28" emissive="#F28C28" emissiveIntensity={0.6} />
        </mesh>
      </group>
      {/* surface plant */}
      {[[-1.4, 0.35, 0.7, 0.5], [-0.2, 0.55, 1.0, 0.6], [1.3, 0.3, 0.6, 0.5], [2.6, 0.75, 0.5, 0.5]].map(([x, h, w, d], i) => (
        <mesh key={i} position={[x, 2.09 + h / 2, -0.1]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#1a3358" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[2.6, 2.84 + 0.4, -0.1]}>
        <cylinderGeometry args={[0.07, 0.09, 0.8, 12]} />
        <meshStandardMaterial color="#1a3358" />
      </mesh>
      {/* drifts per level + hit areas */}
      {levels.map((l) => {
        const y = LEVEL_Y[l];
        const isHover = hover === l;
        const isFilter = filter === l;
        const under = l !== 'surface';
        return (
          <group key={l}>
            {under && (
              <>
                <mesh position={[(SHAFT_X + DRIFT_END) / 2, y, 0]}>
                  <boxGeometry args={[DRIFT_END - SHAFT_X, 0.26, 0.9]} />
                  <meshStandardMaterial color="#0b2a52" emissive={isFilter ? '#14A89B' : '#2F7FED'} emissiveIntensity={isHover || isFilter ? 0.5 : 0.22} transparent opacity={0.75} depthWrite={false} />
                </mesh>
                <lineSegments position={[(SHAFT_X + DRIFT_END) / 2, y, 0]}>
                  <edgesGeometry args={[new THREE.BoxGeometry(DRIFT_END - SHAFT_X, 0.26, 0.9)]} />
                  <lineBasicMaterial color={isFilter ? '#14A89B' : '#2F7FED'} transparent opacity={isHover || isFilter ? 0.95 : 0.4} />
                </lineSegments>
              </>
            )}
            <mesh
              position={[0.25, y + (under ? 0 : 0.3), 0]}
              onPointerOver={(e) => { e.stopPropagation(); setHover(l); document.body.style.cursor = 'pointer'; }}
              onPointerOut={() => { setHover((h) => (h === l ? null : h)); document.body.style.cursor = ''; }}
              onClick={(e) => { e.stopPropagation(); onFilter(filter === l ? null : l); }}
            >
              <boxGeometry args={[8.6, under ? 0.9 : 0.8, DEPTH]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <Html position={[-4.4, y + (under ? 0 : 0.35), DEPTH / 2]} center={false} style={{ pointerEvents: 'none', transform: 'translate(-100%, -50%)' }} zIndexRange={[20, 0]}>
              <div className={`whitespace-nowrap rounded-md px-2 py-1 text-right font-mono text-[10px] leading-tight transition-colors ${isHover || isFilter ? 'bg-teal/20 text-teal' : 'text-ink-faint'}`}>
                <div>{levelLabels[l]}</div>
                <div className="text-[12px] font-semibold text-ink">{byLevel[l]}</div>
              </div>
            </Html>
            {isHover && (
              <Html position={[DRIFT_END - 0.6, y + 0.5, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[30, 0]}>
                <div className="glass-strong whitespace-nowrap px-3 py-2 text-xs">
                  <div className="font-semibold">{levelLabels[l]}</div>
                  <div className="text-ink-muted">{countLabel(byLevel[l])}</div>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function MineScene(props: MineSceneProps) {
  return (
    <SceneCanvas active={props.active} reduced={props.reduced} className="absolute inset-0" camera={{ position: [6.2, 2.8, 13.5], fov: 34 }} label="3D cross-section of the mine with live worker positions">
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 8, 6]} intensity={1.1} />
      <pointLight position={[-3, -1, 4]} intensity={6} color="#14A89B" />
      <group position={[0.6, -0.2, 0]} scale={props.mobile ? 0.8 : 1}>
        <MineModel {...props} />
        <Dots workers={props.workers} presence={props.presence} filter={props.filter} reduced={props.reduced} highlight={props.highlight} />
      </group>
      <OrbitControls enablePan={false} enableZoom minDistance={10} maxDistance={19} minAzimuthAngle={-0.7} maxAzimuthAngle={0.75} minPolarAngle={1.05} maxPolarAngle={1.62} target={[0.4, -0.5, 0]} enableDamping />
    </SceneCanvas>
  );
}
