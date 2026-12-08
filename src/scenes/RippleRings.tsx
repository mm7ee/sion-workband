import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface Props {
  count?: number;
  color?: string;
  maxScale?: number;
  period?: number;
  animate?: boolean;
  /** externally triggered burst: bump this number to emit */
  burst?: number;
  thickness?: number;
}
/** NFC ripple rings expanding and fading on a loop */
export function RippleRings({ count = 3, color = '#F28C28', maxScale = 3, period = 2.4, animate = true, thickness = 0.025 }: Props) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = animate ? clock.elapsedTime : 0.6;
    group.current.children.forEach((child, i) => {
      const m = child as THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
      const ph = ((t / period + i / count) % 1 + 1) % 1;
      const s = 0.15 + ph * maxScale;
      m.scale.setScalar(s);
      m.material.opacity = (1 - ph) * 0.7;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i}>
          <ringGeometry args={[1 - thickness, 1, 96]} />
          <meshBasicMaterial color={color} transparent opacity={0.5} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
