import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mulberry32 } from '@/data/rng';

function dotTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}

/** Floating mine-shaft dust that catches the light */
export function Dust({ count = 700, spread = [14, 8, 8], animate = true, color, light = false }: { count?: number; spread?: [number, number, number]; animate?: boolean; color?: string; light?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const r = mulberry32(31);
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (r() - 0.5) * spread[0];
      p[i * 3 + 1] = (r() - 0.5) * spread[1];
      p[i * 3 + 2] = (r() - 0.5) * spread[2] - 1;
      s[i] = 0.05 + r() * 0.18;
    }
    return { positions: p, speeds: s };
  }, [count, spread]);
  const tex = useMemo(dotTexture, []);
  useFrame((_, dt) => {
    if (!animate || !ref.current) return;
    const a = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = a.array as Float32Array;
    const t = performance.now() / 1000;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += speeds[i] * dt;
      arr[i * 3] += Math.sin(t * 0.3 + i) * 0.0015;
      if (arr[i * 3 + 1] > spread[1] / 2) arr[i * 3 + 1] = -spread[1] / 2;
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial key={light ? 'l' : 'd'} map={tex} color={color ?? (light ? '#3f6f7d' : '#bfe6ff')} size={0.05} sizeAttenuation transparent opacity={light ? 0.38 : 0.55} depthWrite={false} blending={light ? THREE.NormalBlending : THREE.AdditiveBlending} />
    </points>
  );
}
