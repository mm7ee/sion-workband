import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useDeferredValue, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Dust } from './Dust';
import { GateReader } from './GateReader';
import { RippleRings } from './RippleRings';
import { LITE, SceneCanvas } from './SceneCanvas';
import { Wristband } from './Wristband';
import { useTheme } from '@/lib/theme';

interface Props {
  progress: MutableRefObject<number>;
  active: boolean;
  reduced: boolean;
  mobile: boolean;
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function Rig({ progress, reduced, mobile }: Omit<Props, 'active'>) {
  const band = useRef<THREE.Group>(null);
  const reader = useRef<THREE.Group>(null);
  const ripples = useRef<THREE.Group>(null);
  const readerRipples = useRef<THREE.Group>(null);
  const { camera, pointer } = useThree();
  const ledRef = useRef('#2F7FED');
  const start = useMemo(() => new THREE.Vector3(mobile ? 0 : 2.15, mobile ? 1.55 : 0.05, 0), [mobile]);
  const curve = useMemo(() => {
    const end = new THREE.Vector3(mobile ? 0.25 : 3.05, mobile ? -0.2 : -0.1, 0.75);
    const mid = new THREE.Vector3((start.x + end.x) / 2, 1.4, 1.6);
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [start, mobile]);
  const look = useRef(new THREE.Vector3());

  useFrame(({ clock }, dt) => {
    const p = clamp01(progress.current);
    const fly = ease(clamp01((p - 0.1) / 0.75));
    const t = clock.elapsedTime;
    if (band.current) {
      band.current.position.copy(curve.getPoint(fly));
      if (!reduced) band.current.position.y += Math.sin(t * 1.2) * 0.06 * (1 - fly);
      const spin = reduced ? 0.4 : t * 0.35;
      band.current.rotation.set(0.55 - fly * 0.4 + (reduced ? 0 : Math.sin(t * 0.7) * 0.08), spin * (1 - fly) + fly * -0.25, 0.12 * (1 - fly) + fly * 1.5);
      band.current.scale.setScalar((mobile ? 0.5 : 0.74) * (1 - fly * 0.62));
    }
    if (ripples.current) {
      ripples.current.position.copy(band.current!.position);
      ripples.current.visible = fly < 0.6;
      ripples.current.scale.setScalar(1 - fly);
    }
    if (reader.current) {
      const enter = ease(clamp01((p - 0.05) / 0.55));
      reader.current.position.x = THREE.MathUtils.lerp(mobile ? 3 : 8, mobile ? 0.25 : 3.05, enter);
      reader.current.position.y = mobile ? -0.4 : 0.35;
    }
    const hit = fly > 0.97;
    ledRef.current = hit ? '#2BB673' : '#2F7FED';
    if (readerRipples.current) readerRipples.current.visible = hit;
    // camera: parallax + drift toward the reader
    const px = reduced ? 0 : pointer.x * 0.35;
    const py = reduced ? 0 : pointer.y * 0.22;
    const camX = THREE.MathUtils.lerp(0, mobile ? 0.2 : 1.6, ease(p));
    camera.position.x += (camX + px - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (py * 0.8 - camera.position.y) * Math.min(1, dt * 4);
    camera.position.z = THREE.MathUtils.lerp(mobile ? 9 : 7, mobile ? 7.5 : 5.2, ease(p));
    look.current.set(camX * 0.9, 0, 0);
    camera.lookAt(look.current);
  });

  return (
    <>
      <Wristband ref={band} detail={mobile ? 'low' : 'high'} />
      <group ref={ripples}>
        <RippleRings count={4} maxScale={2.1} period={2.8} animate={!reduced} color="#F28C28" />
      </group>
      <group>
        <GateReader ref={reader} position={[8, 0.35, 0]} rotation={[0, -0.35, 0]} scale={0.72} led={ledRef} />
        <group ref={readerRipples} position={[mobile ? 0.25 : 3.05, mobile ? -0.85 : -0.1, 0.62]} visible={false}>
          <RippleRings count={3} maxScale={1.6} period={1.4} color="#2BB673" animate={!reduced} />
        </group>
      </group>
    </>
  );
}

export default function HeroScene({ progress, active, reduced, mobile }: Props) {
  const light = useDeferredValue(useTheme((s) => s.theme)) === 'light';
  const bg = light ? '#F6F3ED' : '#071428';
  return (
    <SceneCanvas active={active} reduced={reduced} className="absolute inset-0" label="3D wristband with glowing NFC chip">
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 7, 16]} />
      <ambientLight intensity={light ? 0.55 : 0.35} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#dff6ff" />
      <pointLight position={[-4, -2, 3]} intensity={18} color="#14A89B" />
      <pointLight position={[4, 1, 2]} intensity={10} color="#F28C28" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.5} position={[0, 4, 3]} scale={[8, 1.5, 1]} color="#e8fbff" />
        <Lightformer form="rect" intensity={1.2} position={[-5, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 2, 1]} color="#14A89B" />
        <Lightformer form="ring" intensity={1.5} position={[4, 2, -2]} scale={2} color="#F28C28" />
      </Environment>
      <Rig progress={progress} reduced={reduced} mobile={mobile} />
      <Dust count={mobile ? 250 : 650} animate={!reduced} light={light} />
      {!mobile && !LITE && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={light ? 0.7 : 0.9} luminanceThreshold={light ? 0.985 : 0.75} luminanceSmoothing={light ? 0.02 : 0.2} />
          <ChromaticAberration offset={new THREE.Vector2(0.0006, 0.0008)} radialModulation={false} modulationOffset={0} blendFunction={BlendFunction.NORMAL} />
          <Vignette eskil={false} offset={0.2} darkness={light ? 0.18 : 0.75} />
        </EffectComposer>
      )}
    </SceneCanvas>
  );
}
