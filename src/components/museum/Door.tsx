'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function archShape(w: number, h: number) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(-r, 0);
  return s;
}

const NEAR = 1.3; // a questa distanza dalla porta si passa nell'altra sala

interface Props {
  /** 'back' = parete di fondo (verso la sala dopo), 'front' = parete d'ingresso (verso la sala prima). */
  side: 'back' | 'front';
  length: number;
  /** Colore della luce che arriva dall'altra sala. */
  glow: string;
  onEnter: () => void;
  /** Spostamento lungo la parete (metri dal centro). */
  x?: number;
  /** Disegna anche la cornice (serve dove la parete non ha già la nicchia). */
  frame?: boolean;
}

/**
 * Passaggio ad arco verso l'altra sala: si attraversa camminandoci dentro oppure toccandolo.
 */
export default function Door({ side, length, glow, onEnter, x = 0, frame: withFrame = side === 'front' }: Props) {
  const hl = length / 2;
  const z = side === 'back' ? -hl : hl;
  const inner = useMemo(() => new THREE.ShapeGeometry(archShape(2.5, 3.0)), []);
  const frame = useMemo(() => new THREE.ShapeGeometry(archShape(2.9, 3.35)), []);
  const fired = useRef(false);

  useFrame(({ camera }) => {
    const close = Math.abs(camera.position.x - x) < 1.3 && Math.abs(camera.position.z - z) < NEAR;
    if (close && !fired.current) {
      fired.current = true;
      onEnter();
    }
  });

  return (
    <group position={[x, 0, z]} rotation={[0, side === 'back' ? 0 : Math.PI, 0]}>
      {withFrame && (
        <mesh geometry={frame} position={[0, 0, 0.02]}>
          <meshStandardMaterial color="#d6c7b2" roughness={0.8} />
        </mesh>
      )}
      <mesh
        geometry={inner}
        position={[0, 0, 0.045]}
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          if (!fired.current) {
            fired.current = true;
            onEnter();
          }
        }}
      >
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
    </group>
  );
}
