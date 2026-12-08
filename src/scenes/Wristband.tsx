import { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';

/** Closed stadium (rounded pill) curve in the XY plane — the wristband's centre line */
export class StadiumCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private r = 1, private l = 1.25) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const { r, l } = this;
    const per = 2 * l + 2 * Math.PI * r;
    let s = t * per;
    if (s < l) return target.set(-l / 2 + s, r, 0);
    s -= l;
    if (s < Math.PI * r) {
      const a = Math.PI / 2 - s / r;
      return target.set(l / 2 + Math.cos(a) * r, Math.sin(a) * r, 0);
    }
    s -= Math.PI * r;
    if (s < l) return target.set(l / 2 - s, -r, 0);
    s -= l;
    const a = -Math.PI / 2 - s / r;
    return target.set(-l / 2 + Math.cos(a) * r, Math.sin(a) * r, 0);
  }
}

interface Props {
  color?: string;
  chipIntensity?: number;
  detail?: 'high' | 'low';
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

/** Glossy clearcoat wristband with a glowing orange NFC chip */
export const Wristband = forwardRef<THREE.Group, Props>(function Wristband(
  { color = '#14A89B', chipIntensity = 3, detail = 'high', position, rotation, scale },
  ref,
) {
  const geo = useMemo(() => {
    const curve = new StadiumCurve(1, 1.25);
    return new THREE.TubeGeometry(curve, detail === 'high' ? 260 : 120, 0.085, detail === 'high' ? 28 : 14, true);
  }, [detail]);
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} scale={[1, 1, 4.4]} castShadow>
        <meshPhysicalMaterial color={color} roughness={0.32} metalness={0.05} clearcoat={1} clearcoatRoughness={0.12} sheen={0.4} sheenColor="#7fe8dd" />
      </mesh>
      {/* chip housing on the top run of the band */}
      <group position={[0.15, 1.08, 0]}>
        <RoundedBox args={[0.7, 0.12, 0.5]} radius={0.05} smoothness={4}>
          <meshPhysicalMaterial color="#0e2a4a" roughness={0.25} clearcoat={1} metalness={0.2} />
        </RoundedBox>
        <mesh position={[0.12, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.09, 40]} />
          <meshBasicMaterial color={new THREE.Color('#F28C28').multiplyScalar(chipIntensity)} toneMapped={false} />
        </mesh>
        <mesh position={[0.12, 0.064, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.13, 0.15, 40]} />
          <meshBasicMaterial color="#F28C28" transparent opacity={0.5} toneMapped={false} />
        </mesh>
        <mesh position={[-0.17, 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.22, 0.05]} />
          <meshBasicMaterial color="#14A89B" transparent opacity={0.6} />
        </mesh>
      </group>
    </group>
  );
});
