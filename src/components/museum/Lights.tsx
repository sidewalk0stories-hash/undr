'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Slot } from '@/lib/layout';
type Vec3 = [number, number, number];
import type { Mood } from '@/lib/types';
import { resolveLook, toneColor, type RoomLook } from '@/lib/look';

interface SpotProps {
  from: [number, number, number];
  to: [number, number, number];
  shadow: boolean;
  /** Fiamma: la luce tremola piano, ognuna con un ritmo suo. */
  flame: boolean;
  seed: number;
  color: string;
  power: number;
  /** Fascio più stretto e netto, come in una galleria. */
  crisp: boolean;
}

function Spot({ from, to, shadow, flame, seed, color, power, crisp }: SpotProps) {
  const ref = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...to);
    return o;
  }, [to]);
  const base = (flame ? 2.3 : crisp ? 2.6 : 1.7) * power;

  useFrame(({ clock }) => {
    if (!flame || !ref.current) return;
    const t = clock.elapsedTime + seed * 3.1;
    // somma di onde lente e veloci: sembra una fiamma, non un lampeggio
    const f = 0.86 + 0.07 * Math.sin(t * 6.3) + 0.05 * Math.sin(t * 13.7 + seed) + 0.03 * Math.sin(t * 23.1 + seed * 2);
    ref.current.intensity = base * f;
  });

  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={ref}
        position={from}
        target={target}
        color={color}
        intensity={base}
        distance={flame ? 7 : 9}
        angle={flame ? 0.6 : crisp ? 0.4 : 0.5}
        penumbra={flame ? 0.8 : crisp ? 0.3 : 0.5}
        decay={1}
        castShadow={shadow}
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0005}
      />
    </>
  );
}

interface Props {
  slots: Slot[];
  high: boolean;
  mood?: Mood;
  /** Tono, forza e tremolio scelti nello Studio; se manca, quelli dell'atmosfera. */
  look?: Partial<RoomLook>;
}

/** Sfumatura per il cono di luce: forte vicino al faretto, nulla in basso. */
function coneTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,250,240,1)');
  grad.addColorStop(0.35, 'rgba(255,250,240,.3)');
  grad.addColorStop(1, 'rgba(255,250,240,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Il fascio visibile di un faretto, come nella polvere di una galleria.
 * Un cono aperto e trasparente che si somma alla scena: costa pochissimo anche sul telefono.
 */
function LightCone({ from, to, angle, tex, color }: { from: Vec3; to: Vec3; angle: number; tex: THREE.Texture; color: string }) {
  const { position, quaternion, height } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = a.clone().sub(b);
    const h = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { position: a.clone().add(b).multiplyScalar(0.5), quaternion: q, height: h };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[0.06, Math.tan(angle) * height * 0.75, height, 24, 1, true]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={0.09} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} />
    </mesh>
  );
}

export default function Lights({ slots, high, mood = 'chiara', look }: Props) {
  const L = resolveLook(mood, look);
  const flame = L.flicker;
  const power = L.lightPower / 100;
  const color = toneColor(L.light, flame);
  const crisp = L.style === 'galleria';
  const tex = useMemo(() => (crisp ? coneTexture() : null), [crisp]);
  return (
    <>
      {tex && slots.map((s) => <LightCone key={s.artwork.id} from={s.light.from} to={s.light.to} angle={0.4} tex={tex} color={color} />)}
      {mood === 'candela' ? <hemisphereLight args={['#8a5a34', '#1c120b', 0.7 * power]} /> : <hemisphereLight args={['#fff3e0', '#6b5a4a', (L.style === 'galleria' ? 0.32 : 1.0) * power]} />}
      {slots.map((s, i) => (
        <Spot key={s.artwork.id} from={s.light.from} to={s.light.to} shadow={high && s.kind === 'center'} flame={flame} seed={i} color={color} power={power} crisp={crisp} />
      ))}
    </>
  );
}
