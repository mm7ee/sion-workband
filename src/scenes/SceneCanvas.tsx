import { Canvas, useFrame, useThree, type CanvasProps } from '@react-three/fiber';
import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  active: boolean;
  reduced?: boolean;
  children: ReactNode;
  camera?: CanvasProps['camera'];
  className?: string;
  label: string;
}

/**
 * Compiles every material with KHR_parallel_shader_compile (renderer.compileAsync) before the first
 * frame, so shader linking never blocks the main thread. Rendered last so all siblings are mounted.
 */
function WarmUp({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let cancelled = false;
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => !cancelled && onReady());
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, onReady]);
  return null;
}

/** Reveals the canvas only after two real frames, i.e. once every pass (incl. postprocessing) has compiled. */
function Reveal({ onVisible }: { onVisible: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onVisible();
  });
  return null;
}

/** `?lite` in the URL drops postprocessing for low-end GPUs */
export const LITE = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('lite');

/** Shared R3F canvas: clamped DPR, paused when off-screen, demand-rendered for reduced motion */
export function SceneCanvas({ active, reduced = false, children, camera, className, label }: Props) {
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [onReady] = useState(() => () => setReady(true));
  const [onVisible] = useState(() => () => setVisible(true));
  useEffect(() => {
    // safety net: never keep a scene hidden if the async compile path is unavailable
    const id = window.setTimeout(() => {
      setReady(true);
      setVisible(true);
    }, 3000);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className={className} role="img" aria-label={label} style={{ opacity: visible ? 1 : 0, transition: 'opacity .6s ease' }}>
      <Canvas
        dpr={[1, 1.75]}
        frameloop={!active || !ready ? 'never' : reduced && visible ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          if (import.meta.env.PROD) gl.debug.checkShaderErrors = false;
        }}
        camera={camera ?? { position: [0, 0, 7], fov: 35 }}
      >
        {children}
        <WarmUp onReady={onReady} />
        {ready && !visible && <Reveal onVisible={onVisible} />}
      </Canvas>
    </div>
  );
}
