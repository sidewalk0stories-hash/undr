'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { HALL_WIDTH } from '@/lib/layout';

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lastre di pietra calda con fughe sottili. */
function stone() {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#9b8670';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,240,220' : '60,40,25'},${Math.random() * 0.05})`;
      g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 6, 2 + Math.random() * 6);
    }
    g.strokeStyle = 'rgba(70,52,38,.55)';
    g.lineWidth = 3;
    g.strokeRect(0, 0, s, s);
  });
}

/** Intonaco chiaro, leggermente irregolare. */
function plaster() {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#bba995';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,245,230' : '90,70,50'},${Math.random() * 0.06})`;
      g.fillRect(Math.random() * s, Math.random() * s, 3 + Math.random() * 12, 3 + Math.random() * 12);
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

export default function Room({ length }: { length: number }) {
  const hw = HALL_WIDTH / 2;
  const hl = length / 2;

  const floorTex = useMemo(() => {
    const t = stone();
    t.repeat.set(HALL_WIDTH / 2.2, length / 2.2);
    return t;
  }, [length]);

  const wallTex = (u: number) => {
    const t = plaster();
    t.repeat.set(u, 1);
    return t;
  };
  const side = useMemo(() => wallTex(length / 4), [length]);
  const end = useMemo(() => wallTex(HALL_WIDTH / 4), []);
  const arch = useMemo(() => new THREE.ShapeGeometry(archShape(2.6, 3.1)), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL_WIDTH, length]} />
        <meshStandardMaterial map={floorTex} roughness={0.25} metalness={0.12} />
      </mesh>
      <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL_WIDTH, length]} />
        <meshStandardMaterial color="#8f7d6a" roughness={0.9} />
      </mesh>
      <mesh position={[-hw, 2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial map={side} roughness={0.95} />
      </mesh>
      <mesh position={[hw, 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[length, 4]} />
        <meshStandardMaterial map={side} roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, -hl]}>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial map={end} roughness={0.95} />
      </mesh>
      <mesh position={[0, 2, hl]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[HALL_WIDTH, 4]} />
        <meshStandardMaterial map={end} roughness={0.95} />
      </mesh>
      {/* tre nicchie ad arco sulla parete di fondo */}
      {[-4, 0, 4].map((x) => (
        <mesh key={x} geometry={arch} position={[x, 0, -hl + 0.03]}>
          <meshStandardMaterial color="#6d5b4a" roughness={1} />
        </mesh>
      ))}
      {/* zoccolino */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * (hw - 0.03), 0.09, 0]}>
          <boxGeometry args={[0.06, 0.18, length]} />
          <meshStandardMaterial color="#6d5b4a" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
