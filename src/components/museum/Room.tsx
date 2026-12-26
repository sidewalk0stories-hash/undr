'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { MeshReflectorMaterial } from '@react-three/drei';
import type { Mood } from '@/lib/types';

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lastre di pietra calda con fughe sottili. */
function stone() {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#a28d77';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,240,220' : '60,40,25'},${Math.random() * 0.06})`;
      g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 8, 2 + Math.random() * 8);
    }
    g.strokeStyle = 'rgba(70,52,38,.6)';
    g.lineWidth = 3;
    g.strokeRect(0, 0, s, s);
  });
}

/** Intonaco a mano: macchie larghe e grana fine, usato anche come rilievo. */
function plaster() {
  return canvasTexture(512, (g, s) => {
    g.fillStyle = '#bba995';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 20 + Math.random() * 70;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const light = Math.random() > 0.5;
      grad.addColorStop(0, `rgba(${light ? '255,246,232' : '95,75,55'},${0.05 + Math.random() * 0.07})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,245,230' : '90,70,50'},${Math.random() * 0.08})`;
      g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
  });
}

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

const TRIM = '#d6c7b2';

/** Colori che cambiano con l'atmosfera: la sala a lume di candela è più scura e calda. */
const PALETTE = {
  chiara: { wall: '#ffffff', ceiling: '#a99884', niche: '#c9a57e', floor: '#d8c8b4', floorTint: '#ffffff', strips: true },
  candela: { wall: '#a08672', ceiling: '#2a1f18', niche: '#4a2e1a', floor: '#b09478', floorTint: '#b09478', strips: false },
};

interface Props {
  width: number;
  length: number;
  high: boolean;
  /** open = senza soffitto, per l'anteprima dall'alto dello Studio. */
  open?: boolean;
  mood?: Mood;
  /** La nicchia centrale sul fondo diventa una porta verso la sala successiva. */
  doorBack?: boolean;
  /** false = parete di fondo liscia, senza nicchie (il laboratorio all'ingresso). */
  niches?: boolean;
}

export default function Room({ width: HALL_WIDTH, length, high, open = false, mood = 'chiara', doorBack = false, niches = true }: Props) {
  const pal = PALETTE[mood];
  const hw = HALL_WIDTH / 2;
  const hl = length / 2;

  const floorTex = useMemo(() => {
    const t = stone();
    t.repeat.set(HALL_WIDTH / 2.2, length / 2.2);
    return t;
  }, [HALL_WIDTH, length]);

  const side = useMemo(() => {
    const t = plaster();
    t.repeat.set(length / 5, 1);
    return t;
  }, [length]);
  const end = useMemo(() => {
    const t = plaster();
    t.repeat.set(HALL_WIDTH / 5, 1);
    return t;
  }, [HALL_WIDTH]);

  const frame = useMemo(() => new THREE.ShapeGeometry(archShape(2.9, 3.35)), []);
  const inner = useMemo(() => new THREE.ShapeGeometry(archShape(2.5, 3.0)), []);

  return (
    <group>
      {/* pavimento lucido */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[HALL_WIDTH, length]} />
        {high ? (
          <MeshReflectorMaterial
            map={floorTex}
            color={pal.floor}
            resolution={512}
            blur={[260, 80]}
            mixBlur={1}
            mixStrength={0.55}
            mirror={0}
            roughness={0.5}
            metalness={0.1}
          />
        ) : (
          <meshStandardMaterial map={floorTex} color={pal.floorTint} roughness={0.3} metalness={0.12} />
        )}
      </mesh>

      {/* soffitto con due strisce di luce */}
      {!open && (
        <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[HALL_WIDTH, length]} />
          <meshStandardMaterial color={pal.ceiling} roughness={0.9} />
        </mesh>
      )}
      {!open && pal.strips && [-3.4, 3.4].map((x) => (
        <mesh key={x} position={[x, 3.97, 0]}>
          <boxGeometry args={[0.28, 0.03, length - 1.5]} />
          <meshBasicMaterial color="#fff1d8" toneMapped={false} />
        </mesh>
      ))}

      {/* pareti in intonaco con rilievo */}
      <mesh position={[-hw, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial map={side} color={pal.wall} bumpMap={side} bumpScale={1.6} roughness={0.95} />
      </mesh>
      <mesh position={[hw, 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial map={side} color={pal.wall} bumpMap={side} bumpScale={1.6} roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, -hl]} receiveShadow>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial map={end} color={pal.wall} bumpMap={end} bumpScale={1.6} roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, hl]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial map={end} color={pal.wall} bumpMap={end} bumpScale={1.6} roughness={0.95} />
      </mesh>

      {/* cornice e zoccolo con spessore */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * (hw - 0.09), 3.9, 0]} castShadow>
            <boxGeometry args={[0.18, 0.2, length]} />
            <meshStandardMaterial color={TRIM} roughness={0.7} />
          </mesh>
          <mesh position={[sd * (hw - 0.05), 0.12, 0]} receiveShadow>
            <boxGeometry args={[0.1, 0.24, length]} />
            <meshStandardMaterial color={TRIM} roughness={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 3.9, -hl + 0.09]}>
        <boxGeometry args={[HALL_WIDTH, 0.2, 0.18]} />
        <meshStandardMaterial color={TRIM} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.12, -hl + 0.05]}>
        <boxGeometry args={[HALL_WIDTH, 0.24, 0.1]} />
        <meshStandardMaterial color={TRIM} roughness={0.6} />
      </mesh>

      {/* nicchie ad arco con cornice chiara e fondo illuminato */}
      {niches && [-4, 0, 4].map((x) => (
        <group key={x} position={[x, 0, -hl]}>
          <mesh geometry={frame} position={[0, 0, 0.02]}>
            <meshStandardMaterial color={TRIM} roughness={0.8} />
          </mesh>
          {/* la nicchia centrale può essere la porta: lì il fondo lo disegna Door */}
          {!(doorBack && x === 0) && (
            <mesh geometry={inner} position={[0, 0, 0.04]}>
              <meshBasicMaterial color={pal.niche} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
