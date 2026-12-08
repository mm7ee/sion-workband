import { useTheme } from '@/lib/theme';
import { Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useDeferredValue, useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { GateReader } from './GateReader';
import { RippleRings } from './RippleRings';
import { LITE, SceneCanvas } from './SceneCanvas';
import { Wristband } from './Wristband';
import { Dust } from './Dust';

export type GatePhase = 'idle' | 'approach' | 'result';
interface Props {
  phase: GatePhase;
  /** colour of the result, e.g. green / red */
  led: string;
  granted: boolean;
  nonce: number;
  active: boolean;
  reduced: boolean;
  mobile: boolean;
  offline: boolean;
  screen: ReactNode;
}

const READER_POS = new THREE.Vector3(0, -0.05, 0);
const TARGET = new THREE.Vector3(0, -0.53, 0.6); // in front of the NFC ring (scaled reader)

function Turnstile({ spin }: { spin: number }) {
  const hub = useRef<THREE.Group>(null);
  const target = useRef(0);
  useEffect(() => {
    target.current += (Math.PI * 2) / 3;
  }, [spin]);
  useFrame((_, dt) => {
    if (!hub.current) return;
    hub.current.rotation.z += (target.current - hub.current.rotation.z) * Math.min(1, dt * 5);
  });
  return (
    <group position={[1.65, -0.55, -0.2]}>
      <RoundedBox args={[0.55, 1.9, 0.55]} radius={0.08} smoothness={4} position={[0, -0.55, 0]}>
        <meshPhysicalMaterial color="#13294a" metalness={0.6} roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
      <group position={[-0.28, 0.32, 0]} rotation={[0, Math.PI / 2, 0]}>
        <group rotation={[0, 0, 0]} ref={hub}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.12, 32]} />
            <meshStandardMaterial color="#9fb3cc" metalness={0.9} roughness={0.2} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <mesh position={[0, 0.42, 0]}>
                <cylinderGeometry args={[0.035, 0.035, 0.8, 16]} />
                <meshStandardMaterial color="#c9d6e6" metalness={0.95} roughness={0.15} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

function Rig({ phase, led, granted, nonce, reduced, mobile, offline, screen }: Omit<Props, 'active'>) {
  const band = useRef<THREE.Group>(null);
  const t0 = useRef(0);
  const ledRef = useRef('#2F7FED');
  const burst = useRef<THREE.Group>(null);
  const home = useMemo(() => new THREE.Vector3(mobile ? -0.8 : -1.55, -0.75, 1.1), [mobile]);
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(home, new THREE.Vector3(home.x * 0.5, 0.9, 1.4), TARGET), [home]);

  useEffect(() => {
    t0.current = performance.now();
  }, [nonce, phase]);

  useFrame(({ clock, camera, pointer }, dt) => {
    const el = (performance.now() - t0.current) / 1000;
    ledRef.current = phase === 'result' ? led : offline ? '#7B61FF' : '#2F7FED';
    if (band.current) {
      let k = 0;
      if (phase === 'approach') k = reduced ? 1 : Math.min(1, el / 0.6);
      else if (phase === 'result') k = reduced ? 1 : Math.max(0, 1 - Math.max(0, el - 1.6) / 0.7);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      band.current.position.copy(curve.getPoint(e));
      const idleBob = phase === 'idle' && !reduced ? Math.sin(clock.elapsedTime * 1.4) * 0.05 : 0;
      band.current.position.y += idleBob;
      band.current.rotation.set(1.2 - e * 1.1, (reduced ? 0.3 : clock.elapsedTime * 0.4) * (1 - e), 0.2 * (1 - e));
    }
    if (burst.current) {
      burst.current.visible = phase === 'result' && (performance.now() - t0.current) < 1600;
    }
    if (!reduced) {
      camera.position.x += (0.2 + pointer.x * 0.25 - camera.position.x) * Math.min(1, dt * 3);
      camera.position.y += (0.45 + pointer.y * 0.15 - camera.position.y) * Math.min(1, dt * 3);
      camera.lookAt(0.2, -0.15, 0);
    }
  });

  return (
    <>
      <GateReader
        position={READER_POS.toArray() as [number, number, number]}
        scale={1.05}
        led={ledRef}
        ledBoost={phase === 'result' ? 1.6 : 1}
        screen={
          <Html transform position={[0, 0.98, 0.3]} distanceFactor={2.05} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            {screen}
          </Html>
        }
      />
      <group ref={burst} position={[TARGET.x, TARGET.y - 0.02, 0.24]} visible={false}>
        <RippleRings key={nonce} count={3} maxScale={1.4} period={1.2} color={granted ? '#2BB673' : '#E5484D'} animate={!reduced} thickness={0.04} />
      </group>
      {!mobile && <Turnstile spin={granted && phase === 'result' ? nonce : -1} />}
      <Wristband ref={band} scale={0.24} detail="low" />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]}>
        <circleGeometry args={[4.2, 64]} />
        <meshStandardMaterial color="#0b1e3a" metalness={0.3} roughness={0.8} transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.59, 0]}>
        <ringGeometry args={[1.0, 1.02, 96]} />
        <meshBasicMaterial color="#14A89B" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.59, 0]}>
        <ringGeometry args={[2.2, 2.21, 96]} />
        <meshBasicMaterial color="#14A89B" transparent opacity={0.18} />
      </mesh>
    </>
  );
}

export default function GateScene(props: Props) {
  const fogColor = useDeferredValue(useTheme((s) => s.theme)) === 'light' ? '#FBFAF7' : '#071428';
  return (
    <SceneCanvas active={props.active} reduced={false} className="absolute inset-0" camera={{ position: [0.2, 0.45, 5.1], fov: 38 }} label="3D gate reader terminal and turnstile">
      <fog attach="fog" args={[fogColor, 6, 13]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[2, 4, 4]} intensity={1.4} />
      <pointLight position={[-3, 1, 2]} intensity={10} color="#14A89B" />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 4, 3]} scale={[8, 1.5, 1]} color="#e8fbff" />
        <Lightformer form="rect" intensity={1} position={[-4, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 2, 1]} color="#14A89B" />
      </Environment>
      <Rig {...props} />
      <Dust count={props.mobile ? 120 : 260} spread={[8, 5, 4]} animate={!props.reduced} />
      {!props.mobile && !LITE && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.8} luminanceThreshold={0.8} />
        </EffectComposer>
      )}
    </SceneCanvas>
  );
}
