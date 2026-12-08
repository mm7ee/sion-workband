import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { forwardRef, useRef, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';

interface Props {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  /** current LED colour, lerped smoothly */
  led: string | MutableRefObject<string>;
  ledBoost?: number;
  screen?: ReactNode;
}
/** Sleek pillar reader with a screen and LED ring */
export const GateReader = forwardRef<THREE.Group, Props>(function GateReader({ position, rotation, scale, led, ledBoost = 1, screen }, ref) {
  const ledMat = useRef<THREE.MeshBasicMaterial>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const target = useRef(new THREE.Color());
  const base = useRef(new THREE.Color());
  useFrame((_, dt) => {
    const c = typeof led === 'string' ? led : led.current;
    base.current.set(c);
    target.current.copy(base.current).multiplyScalar(2.2 * ledBoost);
    ledMat.current?.color.lerp(target.current, Math.min(1, dt * 10));
    if (glowMat.current) {
      glowMat.current.color.lerp(base.current, Math.min(1, dt * 10));
      glowMat.current.opacity = 0.18 + 0.12 * ledBoost;
    }
  });
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      {/* pillar */}
      <RoundedBox args={[0.9, 3.2, 0.5]} radius={0.12} smoothness={5} position={[0, -0.6, 0]}>
        <meshPhysicalMaterial color="#13294a" roughness={0.35} metalness={0.6} clearcoat={0.8} />
      </RoundedBox>
      {/* bezel */}
      <RoundedBox args={[0.78, 1.05, 0.06]} radius={0.05} smoothness={4} position={[0, 0.45, 0.25]}>
        <meshPhysicalMaterial color="#0a1628" roughness={0.15} clearcoat={1} />
      </RoundedBox>
      {/* screen */}
      <mesh position={[0, 0.5, 0.285]}>
        <planeGeometry args={[0.66, 0.8]} />
        <meshBasicMaterial color="#071428" />
      </mesh>
      {screen}
      {/* NFC target + LED ring */}
      <mesh position={[0, -0.45, 0.255]}>
        <torusGeometry args={[0.24, 0.022, 16, 80]} />
        <meshBasicMaterial ref={ledMat} color="#2F7FED" toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.45, 0.252]}>
        <circleGeometry args={[0.36, 64]} />
        <meshBasicMaterial ref={glowMat} color="#2F7FED" transparent opacity={0.2} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.45, 0.256]}>
        <circleGeometry args={[0.1, 32]} />
        <meshBasicMaterial color="#1d3a63" />
      </mesh>
      {/* base */}
      <mesh position={[0, -2.25, 0]}>
        <cylinderGeometry args={[0.7, 0.8, 0.12, 48]} />
        <meshStandardMaterial color="#0d1f3a" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
});
